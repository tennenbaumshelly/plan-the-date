import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Lock, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export default function ChangePasswordSection() {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null); // { type: 'success'|'error', text: string }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg(null);

    if (form.next.length < 8) {
      return setMsg({ type: 'error', text: 'יש להזין סיסמה באורך של לפחות 8 תווים' });
    }
    if (form.next !== form.confirm) {
      return setMsg({ type: 'error', text: 'הסיסמאות אינן תואמות' });
    }

    setLoading(true);
    try {
      await base44.auth.changePassword({ current_password: form.current, new_password: form.next });
      setMsg({ type: 'success', text: 'הסיסמה עודכנה בהצלחה' });
      setForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      const detail = err?.data?.detail || err?.message || '';
      if (detail.toLowerCase().includes('wrong') || detail.toLowerCase().includes('incorrect') || detail.toLowerCase().includes('invalid')) {
        setMsg({ type: 'error', text: 'הסיסמה הנוכחית אינה נכונה' });
      } else {
        setMsg({ type: 'error', text: detail || 'אירעה שגיאה. נסה שנית.' });
      }
    }
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-rose-100 p-6" dir="rtl">
      <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
        <Lock className="w-4 h-4 text-rose-400" />
        שינוי סיסמה
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label className="text-xs text-gray-600">סיסמה נוכחית</Label>
          <Input
            type="password"
            className="mt-1"
            value={form.current}
            onChange={e => set('current', e.target.value)}
            required
          />
        </div>
        <div>
          <Label className="text-xs text-gray-600">סיסמה חדשה</Label>
          <Input
            type="password"
            className="mt-1"
            value={form.next}
            onChange={e => set('next', e.target.value)}
            required
          />
        </div>
        <div>
          <Label className="text-xs text-gray-600">אימות סיסמה חדשה</Label>
          <Input
            type="password"
            className="mt-1"
            value={form.confirm}
            onChange={e => set('confirm', e.target.value)}
            required
          />
        </div>

        {msg && (
          <div className={`flex items-center gap-2 text-sm rounded-xl px-3 py-2.5 ${
            msg.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-600 border border-red-200'
          }`}>
            {msg.type === 'success'
              ? <CheckCircle className="w-4 h-4 flex-shrink-0" />
              : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            {msg.text}
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="w-full bg-rose-500 hover:bg-rose-600 text-white rounded-xl h-10"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'עדכון סיסמה'}
        </Button>
      </form>
    </div>
  );
}