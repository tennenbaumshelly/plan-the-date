/**
 * Data layer for the app, built on Supabase.
 *
 * The app was originally written for Base44, so the rest of the code calls
 * `base44.entities.Guests.filter(...)`, `base44.auth.me()` and so on. Instead
 * of rewriting ~100 call sites, this file keeps that same shape and runs
 * everything against Supabase. Security does NOT depend on this file: the
 * database's row-level security decides what each user may read or write.
 */
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabaseClient';
import { ENTITY_TABLES } from './entityTables';

// ─── Session / workspace ─────────────────────────────────────────────────────
// "Workspace owner" = the account whose wedding is currently open. For your own
// wedding it's you; for a wedding you were invited to, it's the couple's account.
let sessionUser = null;
let workspaceOwnerId = null;

supabase.auth.getSession().then(({ data }) => { sessionUser = data.session?.user || null; });
supabase.auth.onAuthStateChange((_event, session) => {
  sessionUser = session?.user || null;
  if (!sessionUser) workspaceOwnerId = null;
});

export function setWorkspaceOwner(ownerId) {
  workspaceOwnerId = ownerId || null;
}

async function currentUser() {
  if (sessionUser) return sessionUser;
  const { data } = await supabase.auth.getSession();
  sessionUser = data.session?.user || null;
  return sessionUser;
}

async function workspaceOwner() {
  if (workspaceOwnerId) return workspaceOwnerId;
  const u = await currentUser();
  return u?.id || null;
}

function httpError(message, status, data) {
  const err = new Error(message);
  err.status = status;
  err.response = { status, data: data ?? { error: message } };
  return err;
}

function check(error) {
  if (!error) return;
  const status = error.code === 'PGRST116' ? 404 : error.code === '42501' ? 403 : 400;
  throw httpError(error.message, status, { error: error.message, code: error.code });
}

// ─── Entities ────────────────────────────────────────────────────────────────
const NON_WRITABLE = new Set(['id', 'created_date', 'updated_date', 'created_by', 'owner_id']);
// Rows that always belong to the person themself, not to the open wedding.
const SELF_OWNED = new Set(['FeedbackReport', 'UserActivity']);

/** Keep only real columns; turn "" into null for dates/numbers/json (Postgres rejects ""). */
function sanitize(columns, data) {
  const out = {};
  for (const [key, value] of Object.entries(data || {})) {
    const type = columns[key];
    if (!type || NON_WRITABLE.has(key)) continue;
    if (value === undefined) continue;
    out[key] = value === '' && type !== 'text' ? null : value;
  }
  return out;
}

function applySort(query, sort) {
  if (!sort || typeof sort !== 'string') return query.order('created_date', { ascending: false });
  const desc = sort.startsWith('-');
  return query.order(desc ? sort.slice(1) : sort, { ascending: !desc, nullsFirst: false });
}

// NOTE: must stay synchronous. A Supabase query builder is "thenable", so
// returning it from an async function would run the query and hand back the
// result instead of the builder (that bug broke every filter() call).
function applyFilters(query, columns, filters = {}, ownerId = null) {
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined) continue;
    if (key === 'created_by') {
      // Old code scoped data by "created_by: my email". Now data is scoped by
      // workspace, so this means "rows of the wedding that is open".
      query = query.eq('owner_id', ownerId);
      continue;
    }
    if (!columns[key]) continue; // unknown field → ignore instead of crashing
    if (value === null) query = query.is(key, null);
    else if (Array.isArray(value)) query = query.in(key, value);
    else query = query.eq(key, value);
  }
  return query;
}

function makeEntity(name) {
  const def = ENTITY_TABLES[name];
  if (!def) throw new Error(`Unknown entity: ${name}`);
  const { table, columns } = def;

  async function list(sort, limit) {
    let q = applySort(supabase.from(table).select('*'), sort);
    q = q.limit(limit || 1000);
    const { data, error } = await q;
    check(error);
    return data || [];
  }

  // filter(query) → array;  filter(query, '-created_date', 50) → array;
  // filter(query, { sort, limit }) → { items }  (same as the old SDK)
  async function filter(filters, sortOrOptions, limit) {
    const options = sortOrOptions && typeof sortOrOptions === 'object' ? sortOrOptions : null;
    const sort = options ? options.sort : sortOrOptions;
    const max = options ? options.limit : limit;
    const ownerId = filters && 'created_by' in filters ? await workspaceOwner() : null;
    let q = supabase.from(table).select('*');
    q = applyFilters(q, columns, filters, ownerId);
    q = applySort(q, sort).limit(max || 1000);
    const { data, error } = await q;
    check(error);
    return options ? { items: data || [] } : data || [];
  }

  async function get(id) {
    const { data, error } = await supabase.from(table).select('*').eq('id', id).single();
    check(error);
    return data;
  }

  async function prepareInsert(row) {
    const user = await currentUser();
    if (!user) throw httpError('Not signed in', 401);
    const owner = SELF_OWNED.has(name) ? user.id : await workspaceOwner();
    return { ...sanitize(columns, row), owner_id: owner, created_by: user.email };
  }

  async function create(row) {
    const payload = await prepareInsert(row);
    const { data, error } = await supabase.from(table).insert(payload).select().single();
    check(error);
    return data;
  }

  async function bulkCreate(rows) {
    if (!rows?.length) return [];
    const payload = await Promise.all(rows.map(prepareInsert));
    const { data, error } = await supabase.from(table).insert(payload).select();
    check(error);
    return data || [];
  }

  async function update(id, changes) {
    const { data, error } = await supabase
      .from(table).update(sanitize(columns, changes)).eq('id', id).select().single();
    check(error);
    return data;
  }

  async function remove(id) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    check(error);
    return { success: true };
  }

  return { list, filter, get, create, bulkCreate, update, delete: remove };
}

// Built-in "User" entity → profiles table (admins see everyone, others only themselves).
const PROFILE_COLUMNS = { full_name: 'text', additional_emails: 'jsonb', has_seen_onboarding: 'boolean', role: 'text' };
const UserEntity = {
  async list(sort, limit) {
    const { data, error } = await applySort(supabase.from('profiles').select('*'), sort).limit(limit || 500);
    check(error);
    return data || [];
  },
  async filter(filters = {}) {
    let q = supabase.from('profiles').select('*');
    for (const [k, v] of Object.entries(filters)) q = q.eq(k, v);
    const { data, error } = await q;
    check(error);
    return data || [];
  },
  async update(id, changes) {
    const { data, error } = await supabase.from('profiles')
      .update(sanitize(PROFILE_COLUMNS, changes)).eq('id', id).select().single();
    check(error);
    return data;
  },
};

const entities = new Proxy({ User: UserEntity }, {
  get(target, name) {
    if (typeof name !== 'string') return undefined;
    if (!target[name]) target[name] = makeEntity(name);
    return target[name];
  },
});

// ─── Auth ────────────────────────────────────────────────────────────────────
const auth = {
  /** Current user = Supabase auth user + profile fields (role, onboarding…). */
  async me() {
    const user = await currentUser();
    if (!user) throw httpError('Authentication required', 401);
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    return {
      id: user.id,
      email: user.email,
      full_name: profile?.full_name || user.user_metadata?.full_name || '',
      role: profile?.role || 'user',
      additional_emails: profile?.additional_emails || [],
      has_seen_onboarding: profile?.has_seen_onboarding ?? false,
      created_date: profile?.created_date,
    };
  },
  async updateMe(changes) {
    const user = await currentUser();
    if (!user) throw httpError('Authentication required', 401);
    const { data, error } = await supabase.from('profiles')
      .update(sanitize(PROFILE_COLUMNS, changes)).eq('id', user.id).select().single();
    check(error);
    return data;
  },
  async changePassword({ current_password, new_password }) {
    const user = await currentUser();
    if (!user) throw httpError('Authentication required', 401);
    const { error: wrong } = await supabase.auth.signInWithPassword({ email: user.email, password: current_password });
    if (wrong) throw httpError('הסיסמה הנוכחית שגויה', 400);
    const { error } = await supabase.auth.updateUser({ password: new_password });
    check(error);
    return { success: true };
  },
  async logout(redirectUrl) {
    await supabase.auth.signOut();
    setWorkspaceOwner(null);
    if (redirectUrl !== undefined) window.location.href = '/login';
  },
  redirectToLogin(returnTo) {
    const next = returnTo ? `?next=${encodeURIComponent(new URL(returnTo, window.location.origin).pathname)}` : '';
    window.location.href = `/login${next}`;
  },
};

// ─── File upload ─────────────────────────────────────────────────────────────
const integrations = {
  Core: {
    async UploadFile({ file }) {
      const user = await currentUser();
      if (!user) throw httpError('Authentication required', 401);
      const ext = (file.name?.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('uploads').upload(path, file, {
        contentType: file.type || undefined, upsert: false,
      });
      check(error);
      const { data } = supabase.storage.from('uploads').getPublicUrl(path);
      return { file_url: data.publicUrl };
    },
  },
};

// ─── Server functions ────────────────────────────────────────────────────────
// Some old Base44 functions are now simple database calls (protected by RLS).
const localFunctions = {
  async getMyEvents() {
    const user = await currentUser();
    const { data: events, error } = await supabase.from('events').select('*').order('created_date', { ascending: false });
    check(error);
    const { data: memberships } = await supabase.from('event_members').select('*');
    const mine = (memberships || []).filter(
      (m) => m.user_id === user.id || m.user_email?.toLowerCase() === user.email?.toLowerCase(),
    );
    return {
      events: (events || []).map((e) => {
        const m = mine.find((x) => x.event_id === e.id);
        return { ...e, membership: { role: e.owner_id === user.id ? 'owner' : m?.role || 'viewer', user_email: user.email, invited_by: m?.invited_by } };
      }),
    };
  },

  async manageEventMembers(body) {
    const user = await currentUser();
    const { action } = body;
    if (action === 'addOwner') return { ok: true }; // the creator is the owner automatically
    if (action === 'list') {
      const { data: evt } = await supabase.from('events').select('id, owner_id, created_by').eq('id', body.event_id).maybeSingle();
      if (!evt) throw httpError('Event not found', 404);
      const { data: members, error } = await supabase.from('event_members').select('*').eq('event_id', body.event_id);
      check(error);
      const ownerRow = { id: `owner-${evt.id}`, event_id: evt.id, user_email: evt.created_by, role: 'owner' };
      const isOwner = evt.owner_id === user.id;
      const me = (members || []).find((m) => m.user_email?.toLowerCase() === user.email?.toLowerCase());
      return { members: [ownerRow, ...(members || [])], myRole: isOwner ? 'owner' : me?.role || 'viewer' };
    }
    if (action === 'invite') {
      const email = (body.email || '').trim().toLowerCase();
      if (!email) throw httpError('email required', 400);
      const role = ['admin', 'viewer'].includes(body.role) ? body.role : 'viewer';
      const { data: existing } = await supabase.from('event_members').select('*').eq('event_id', body.event_id).eq('user_email', email);
      if (existing?.length) return { ok: true, member: existing[0], already: true };
      const { data: evt } = await supabase.from('events').select('owner_id').eq('id', body.event_id).maybeSingle();
      const { data, error } = await supabase.from('event_members').insert({
        event_id: body.event_id, user_email: email, role, invited_by: user.email,
        owner_id: evt?.owner_id, created_by: user.email, created_at: new Date().toISOString(),
      }).select().single();
      if (error) throw httpError('רק בעלי האירוע יכולים להזמין חברי צוות', 403);
      return { ok: true, member: data, invited: true };
    }
    if (action === 'remove') {
      if (String(body.member_id).startsWith('owner-')) throw httpError('Cannot remove an owner', 400);
      const { error } = await supabase.from('event_members').delete().eq('id', body.member_id);
      check(error);
      return { ok: true };
    }
    throw httpError('Unknown action', 400);
  },

  async checkEmailAvailability({ email }) {
    const { data, error } = await supabase.rpc('email_available', { p_email: email });
    check(error);
    return { available: !!data };
  },
};

// Google Sheets / Google Calendar sync used the Base44 owner's Google account
// for every user. In a multi-user app each user needs their own Google login,
// so these are switched off for now (CSV import/export replaces them).
const DISABLED = new Set(['createMasterSheet', 'syncGuestsToSheet', 'syncSheetToGuests', 'createSampleSheet', 'syncCalendarEvent']);

const MESSAGING_ACTIONS = new Set(['sendInvitation', 'sendAllInvitations', 'sendCampaign', 'broadcastMessage']);

async function invoke(name, body = {}) {
  if (localFunctions[name]) return { data: await localFunctions[name](body) };
  if (DISABLED.has(name)) {
    if (name === 'syncCalendarEvent') return { data: { skipped: true } };
    throw httpError('הסנכרון עם Google כבוי בגרסה הזו. אפשר לייבא ולייצא אורחים בקובץ CSV.', 501);
  }
  const { data: { session } } = await supabase.auth.getSession();
  // All WhatsApp sending lives in one server function, "messaging".
  const target = MESSAGING_ACTIONS.has(name) ? 'messaging' : name;
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${target}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${session?.access_token || SUPABASE_ANON_KEY}`,
      'x-workspace-owner': (await workspaceOwner()) || '',
      // Only the combined messaging function reads this header; other functions'
      // CORS rules don't allow it, so sending it there would block the request.
      ...(target === 'messaging' ? { 'x-action': name } : {}),
    },
    body: JSON.stringify(body || {}),
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { error: text }; }
  if (!res.ok) throw httpError(data?.error || `Request failed (${res.status})`, res.status, data);
  return { data };
}

export const base44 = { entities, auth, integrations, functions: { invoke } };
export default base44;
