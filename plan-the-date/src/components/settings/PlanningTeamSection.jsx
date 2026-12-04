import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Users, Plus, Trash2, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useWedding } from '@/lib/WeddingContext';
import { useAuth } from '@/lib/AuthContext';
import { reportError } from '@/lib/reportError';

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export default function PlanningTeamSection() {
  const { activeWedding, refreshWedding } = useWedding();
  const { user } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [msg, setMsg] = useState(null);

  const teamEmails = activeWedding?.team_emails || [];
  const ownerEmail = activeWedding?.created_by?.trim().toLowerCase();

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const handleAdd = async () => {
    setMsg(null);
    const email = newEmail.trim().toLowerCase();
    if (!isValidEmail(email)) return showMsg('error', 'יש להזין כתובת מייל תקינה');
    if (email === ownerEmail) return showMsg('error', 'המייל הזה הוא של הבעלים ולא ניתן להוסיפו');
    if (teamEmails.map(e => e.trim().toLowerCase()).includes(email)) {
      return showMsg('error', 'המייל הזה כבר נמצא בצוות המתכנן');
    }

    setLoading(true);
    try {
    const updated = [...teamEmails, email];
    await base44.entities.WeddingSettings.update(activeWedding.id, { team_emails: updated });
    await refreshWedding();
    setNewEmail('');
    setLoading(false);
    showMsg('success', 'המייל נוסף לצוות בהצלחה');
    } catch (err) {
      reportError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (emailToRemove) => {
    setRemoving(emailToRemove);
    const updated = teamEmails.filter(e => e.trim().toLowerCase() !== emailToRemove.trim().toLowerCase());
    await base44.entities.WeddingSettings.update(activeWedding.id, { team_emails: updated });
    await refreshWedding();
    setRemoving(null);
    showMsg('success', 'המייל הוסר מהצוות');
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-rose-100 p-6" dir="rtl">
      <h2 className="text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
        <Users className="w-4 h-4 text-rose-400" />
        צוות מתכנן
      </h2>
      <p className="text-xs text-gray-400 mb-5">
        כאן אפשר להוסיף מיילים של אנשים שיוכלו להיכנס לחשבון שלהם ולנהל יחד איתך את החתונה.
      </p>

      {/* Owner row */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 mb-1.5">בעלים</div>
        <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl">
          <Users className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="text-sm text-gray-700 flex-1">{activeWedding?.created_by}</span>
          <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">בעלים</span>
        </div>
      </div>

      {/* Team members */}
      {teamEmails.length > 0 && (
        <div className="mb-4 space-y-2">
          <div className="text-xs text-gray-500 mb-1.5">חברי צוות</div>
          {teamEmails.map(email => (
            <div key={email} className="flex items-center gap-2 px-3 py-2.5 bg-rose-50 border border-rose-100 rounded-xl">
              <Users className="w-4 h-4 text-rose-400 flex-shrink-0" />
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

      {/* Add email */}
      <div className="flex gap-2">
        <Input
          type="email"
          value={newEmail}
          onChange={e => setNewEmail(e.target.value)}
          placeholder="הכנס/י כתובת מייל"
          className="flex-1"
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
        />
        <Button
          onClick={handleAdd}
          disabled={loading || !newEmail.trim()}
          className="bg-rose-500 hover:bg-rose-600 text-white rounded-xl px-4 shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> הוסף/י לצוות</>}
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