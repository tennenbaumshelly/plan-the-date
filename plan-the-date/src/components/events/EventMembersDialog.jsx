import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { Loader2, UserPlus, Trash2, Crown, Shield, Eye } from 'lucide-react';

const ROLE_LABEL = { owner: 'בעלים', admin: 'מנהל', viewer: 'צופה' };
const ROLE_ICON = { owner: Crown, admin: Shield, viewer: Eye };

export default function EventMembersDialog({ open, onClose, event }) {
  const [members, setMembers] = useState([]);
  const [myRole, setMyRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('viewer');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!event) return;
    setLoading(true);
    try {
      const res = await base44.functions.invoke('manageEventMembers', { action: 'list', event_id: event.id });
      setMembers(res.data?.members || []);
      setMyRole(res.data?.myRole || null);
    } catch (e) {
      setMembers([]);
      setMyRole(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (open) load(); }, [open, event?.id]);

  const canManage = myRole === 'owner' || myRole === 'admin';

  const invite = async () => {
    if (!email.trim()) return;
    setBusy(true);
    try {
      await base44.functions.invoke('manageEventMembers', {
        action: 'invite', event_id: event.id, email: email.trim(), role,
      });
      setEmail('');
      await load();
    } catch (e) {
      alert('ההזמנה נכשלה: ' + (e?.response?.data?.error || e.message));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (m) => {
    if (!confirm(`להסיר את ${m.user_email} מהאירוע?`)) return;
    try {
      await base44.functions.invoke('manageEventMembers', { action: 'remove', member_id: m.id });
      await load();
    } catch (e) {
      alert('ההסרה נכשלה: ' + (e?.response?.data?.error || e.message));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>חברי צוות — {event?.event_name}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              {members.map((m) => {
                const RoleIcon = ROLE_ICON[m.role] || Eye;
                return (
                  <div key={m.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-rose-50 bg-white">
                    <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-500">
                      <RoleIcon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{m.user_email}</div>
                      <div className="text-xs text-gray-400">{ROLE_LABEL[m.role] || m.role}{m.invited_by ? ` · הוזמן ע"י ${m.invited_by}` : ''}</div>
                    </div>
                    {canManage && m.role !== 'owner' && (
                      <Button size="icon" variant="ghost" className="text-rose-600 h-8 w-8" onClick={() => remove(m)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })}
              {members.length === 0 && <p className="text-sm text-gray-400">אין חברי צוות.</p>}
            </div>

            {canManage && (
              <div className="space-y-2 pt-2 border-t border-rose-50">
                <Label>הזמנת חבר צוות חדש</Label>
                <div className="flex gap-2">
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="אימייל" className="flex-1" />
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">מנהל</SelectItem>
                      <SelectItem value="viewer">צופה</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={invite} disabled={busy || !email.trim()}>
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  </Button>
                </div>
                <p className="text-xs text-gray-400">משתמשים שכבר רשומים יקבלו גישה מיד. אחרת יישלח הזמנה להרשמה.</p>
              </div>
            )}
            {!canManage && (
              <p className="text-xs text-gray-400">התפקיד שלך: {ROLE_LABEL[myRole] || myRole}. רק בעלים/מנהל יכולים להזמין חברי צוות.</p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}