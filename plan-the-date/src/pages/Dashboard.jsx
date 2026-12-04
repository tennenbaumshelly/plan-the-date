import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Check, Sparkles, UserPlus, ChevronLeft, Send, AlertCircle } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { cn } from '@/lib/utils';

const openAssistant = (prompt, send = false) => window.dispatchEvent(new CustomEvent('open-assistant', { detail: { prompt, send } }));

const SUGGESTIONS = ['תוסיף את משפחת כהן, 4 אנשים, טלפון 050-1234567', 'מי עוד לא ענה?', 'הוסף הוצאה: DJ ₪9,000', 'תבנה לי רשימת משימות לחתונה'];

function AssistantBar() {
  const [text, setText] = useState('');
  const submit = (e) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t) return;
    openAssistant(t, true);
    setText('');
  };
  return (
    <section className="rounded-2xl p-5 bg-gradient-to-br from-violet-50 via-pink-50 to-rose-50 border border-violet-100 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center"><Sparkles className="w-4 h-4" /></span>
        <h2 className="font-semibold text-gray-900">העוזר החכם</h2>
      </div>
      <p className="text-sm text-gray-600 mb-3">כתבו בעברית פשוטה מה לעשות: להוסיף אורחים, הוצאות, משימות, ספקים או הושבה. העוזר מעדכן את המערכת בשבילכם (בלי לשלוח הודעות לאורחים).</p>
      <form onSubmit={submit} className="flex gap-2">
        <input value={text} onChange={e => setText(e.target.value)} placeholder="למשל: תוסיף 3 משימות לחודש הבא..."
          className="flex-1 min-w-0 h-11 rounded-xl border border-violet-200 bg-white px-4 text-sm focus:outline-none focus:ring-2 focus:ring-violet-200" />
        <button type="submit" disabled={!text.trim()} className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50">
          <Send className="w-4 h-4 rotate-180" /> שליחה
        </button>
      </form>
      <div className="flex flex-wrap gap-2 mt-3">
        {SUGGESTIONS.map(p => (
          <button key={p} onClick={() => openAssistant(p, true)} className="text-xs px-3 py-1.5 rounded-full bg-white/80 border border-violet-200 text-violet-700 hover:bg-violet-100">
            {p}
          </button>
        ))}
      </div>
    </section>
  );
}
const ils = (n) => `₪${Math.round(n || 0).toLocaleString('he-IL')}`;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'בוקר טוב';
  if (h < 17) return 'צהריים טובים';
  if (h < 21) return 'ערב טוב';
  return 'לילה טוב';
}

function Card({ title, linkTo, linkLabel, children, className }) {
  return (
    <section className={cn('bg-white rounded-2xl border border-rose-100 p-5 shadow-sm', className)}>
      {(title || linkTo) && (
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">{title}</h2>
          {linkTo && (
            <Link to={linkTo} className="text-sm text-rose-600 hover:text-rose-700 flex items-center gap-0.5">
              {linkLabel}<ChevronLeft className="w-4 h-4" />
            </Link>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

function NextSteps({ steps }) {
  const done = steps.filter(s => s.done).length;
  const nextIndex = steps.findIndex(s => !s.done);
  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-900">הצעדים הבאים</h2>
        <span className="text-sm text-gray-500">{done} מתוך {steps.length} הושלמו</span>
      </div>
      <div className="h-2 rounded-full bg-rose-100 mb-5 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-l from-rose-500 to-pink-400 transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((step, i) => {
          const isNext = i === nextIndex;
          return (
            <li key={step.title}>
              <Link
                to={step.to}
                className={cn(
                  'flex lg:flex-col gap-3 h-full rounded-xl border p-3 transition-colors',
                  step.done ? 'border-emerald-100 bg-emerald-50/50' :
                  isNext ? 'border-rose-300 bg-rose-50 ring-2 ring-rose-100' : 'border-rose-100 hover:bg-rose-50/50'
                )}
              >
                <span className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0',
                  step.done ? 'bg-emerald-500 text-white' : isNext ? 'bg-rose-600 text-white' : 'bg-rose-100 text-rose-700'
                )}>
                  {step.done ? <Check className="w-4 h-4" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={cn('block text-sm font-medium', step.done ? 'text-gray-500' : 'text-gray-900')}>{step.title}</span>
                  {!step.done && <span className="block text-xs text-gray-500 mt-0.5">{step.hint}</span>}
                  {isNext && <span className="inline-block text-xs font-semibold text-rose-600 mt-1">{step.cta} ←</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const q = (key, entity) => ({ queryKey: [key, user?.email], queryFn: () => base44.entities[entity].filter({ created_by: user.email }), enabled: !!user });
  const { data: guests = [] } = useQuery(q('guests', 'Guests'));
  const { data: budgetItems = [] } = useQuery(q('budgetItems', 'BudgetItem'));
  const { data: vendors = [] } = useQuery(q('vendors', 'Vendor'));
  const { data: tasks = [] } = useQuery(q('tasks', 'Task'));
  const { data: settings = [] } = useQuery(q('weddingSettings', 'WeddingSettings'));
  const { data: tables = [] } = useQuery({ ...q('seatingTables', 'SeatingTable'), retry: false });

  const s = settings[0] || {};
  const firstName = s.bride_name || user?.full_name?.split(' ')[0] || '';
  const daysLeft = s.wedding_date ? Math.ceil((new Date(s.wedding_date) - new Date()) / 86400000) : null;

  // RSVP
  const invitedOf = (g) => g.max_invited_count || g.min_invited_count || g.invited_count || 1;
  const totalInvited = guests.reduce((t, g) => t + invitedOf(g), 0);
  const confirmedPeople = guests.reduce((t, g) => t + (g.status === 'confirmed' ? (g.confirmed_count || 0) : 0), 0);
  const counts = {
    confirmed: guests.filter(g => g.status === 'confirmed').length,
    pending: guests.filter(g => g.status === 'pending').length,
    declined: guests.filter(g => g.status === 'declined').length,
    not_sent: guests.filter(g => !g.status || g.status === 'not_sent').length,
  };
  const rsvpPct = totalInvited ? Math.min(100, (confirmedPeople / totalInvited) * 100) : 0;

  // Budget (same logic as the Budget page)
  const budgetVendors = vendors.filter(v => v.include_in_budget && v.price);
  const committed = budgetVendors.reduce((t, v) => t + (v.price || 0), 0) + budgetItems.reduce((t, i) => t + (i.amount || 0), 0);
  const paid = budgetVendors.reduce((t, v) => {
    if (v.final_payment_paid) return t + (v.price || 0);
    if (v.deposit_required && v.deposit_paid) return t + (v.deposit_amount || 0);
    return t;
  }, 0) + budgetItems.filter(i => i.payment_status === 'paid').reduce((t, i) => t + (i.amount || 0), 0);
  const target = s.budget_target || 0;

  // Tasks
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const openTasks = tasks
    .filter(t => t.status !== 'completed')
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
    .slice(0, 4);

  const steps = [
    { title: 'פרטי החתונה', hint: 'שמות, תאריך ומקום', done: !!(s.wedding_date && (s.bride_name || s.groom_name)), to: '/Setup', cta: 'למילוי הפרטים' },
    { title: 'רשימת אורחים', hint: 'ידנית, מקובץ או מגוגל שיטס', done: guests.length > 0, to: '/GuestManagement', cta: 'להוספת אורחים' },
    { title: 'תמונת הזמנה', hint: 'נשלחת עם ההזמנה בוואטסאפ', done: !!s.invitation_image_url, to: '/Setup', cta: 'להעלאת תמונה' },
    { title: 'שליחת הזמנות', hint: 'אישורי הגעה מתעדכנים לבד', done: guests.length > 0 && counts.not_sent < guests.length, to: '/Messaging', cta: 'לשליחה' },
    { title: 'סידור הושבה', hint: 'אחרי שרוב האורחים אישרו', done: tables.length > 0, to: '/Seating', cta: 'לסידור הושבה' },
  ];

  const legend = [
    { key: 'confirmed', label: 'אישרו', color: 'bg-emerald-500' },
    { key: 'pending', label: 'ממתינים', color: 'bg-amber-400' },
    { key: 'declined', label: 'לא מגיעים', color: 'bg-rose-300' },
    { key: 'not_sent', label: 'טרם נשלח', color: 'bg-gray-300' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{greeting()}{firstName ? `, ${firstName}` : ''}</h1>
          <p className="text-gray-500 mt-1">
            {daysLeft === null ? 'בואו נתחיל לתכנן את החתונה' :
             daysLeft > 0 ? <>עוד <span className="font-semibold text-rose-600">{daysLeft}</span> ימים לחתונה</> :
             daysLeft === 0 ? 'היום החתונה! מזל טוב 🎉' : 'מזל טוב!'}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => openAssistant()} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-violet-200 bg-violet-50 text-violet-700 text-sm font-medium hover:bg-violet-100">
            <Sparkles className="w-4 h-4" /> שאלו את העוזר
          </button>
          <Link to="/GuestManagement" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 shadow-sm">
            <UserPlus className="w-4 h-4" /> הוספת אורחים
          </Link>
        </div>
      </header>

      <AssistantBar />

      <NextSteps steps={steps} />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* RSVP */}
        <Card title="אישורי הגעה" linkTo="/GuestManagement" linkLabel="לרשימה המלאה">
          {guests.length === 0 ? (
            <p className="text-sm text-gray-500">עוד אין אורחים ברשימה. <Link to="/GuestManagement" className="text-rose-600 font-medium">להוספת אורחים</Link></p>
          ) : (
            <>
              <p className="text-gray-700"><span className="text-3xl font-bold text-gray-900">{confirmedPeople}</span> אנשים אישרו מתוך {totalInvited} מוזמנים</p>
              <div className="h-2.5 rounded-full bg-rose-100 my-4 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${rsvpPct}%` }} />
              </div>
              <ul className="grid grid-cols-2 gap-2 text-sm">
                {legend.map(l => (
                  <li key={l.key} className="flex items-center gap-2 text-gray-600">
                    <span className={cn('w-2.5 h-2.5 rounded-full', l.color)} />
                    {l.label} · <span className="font-semibold text-gray-900">{counts[l.key]}</span>
                  </li>
                ))}
              </ul>
              {counts.pending > 0 && (
                <Link to="/Messaging" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-rose-600 hover:text-rose-700">
                  <Send className="w-4 h-4" /> שליחת תזכורת ל-{counts.pending} הממתינים
                </Link>
              )}
            </>
          )}
        </Card>

        {/* Budget */}
        <Card title="תקציב" linkTo="/Budget" linkLabel="לתקציב">
          <p className="text-gray-700">
            <span className="text-3xl font-bold text-gray-900">{ils(committed)}</span>
            {target > 0 && <> מתוך {ils(target)}</>}
          </p>
          {target > 0 && (
            <div className="h-2.5 rounded-full bg-rose-100 my-4 overflow-hidden flex">
              <div className="h-full bg-rose-600" style={{ width: `${Math.min(100, (paid / target) * 100)}%` }} />
              <div className="h-full bg-rose-300" style={{ width: `${Math.max(0, Math.min(100, ((committed - paid) / target) * 100))}%` }} />
            </div>
          )}
          <ul className="space-y-1.5 text-sm mt-3">
            <li className="flex justify-between"><span className="text-gray-500">שולם</span><span className="font-semibold text-gray-900">{ils(paid)}</span></li>
            <li className="flex justify-between"><span className="text-gray-500">נשאר לשלם</span><span className="font-semibold text-gray-900">{ils(committed - paid)}</span></li>
            {target > 0 && (
              <li className="flex justify-between"><span className="text-gray-500">{committed > target ? 'חריגה מהיעד' : 'נשאר מהיעד'}</span>
                <span className={cn('font-semibold', committed > target ? 'text-rose-600' : 'text-emerald-600')}>{ils(Math.abs(target - committed))}</span></li>
            )}
          </ul>
          {!target && <Link to="/Setup" className="mt-3 inline-block text-sm text-rose-600 font-medium">הגדרת יעד תקציב ←</Link>}
        </Card>

        {/* Tasks */}
        <Card title="משימות קרובות" linkTo="/Tasks" linkLabel="לכל המשימות">
          {openTasks.length === 0 ? (
            <p className="text-sm text-gray-500">אין משימות פתוחות. <Link to="/Tasks" className="text-rose-600 font-medium">להוספת משימה</Link></p>
          ) : (
            <ul className="divide-y divide-rose-50">
              {openTasks.map(t => {
                const late = t.due_date && new Date(t.due_date) < today;
                return (
                  <li key={t.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="flex items-center gap-2 text-gray-800">
                      {late && <AlertCircle className="w-4 h-4 text-rose-500" />}{t.title}
                    </span>
                    {t.due_date && (
                      <span className={cn('text-xs', late ? 'text-rose-600 font-semibold' : 'text-gray-500')}>
                        {late ? 'באיחור · ' : ''}{new Date(t.due_date).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

      </div>
    </div>
  );
}
