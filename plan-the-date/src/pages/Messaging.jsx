import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Send, Check, X, HelpCircle, Image as ImageIcon, Phone, Settings2, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { cn } from '@/lib/utils';
import { reportError } from '@/lib/reportError';
import SendMessageWizard, { DEFAULT_TEMPLATES } from '@/components/messaging/SendMessageWizard';
import MessageTemplatesManager from '@/components/messaging/MessageTemplatesManager';
import CampaignHistoryTable from '@/components/messaging/CampaignHistoryTable';

const MONTHLY_LIMIT = 1500;

const TYPES = [
  { value: 'rsvp_invitation', title: 'הזמנה + אישור הגעה', desc: 'עם תמונת ההזמנה וכפתורי "מגיעים / לא מגיעים"' },
  { value: 'reminder',        title: 'תזכורת',              desc: 'למי שעוד לא ענה' },
  { value: 'wedding_update',  title: 'עדכון למאשרים',       desc: 'חנייה, הסעות, שינוי שעה' },
];

const GROUPS = [
  { key: 'not_sent',  label: 'טרם הוזמנו', match: g => !g.status || g.status === 'not_sent' },
  { key: 'pending',   label: 'ממתינים',    match: g => g.status === 'pending' },
  { key: 'confirmed', label: 'אישרו',      match: g => g.status === 'confirmed' },
];
const DEFAULT_GROUPS = { rsvp_invitation: ['not_sent'], reminder: ['pending'], wedding_update: ['confirmed'] };

function fillVars(text, guest, s) {
  const date = s.wedding_date ? new Date(s.wedding_date).toLocaleDateString('he-IL') : '[תאריך]';
  const couple = [s.bride_name, s.groom_name].filter(Boolean).join(' ו') || '[שמות הזוג]';
  return (text || '')
    .replace(/\[invite_name\]/g, guest?.invite_name || guest?.contact_name || 'משפחת כהן')
    .replace(/\[event_date\]/g, date)
    .replace(/\[event_location\]/g, s.venue || s.location || '[מקום]')
    .replace(/\[couple_names\]/g, couple);
}

function StepTitle({ n, children }) {
  return <h3 className="text-sm font-semibold text-gray-900 mb-3">{n}. {children}</h3>;
}

export default function Messaging() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [type, setType] = useState('rsvp_invitation');
  const [groups, setGroups] = useState(DEFAULT_GROUPS.rsvp_invitation);
  const [testPhone, setTestPhone] = useState('');
  const [busy, setBusy] = useState(null); // 'test' | 'send'
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const { data: guests = [] } = useQuery({
    queryKey: ['guests', user?.email],
    queryFn: () => base44.entities.Guests.filter({ created_by: user.email }, { sort: '-created_date', limit: 1000 }).then(r => r.items),
    enabled: !!user,
  });
  const { data: settingsList = [] } = useQuery({
    queryKey: ['wedding-settings', user?.email],
    queryFn: () => base44.entities.WeddingSettings.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const { data: savedTemplates = [] } = useQuery({
    queryKey: ['message-templates', user?.email],
    queryFn: () => base44.entities.MessageTemplate.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const s = settingsList[0] || {};

  const template = savedTemplates.find(t => t.message_type === type)?.template_text ?? DEFAULT_TEMPLATES[type] ?? '';
  const recipients = useMemo(
    () => guests.filter(g => groups.some(k => GROUPS.find(x => x.key === k).match(g))),
    [guests, groups]
  );
  const withPhone = recipients.filter(g => g.phone);
  const missingPhone = recipients.length - withPhone.length;

  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const sentThisMonth = guests.filter(g => g.last_message_sent_at && new Date(g.last_message_sent_at) >= monthStart).length;

  const recent = guests
    .filter(g => g.responded_at && ['confirmed', 'declined'].includes(g.status))
    .sort((a, b) => new Date(b.responded_at) - new Date(a.responded_at))
    .slice(0, 5);

  const pickType = (v) => { setType(v); setGroups(DEFAULT_GROUPS[v]); setResult(null); };
  const toggleGroup = (k) => setGroups(gs => gs.includes(k) ? gs.filter(x => x !== k) : [...gs, k]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['guests'] });

  const needsImage = type === 'rsvp_invitation' && !s.invitation_image_url;

  const sendTest = async () => {
    if (!testPhone.trim()) return;
    setBusy('test'); setResult(null);
    try {
      if (type === 'rsvp_invitation') {
        await base44.functions.invoke('sendInvitation', { testPhone: testPhone.trim(), customText: s.bride_name || 'בדיקה' });
      } else {
        await base44.functions.invoke('sendCampaign', {
          campaign_id: null,
          guests: [{ id: 'test', phone: testPhone.trim(), invite_name: 'אורח בדיקה' }],
          message_template: template, message_type: type,
        });
      }
      setResult({ ok: true, text: 'הודעת הבדיקה נשלחה. בדקו את הוואטסאפ בטלפון.' });
      refresh();
    } catch (e) {
      reportError(e, 'שליחת הבדיקה נכשלה');
    } finally { setBusy(null); }
  };

  const sendAll = async () => {
    if (!withPhone.length) return;
    if (!window.confirm(`לשלוח עכשיו ל-${withPhone.length} הזמנות?`)) return;
    setBusy('send'); setResult(null);
    let sent = 0, failed = 0;
    try {
      if (type === 'rsvp_invitation') {
        for (const [i, g] of withPhone.entries()) {
          setProgress({ done: i, total: withPhone.length });
          try { await base44.functions.invoke('sendInvitation', { guestId: g.id }); sent++; }
          catch (e) { failed++; if (failed === 1 && sent === 0) { reportError(e, 'השליחה נכשלה'); break; } }
        }
      } else {
        const campaign = await base44.entities.MessageCampaigns.create({
          message_type: type, message_template: template, audience_segment: groups.join(','),
          recipients_count: withPhone.length, sent_count: 0, failed_count: 0,
        });
        const res = await base44.functions.invoke('sendCampaign', {
          campaign_id: campaign.id,
          guests: withPhone.map(g => ({ id: g.id, phone: g.phone, invite_name: g.invite_name })),
          message_template: template, message_type: type,
        });
        sent = res.data?.sent ?? withPhone.length; failed = res.data?.failed ?? 0;
      }
      if (sent) setResult({ ok: failed === 0, text: `נשלחו ${sent} הודעות${failed ? `, ${failed} נכשלו` : ''}.` });
      refresh();
    } catch (e) {
      reportError(e, 'השליחה נכשלה');
    } finally { setBusy(null); setProgress(null); }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">הזמנות ואישורי הגעה</h1>
          <p className="text-gray-500 mt-1 text-sm">שולחים הזמנה בוואטסאפ, והאורחים עונים בלחיצה. התשובות מתעדכנות כאן לבד.</p>
        </div>
        <span className="self-start sm:self-auto text-xs text-gray-500 bg-white border border-rose-100 rounded-full px-3 py-1.5">
          נשלחו החודש {sentThisMonth.toLocaleString('he-IL')} מתוך {MONTHLY_LIMIT.toLocaleString('he-IL')} הודעות
        </span>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Composer */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-rose-100 shadow-sm p-5 space-y-6">
          <h2 className="font-semibold text-gray-900">הודעה חדשה</h2>

          <div>
            <StepTitle n={1}>מה שולחים?</StepTitle>
            <div className="grid gap-2 sm:grid-cols-3">
              {TYPES.map(t => (
                <button key={t.value} onClick={() => pickType(t.value)}
                  className={cn('text-right rounded-xl border p-3 transition-colors',
                    type === t.value ? 'border-rose-500 ring-2 ring-rose-100 bg-rose-50/50' : 'border-rose-100 hover:bg-rose-50/40')}>
                  <span className="flex items-center gap-2">
                    <span className={cn('w-4 h-4 rounded-full border-2 flex items-center justify-center', type === t.value ? 'border-rose-600' : 'border-gray-300')}>
                      {type === t.value && <span className="w-2 h-2 rounded-full bg-rose-600" />}
                    </span>
                    <span className="font-medium text-sm text-gray-900">{t.title}</span>
                  </span>
                  <span className="block text-xs text-gray-500 mt-1 mr-6">{t.desc}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setWizardOpen(true)} className="mt-2 text-xs text-gray-500 hover:text-rose-600">סוגי הודעות נוספים (Save the date, תודה, הודעה חופשית) ←</button>
          </div>

          <div>
            <StepTitle n={2}>למי?</StepTitle>
            <div className="flex flex-wrap gap-2">
              {GROUPS.map(g => {
                const count = guests.filter(g.match).length;
                const on = groups.includes(g.key);
                return (
                  <button key={g.key} onClick={() => toggleGroup(g.key)}
                    className={cn('inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm border transition-colors',
                      on ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-rose-200 text-gray-700 hover:bg-rose-50')}>
                    <span className={cn('w-4 h-4 rounded border flex items-center justify-center', on ? 'bg-white border-white' : 'border-gray-300')}>
                      {on && <Check className="w-3 h-3 text-rose-600" />}
                    </span>
                    {g.label} · {count}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {withPhone.length} הזמנות ייצאו.
              {missingPhone > 0 && <> {missingPhone} בלי מספר טלפון. <Link to="/GuestManagement" className="text-rose-600 underline">להשלמת מספרים</Link></>}
            </p>
          </div>

          <div>
            <StepTitle n={3}>איך זה ייראה אצל האורח?</StepTitle>
            <div className="rounded-2xl bg-[#EFE7DD] p-4 sm:p-6 flex justify-center">
              <div className="w-full max-w-xs bg-white rounded-xl shadow-sm overflow-hidden text-sm">
                {type === 'rsvp_invitation' && (
                  s.invitation_image_url
                    ? <img src={s.invitation_image_url} alt="תמונת ההזמנה" className="w-full max-h-64 object-cover" />
                    : <Link to="/Setup" className="flex flex-col items-center justify-center gap-1 h-40 bg-rose-50 text-rose-600 text-xs font-medium">
                        <ImageIcon className="w-6 h-6" /> חסרה תמונת הזמנה · להעלאה
                      </Link>
                )}
                <p className="p-3 whitespace-pre-line text-gray-800 leading-relaxed">{fillVars(template, withPhone[0], s)}</p>
                {type === 'rsvp_invitation' && (
                  <div className="grid grid-cols-2 border-t border-gray-100 text-center text-sky-600 font-medium">
                    <span className="py-2 border-l border-gray-100">מגיעים</span>
                    <span className="py-2">לא מגיעים</span>
                  </div>
                )}
              </div>
            </div>
            {type !== 'rsvp_invitation' && (
              <button onClick={() => setShowAdvanced(true)} className="mt-2 text-xs text-gray-500 hover:text-rose-600">לעריכת נוסח ההודעה ←</button>
            )}
          </div>

          {result && (
            <div className={cn('rounded-xl px-4 py-3 text-sm', result.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>{result.text}</div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 sm:items-center justify-between pt-4 border-t border-rose-100">
            <div className="flex gap-2">
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input value={testPhone} onChange={e => setTestPhone(e.target.value)} placeholder="הטלפון שלי" inputMode="tel" dir="ltr"
                  className="h-10 w-40 rounded-xl border border-rose-200 pr-9 pl-3 text-sm text-right focus:outline-none focus:ring-2 focus:ring-rose-200" />
              </div>
              <button onClick={sendTest} disabled={!testPhone.trim() || !!busy || needsImage}
                className="h-10 px-4 rounded-xl border border-rose-200 text-sm text-gray-700 hover:bg-rose-50 disabled:opacity-50">
                {busy === 'test' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'שליחת בדיקה'}
              </button>
            </div>
            <button onClick={sendAll} disabled={!withPhone.length || !!busy || needsImage}
              className="h-11 px-6 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium text-sm inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50">
              {busy === 'send'
                ? <><Loader2 className="w-4 h-4 animate-spin" /> {progress ? `שולח ${progress.done + 1}/${progress.total}...` : 'שולח...'}</>
                : <><Send className="w-4 h-4" /> שליחה ל-{withPhone.length} הזמנות</>}
            </button>
          </div>
          {needsImage && <p className="text-xs text-rose-600 -mt-3">כדי לשלוח הזמנה צריך קודם <Link to="/Setup" className="underline font-medium">להעלות תמונת הזמנה</Link>.</p>}
        </section>

        {/* Recent replies */}
        <aside className="bg-white rounded-2xl border border-rose-100 shadow-sm p-5 h-fit">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">תשובות אחרונות</h2>
            <span className="flex items-center gap-1.5 text-xs text-emerald-600"><span className="w-2 h-2 rounded-full bg-emerald-500" />מתעדכן חי</span>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">עוד אין תשובות. אחרי השליחה, כל תשובה תופיע כאן.</p>
          ) : (
            <ul className="divide-y divide-rose-50">
              {recent.map(g => (
                <li key={g.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-gray-900 truncate">{g.invite_name || g.contact_name || g.phone}</div>
                    <div className="text-xs text-gray-500">
                      {g.status === 'confirmed' ? `${g.confirmed_count || 0} אנשים · אישרו` : 'לא יגיעו'}
                    </div>
                  </div>
                  {g.status === 'confirmed'
                    ? <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 text-sm font-bold flex items-center justify-center">{g.confirmed_count || <Check className="w-4 h-4" />}</span>
                    : g.status === 'declined'
                      ? <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center"><X className="w-4 h-4" /></span>
                      : <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center"><HelpCircle className="w-4 h-4" /></span>}
                </li>
              ))}
            </ul>
          )}
          <Link to="/GuestManagement" className="block mt-3 text-sm text-rose-600 font-medium">לכל ההזמנות ←</Link>
        </aside>
      </div>

      {/* Advanced: templates + history */}
      <div className="text-center">
        <button onClick={() => setShowAdvanced(v => !v)} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-rose-600">
          <Settings2 className="w-4 h-4" /> {showAdvanced ? 'הסתרת' : 'הצגת'} נוסחי הודעות והיסטוריית שליחות
        </button>
      </div>
      {showAdvanced && (
        <div className="space-y-5">
          <section className="bg-white rounded-2xl border border-rose-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">נוסחי הודעות</h2>
            <MessageTemplatesManager />
          </section>
          <section className="bg-white rounded-2xl border border-rose-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">היסטוריית שליחות</h2>
            <CampaignHistoryTable />
          </section>
        </div>
      )}

      <SendMessageWizard open={wizardOpen} onClose={() => setWizardOpen(false)} onSent={refresh} />
    </div>
  );
}
