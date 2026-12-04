import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Mail, Plus, Trash2, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export default function LinkedEmailsSection({ user }) {
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [msg, setMsg] = useState(null);

  const additionalEmails = user?.additional_emails || [];
  const mainEmail = user?.email?.trim().toLowerCase();

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const handleAdd = async () => {
    setMsg(null);
    const email = newEmail.trim().toLowerCase();

    if (!isValidEmail(email)) return showMsg('error', 'יש להזין כתובת מייל תקינה');
    if (email === mainEmail) return showMsg('error', 'המייל הזה כבר מחובר לחשבון');
    if (additionalEmails.map(e => e.trim().toLowerCase()).includes(email)) {
      return showMsg('error', 'המייל הזה כבר מחובר לחשבון');
    }

    setLoading(true);
    try {
      // Use backend function to check availability — it skips deleted users and cleans up stale references
      const res = await base44.functions.invoke('checkEmailAvailability', {
        email,
        current_user_id: user.id,
      });

      if (!res.data.available) {
        return showMsg('error', 'המייל הזה כבר נמצא בשימוש בחשבון אחר');
      }

      const updated = [...additionalEmails, email];
      await base44.auth.updateMe({ additional_emails: updated });
      setNewEmail('');
      showMsg('success', 'המייל נוסף בהצלחה');
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      showMsg('error', err?.message || 'אירעה שגיאה. נסה שנית.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (emailToRemove) => {
    setRemoving(emailToRemove);
    try {
      const updated = additionalEmails.filter(e => e.trim().toLowerCase() !== emailToRemove.trim().toLowerCase());
      await base44.auth.updateMe({ additional_emails: updated });
      showMsg('success', 'המייל הוסר בהצלחה');
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      showMsg('error', err?.message || 'אירעה שגיאה. נסה שנית.');
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-rose-100 p-6" dir="rtl">
      <h2 className="text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
        <Mail className="w-4 h-4 text-rose-400" />
        כתובות מייל מחוברות לחשבון
      </h2>
      <p className="text-xs text-gray-400 mb-5">
        כאן אפשר להוסיף כתובות מייל נוספות שיאפשרו התחברות לאותו חשבון ולאותה חתונה.
      </p>

      {/* Main email (read-only) */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 mb-1.5">מייל ראשי</div>
        <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl">
          <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="text-sm text-gray-700 flex-1">{user?.email}</span>
          <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">ראשי</span>
        </div>
      </div>

      {/* Additional emails list */}
      {additionalEmails.length > 0 && (
        <div className="mb-4 space-y-2">
          <div className="text-xs text-gray-500 mb-1.5">מיילים נוספים</div>
          {additionalEmails.map(email => (
            <div key={email} className="flex items-center gap-2 px-3 py-2.5 bg-rose-50 border border-rose-100 rounded-xl">
              <Mail className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span className="text-sm text-gray-700 flex-1">{email}</span>
              <button
                onClick={() => handleRemove(email)}
                disabled={removing === email}
                className="text-xs text-red-400 hover:text-red-600 transition-colors flex items-center gap-1 disabled:opacity-50"
              >
                {removing === email
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : <Trash2 className="w-3.5 h-3.5" />}
                הסר/י
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add new email */}
      <div className="flex gap-2">
        <Input
          type="email"
          value={newEmail}
          onChange={e => setNewEmail(e.target.value)}
          placeholder="הכנס/י כתובת מייל נוספת"
          className="flex-1"
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
        />
        <Button
          onClick={handleAdd}
          disabled={loading || !newEmail.trim()}
          className="bg-rose-500 hover:bg-rose-600 text-white rounded-xl px-4 shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> הוסף/י מייל</>}
        </Button>
      </div>

      {msg && (
        <div className={`flex items-center gap-2 text-sm rounded-xl px-3 py-2.5 mt-3 ${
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
    </div>
  );
}