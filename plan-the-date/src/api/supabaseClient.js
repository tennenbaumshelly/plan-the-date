import { createClient } from '@supabase/supabase-js';

// Public project values (safe to ship: access is enforced by row-level security).
// Environment variables override them, e.g. for a separate test project.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://miacwcsisstoodwqkiql.supabase.co';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1pYWN3Y3Npc3N0b29kd3FraXFsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNzE4MzIsImV4cCI6MjExMTk0NzgzMn0.pwVMcUmhC_jxVQWmbrM7T16jUjGCDlsjZmIyZB5I608';

if (!url || !anonKey) {
  // Shown in the browser console if the .env / Vercel variables are missing.
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY environment variables');
}

export const SUPABASE_URL = url;
export const SUPABASE_ANON_KEY = anonKey;

// Every request gives up after 20s instead of leaving the screen loading forever.
const fetchWithTimeout = (input, init = {}) => {
  const timeout = AbortSignal.timeout(20000);
  const signal = init.signal && AbortSignal.any ? AbortSignal.any([init.signal, timeout]) : (init.signal || timeout);
  return fetch(input, { ...init, signal });
};

export const supabase = createClient(url || 'http://localhost', anonKey || 'missing', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    // The default cross-tab lock (navigator.locks) can hang every request in some
    // browsers/embedded views; a simple in-page lock is enough for this app.
    lock: async (_name, _acquireTimeout, fn) => fn(),
  },
  global: { fetch: fetchWithTimeout },
});
