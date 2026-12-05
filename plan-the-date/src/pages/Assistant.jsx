import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, Loader2, Plus, Sparkles } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { cn } from '@/lib/utils';

// Same history as the side panel, so a conversation continues in both places.
const STORAGE_KEY = 'assistant-chat';
const MODEL_LABEL = 'Claude Sonnet 5.5';

const SUGGESTIONS = [
  'תוסיף את משפחת כהן, 4 אנשים, טלפון 050-1234567',
  'מי עוד לא ענה?',
  'הוסף הוצאה: DJ 7,500 ש"ח',
  'תבנה לי רשימת משימות לחתונה',
  'כמה נשאר לנו מהתקציב?',
];

function loadHistory() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'בוקר טוב';
  if (h < 17) return 'צהריים טובים';
  if (h < 21) return 'ערב טוב';
  return 'לילה טוב';
}

function friendlyError(err) {
  const m = err?.message || '';
  if (m.includes('ANTHROPIC_API_KEY')) return 'העוזר עוד לא מחובר: חסר מפתח Claude (ANTHROPIC_API_KEY) ב-Supabase.';
  if (m === 'Failed to fetch' || m.includes('NetworkError')) return 'אין חיבור לשרת כרגע. בדקו את האינטרנט ונסו שוב.';
  return m || 'משהו השתבש. נסו שוב.';
}

function Composer({ value, onChange, onSend, busy, big, inputRef }) {
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); }
  };
  return (
    <div className={cn('bg-white border border-rose-100 rounded-2xl shadow-[0_2px_12px_rgba(63,29,56,0.06)] focus-within:border-rose-300 transition-colors', big ? 'p-4' : 'p-3')}>
      <textarea
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        rows={big ? 3 : 1}
        placeholder={big ? 'במה אפשר לעזור היום?' : 'הודעה לעוזר...'}
        className="w-full resize-none bg-transparent text-[15px] text-gray-900 placeholder:text-gray-400 focus:outline-none leading-relaxed max-h-48"
      />
      <div className="flex items-center justify-between mt-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
          <Sparkles className="w-3.5 h-3.5 text-rose-500" /> {MODEL_LABEL}
        </span>
        <button
          onClick={onSend}
          disabled={!value.trim() || busy}
          aria-label="שליחה"
          className="w-9 h-9 rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center disabled:opacity-40 transition-opacity"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function Assistant() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState(loadHistory);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const { data: settings = [] } = useQuery({
    queryKey: ['weddingSettings', user?.email],
    queryFn: () => base44.entities.WeddingSettings.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const name = settings[0]?.bride_name || user?.full_name?.split(' ')[0] || '';

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40))); } catch { /* ignore */ }
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => { inputRef.current?.focus(); }, [messages.length === 0]);

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setBusy(true);
    try {
      const history = next.filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
      const res = await base44.functions.invoke('assistant', { messages: history });
      setMessages([...next, { role: 'assistant', content: res.data.reply }]);
      if (res.data.changed) queryClient.invalidateQueries();
    } catch (err) {
      setMessages([...next, { role: 'assistant', content: friendlyError(err), error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const newChat = () => { setMessages([]); setInput(''); };

  // ---- Empty state: centered greeting + big composer (like a fresh chat) ----
  if (messages.length === 0) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] md:min-h-screen flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl">
          <h1 className="flex items-center justify-center gap-3 text-3xl sm:text-4xl font-semibold text-gray-900 mb-8">
            <Sparkles className="w-8 h-8 text-rose-500" strokeWidth={2.2} />
            {greeting()}{name ? `, ${name}` : ''}
          </h1>
          <Composer value={input} onChange={setInput} onSend={() => send()} busy={busy} big inputRef={inputRef} />
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(s)}
                className="text-sm px-3.5 py-1.5 rounded-full border border-rose-100 bg-white text-gray-600 hover:bg-rose-50 hover:text-rose-700 transition-colors">
                {s}
              </button>
            ))}
          </div>
          <p className="text-center text-xs text-gray-400 mt-6">
            העוזר יכול להוסיף, לעדכן ולמחוק אורחים, הוצאות, משימות, ספקים והושבה. הוא לא שולח הודעות לאורחים.
          </p>
        </div>
      </div>
    );
  }

  // ---- Conversation ----
  return (
    <div className="min-h-[calc(100vh-3.5rem)] md:min-h-screen flex flex-col">
      <div className="sticky top-14 md:top-0 z-10 bg-rose-50/80 backdrop-blur border-b border-rose-100">
        <div className="max-w-3xl mx-auto px-4 h-12 flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-medium text-gray-800">
            <Sparkles className="w-4 h-4 text-rose-500" /> העוזר החכם
          </span>
          <button onClick={newChat} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-100">
            <Plus className="w-4 h-4" /> שיחה חדשה
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 space-y-6">
        {messages.map((m, i) => m.role === 'user' ? (
          <div key={i} className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl bg-rose-100 text-gray-900 px-4 py-2.5 text-[15px] whitespace-pre-wrap leading-relaxed">
              {m.content}
            </div>
          </div>
        ) : (
          <div key={i} className="flex gap-3">
            <span className="w-7 h-7 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-500" />
            </span>
            <div className={cn('flex-1 text-[15px] whitespace-pre-wrap leading-relaxed pt-0.5', m.error ? 'text-rose-700' : 'text-gray-800')}>
              {m.content}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex gap-3 items-center text-sm text-gray-500">
            <span className="w-7 h-7 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center">
              <Loader2 className="w-3.5 h-3.5 text-rose-500 animate-spin" />
            </span>
            עובד על זה...
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="sticky bottom-0 bg-gradient-to-t from-rose-50 via-rose-50/95 to-transparent pt-4 pb-4">
        <div className="max-w-3xl mx-auto px-4">
          <Composer value={input} onChange={setInput} onSend={() => send()} busy={busy} inputRef={inputRef} />
        </div>
      </div>
    </div>
  );
}
