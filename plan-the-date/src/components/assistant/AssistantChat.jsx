import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles, X, Send, Loader2, RotateCcw } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const EXAMPLES = [
  'תוסיף את משפחת כהן, 4 אנשים, מצד החתן, 0501234567',
  'תוסיף משימה לסגור צלם עד סוף החודש',
  'כמה אורחים אישרו הגעה עד עכשיו?',
  'תוסיף הוצאה: אולם 85,000 ש"ח, שולמה מקדמה 10,000',
  'תיצור שולחן 5 עם 12 כיסאות ותושיב בו את משפחת כהן',
  'תעדכן את תאריך החתונה ל-12.6.2027',
];

const STORAGE_KEY = 'assistant-chat';

function loadHistory() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}

/**
 * "העוזר החכם": a tab on the side of the screen that opens a full-height chat
 * panel. The assistant can read, add, update and delete everything in the
 * wedding (except sending messages to guests).
 */
export default function AssistantChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadHistory);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40))); } catch { /* ignore */ }
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 50); }, [open]);

  // Other screens can open the assistant (optionally with a suggested prompt)
  useEffect(() => {
    const onOpen = (e) => {
      setOpen(true);
      const p = e.detail?.prompt;
      if (p && e.detail?.send) setTimeout(() => sendRef.current?.(p), 50);
      else if (p) setInput(p);
    };
    window.addEventListener('open-assistant', onOpen);
    return () => window.removeEventListener('open-assistant', onOpen);
  }, []);

  const sendRef = useRef(null);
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
      if (res.data.changed) queryClient.invalidateQueries(); // refresh what's on screen
    } catch (err) {
      const msg = err.message === 'Failed to fetch'
        ? 'העוזר עוד לא מחובר לשרת. צריך להפעיל אותו ב-Supabase.'
        : err.message;
      setMessages([...next, { role: 'assistant', content: `לא הצלחתי: ${msg}`, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };


  sendRef.current = send;
  return (
    <>
      {/* Side tab */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed left-0 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-2 rounded-r-2xl bg-gradient-to-b from-rose-500 to-pink-500 px-2.5 py-4 text-white shadow-lg hover:px-3.5 transition-all"
          aria-label="פתיחת העוזר החכם"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-sm font-medium [writing-mode:vertical-rl]">העוזר החכם</span>
        </button>
      )}

      {/* Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-full sm:w-[420px] bg-white border-r border-rose-100 shadow-2xl flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        dir="rtl"
        aria-hidden={!open}
        inert={open ? undefined : ""}
      >
        <header className="flex items-center justify-between px-4 py-3 border-b border-rose-100">
          <div className="flex items-center gap-2 font-semibold text-gray-800">
            <Sparkles className="w-5 h-5 text-rose-500" /> העוזר החכם
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button onClick={() => setMessages([])} className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50" title="שיחה חדשה" aria-label="שיחה חדשה">
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button onClick={() => setOpen(false)} className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50" aria-label="סגירה">
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4 text-[15px] leading-relaxed">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p className="text-gray-600">היי! אני יכול להוסיף, לעדכן ולמחוק כל דבר בחתונה: אורחים, משימות, ספקים, תקציב, לוח שנה והושבה. רק לשלוח הודעות למוזמנים אני לא יכול. נסו למשל:</p>
              {EXAMPLES.map((ex) => (
                <button key={ex} onClick={() => send(ex)}
                  className="block w-full text-right rounded-xl border border-rose-100 bg-rose-50/50 px-3 py-2 text-sm text-gray-700 hover:bg-rose-50">
                  {ex}
                </button>
              ))}
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-start' : 'flex justify-end'}>
              <div className={
                m.role === 'user'
                  ? 'max-w-[85%] rounded-2xl rounded-tr-sm bg-rose-500 text-white px-3.5 py-2 whitespace-pre-wrap'
                  : `max-w-[90%] rounded-2xl rounded-tl-sm px-3.5 py-2 whitespace-pre-wrap ${m.error ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-800'}`
              }>
                {m.content}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex justify-end">
              <div className="rounded-2xl bg-gray-100 px-3.5 py-2 text-gray-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> עובד על זה…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="p-3 border-t border-rose-100">
          <div className="flex items-end gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-2 focus-within:ring-2 focus-within:ring-rose-200">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="מה לעשות? (Enter לשליחה)"
              className="flex-1 resize-none bg-transparent text-sm focus:outline-none max-h-40 py-1.5"
              disabled={busy}
            />
            <button type="submit" disabled={busy || !input.trim()}
              className="rounded-xl bg-rose-500 p-2 text-white disabled:opacity-40" aria-label="שליחה">
              <Send className="w-4 h-4 rotate-180" />
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
