import { useState } from 'react';
import { Heart, Loader2 } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const ERRORS = {
  'Invalid login credentials': 'מייל או סיסמה שגויים',
  'Email not confirmed': 'צריך לאשר את המייל קודם — חפשו את המייל מאיתנו בתיבת הדואר',
  'User already registered': 'כבר קיים משתמש עם המייל הזה. נסו להתחבר.',
  'Password should be at least 6 characters.': 'הסיסמה צריכה להכיל לפחות 6 תווים',
};
const translate = (msg) => ERRORS[msg] || msg;

function Shell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-50 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-rose-100 p-8 space-y-6">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-rose-500 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg">
              <Heart className="w-7 h-7 text-white fill-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export default function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const email = form.email.trim().toLowerCase();
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: form.password });
        if (error) throw error;
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: form.password,
          options: { data: { full_name: form.name.trim() }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) setInfo('נרשמת! שלחנו לך מייל לאישור. אחרי האישור אפשר להתחבר.');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
        setInfo('אם המייל רשום אצלנו, נשלח אליו קישור לאיפוס סיסמה.');
      }
    } catch (err) {
      setError(translate(err.message));
    } finally {
      setBusy(false);
    }
  };

  const titles = {
    login: ['ברוכים הבאים ל-PlanTheDate', 'התחברו כדי לנהל את החתונה שלכם'],
    signup: ['פתיחת חשבון חדש', 'כמה שניות ואתם בפנים'],
    forgot: ['שכחתי סיסמה', 'נשלח לכם קישור לאיפוס'],
  };

  return (
    <Shell title={titles[mode][0]} subtitle={titles[mode][1]}>
      <form onSubmit={submit} className="space-y-4">
        {mode === 'signup' && (
          <div className="space-y-1.5">
            <Label htmlFor="name">שם מלא</Label>
            <Input id="name" value={form.name} onChange={set('name')} required autoComplete="name" />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">מייל</Label>
          <Input id="email" type="email" dir="ltr" value={form.email} onChange={set('email')} required autoComplete="email" />
        </div>
        {mode !== 'forgot' && (
          <div className="space-y-1.5">
            <Label htmlFor="password">סיסמה</Label>
            <Input id="password" type="password" dir="ltr" minLength={6} value={form.password} onChange={set('password')} required
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
          </div>
        )}
        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2">{error}</p>}
        {info && <p className="text-sm text-emerald-700 bg-emerald-50 rounded-lg p-2">{info}</p>}
        <Button type="submit" disabled={busy} className="w-full bg-rose-500 hover:bg-rose-600">
          {busy && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
          {mode === 'login' ? 'התחברות' : mode === 'signup' ? 'הרשמה' : 'שליחת קישור'}
        </Button>
      </form>

      <div className="text-center text-sm text-gray-500 space-y-2">
        {mode === 'login' && (
          <>
            <button className="text-rose-600 hover:underline block w-full" onClick={() => setMode('signup')}>אין לך חשבון? להרשמה</button>
            <button className="hover:underline block w-full" onClick={() => setMode('forgot')}>שכחתי סיסמה</button>
          </>
        )}
        {mode !== 'login' && (
          <button className="text-rose-600 hover:underline" onClick={() => setMode('login')}>חזרה להתחברות</button>
        )}
      </div>
    </Shell>
  );
}

/** Shown after clicking the reset link from the email. */
export function SetNewPassword() {
  const { finishPasswordRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(translate(error.message));
    finishPasswordRecovery();
  };

  return (
    <Shell title="בחירת סיסמה חדשה">
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="np">סיסמה חדשה</Label>
          <Input id="np" type="password" dir="ltr" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
        </div>
        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full bg-rose-500 hover:bg-rose-600">
          {busy && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
          שמירה
        </Button>
      </form>
    </Shell>
  );
}
