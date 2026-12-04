import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Image, RefreshCw } from 'lucide-react';

const MODE_LABELS = {
  text_only_quick_reply: 'טקסט בלבד',
  image_card_template: 'כרטיס + תמונה',
};

const STEP_LABELS = {
  message_sent: '📤 נשלח',
  webhook_received: '📥 Webhook התקבל',
  guest_lookup: '🔍 חיפוש אורח',
  rsvp_attending_asked_count: '✅ מגיע - נשאל כמות',
  rsvp_declined: '❌ לא מגיע',
  rsvp_confirmed: '🎉 אושר + כמות',
  rsvp_unrecognized: '❓ קלט לא מזוהה',
  no_branch_matched: '⚠️ אין ענף תואם',
  fatal_error: '💥 שגיאה קריטית',
};

export default function MonitorPanel({ open, onClose }) {
  const [search, setSearch] = useState('');
  const [filterImage, setFilterImage] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterScope, setFilterScope] = useState('all');
  const [filterFlow, setFilterFlow] = useState('all');

  const { data: logs = [], isLoading, refetch } = useQuery({
    queryKey: ['rsvp-debug-logs'],
    queryFn: () => base44.entities.RsvpDebugLog.list('-created_date', 200),
    enabled: open,
  });

  const filtered = logs.filter(log => {
    if (filterFlow === 'outbound' && log.flow_type !== 'RSVP') return false;
    if (filterFlow === 'inbound' && log.flow_type !== 'RSVP_INBOUND') return false;
    if (filterImage === 'with_image' && !log.has_image) return false;
    if (filterImage === 'no_image' && log.has_image) return false;
    if (filterStatus !== 'all' && log.status !== filterStatus) return false;
    if (filterScope !== 'all' && log.send_scope !== filterScope) return false;
    if (search) {
      const s = search.toLowerCase();
      if (
        !log.phone?.toLowerCase().includes(s) &&
        !log.guest_name?.toLowerCase().includes(s) &&
        !log.twilio_message_sid?.toLowerCase().includes(s)
      ) return false;
    }
    return true;
  });

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>🔍 Monitor — לוג שליחת הודעות RSVP</span>
            <Button variant="ghost" size="sm" onClick={() => refetch()} className="text-gray-400">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 pb-3 border-b border-gray-100">
          <Input
            placeholder="חפש טלפון / שם / SID"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-48 h-8 text-sm"
            dir="rtl"
          />
          <select value={filterImage} onChange={e => setFilterImage(e.target.value)}
            className="h-8 text-sm border border-gray-200 rounded-md px-2 bg-white">
            <option value="all">כל הסוגים</option>
            <option value="with_image">עם תמונה</option>
            <option value="no_image">ללא תמונה</option>
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="h-8 text-sm border border-gray-200 rounded-md px-2 bg-white">
            <option value="all">כל הסטטוסים</option>
            <option value="success">הצלחה</option>
            <option value="failed">כשלון</option>
          </select>
          <select value={filterScope} onChange={e => setFilterScope(e.target.value)}
            className="h-8 text-sm border border-gray-200 rounded-md px-2 bg-white">
            <option value="all">כל השליחות</option>
            <option value="single">יחיד</option>
            <option value="bulk">המוני</option>
          </select>
          <select value={filterFlow} onChange={e => setFilterFlow(e.target.value)}
            className="h-8 text-sm border border-gray-200 rounded-md px-2 bg-white">
            <option value="all">יוצא + נכנס</option>
            <option value="outbound">📤 יוצא בלבד</option>
            <option value="inbound">📥 נכנס בלבד</option>
          </select>
          <span className="text-xs text-gray-400 self-center">{filtered.length} רשומות</span>
        </div>

        {/* Log list */}
        <div className="overflow-y-auto flex-1 space-y-2 pt-2">
          {isLoading && (
            <div className="flex justify-center py-10">
              <div className="w-6 h-6 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin" />
            </div>
          )}
          {!isLoading && filtered.length === 0 && (
            <p className="text-center text-gray-400 text-sm py-10">אין לוגים עדיין</p>
          )}
          {filtered.map(log => (
            <div key={log.id} className={`rounded-xl border p-4 text-sm ${
              log.status === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  {log.flow_type === 'RSVP_INBOUND'
                    ? <span className="text-base">📥</span>
                    : <span className="text-base">📤</span>}
                  {log.status === 'success'
                    ? <CheckCircle2 className="w-4 h-4 text-green-600" />
                    : <XCircle className="w-4 h-4 text-red-500" />}
                  <span className="font-semibold text-gray-800">{log.guest_name || log.guest_id || 'בדיקה'}</span>
                  <span className="text-gray-500 font-mono text-xs">{log.phone}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" className="text-xs">{log.send_scope === 'bulk' ? 'המוני' : 'יחיד'}</Badge>
                  {log.has_image
                    ? <Badge className="text-xs bg-blue-100 text-blue-700 border-0"><Image className="w-3 h-3 mr-1" />עם תמונה</Badge>
                    : <Badge className="text-xs bg-gray-100 text-gray-500 border-0">ללא תמונה</Badge>}
                  <Badge className={`text-xs border-0 ${log.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                    {log.status === 'success' ? 'הצלחה' : 'כשלון'}
                  </Badge>
                  <span className="text-xs text-gray-400">
                    {log.created_date ? new Date(log.created_date).toLocaleString('he-IL') : ''}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs text-gray-600 mb-2">
                <span><b>שלב:</b> {STEP_LABELS[log.step] || log.step || '—'}</span>
                <span><b>סוג:</b> {log.flow_type === 'RSVP_INBOUND' ? '📥 נכנס' : '📤 יוצא'}</span>
                {log.selected_mode && <span><b>מוד:</b> {MODE_LABELS[log.selected_mode] || log.selected_mode}</span>}
                {log.template_type && <span><b>תבנית:</b> {log.template_type}</span>}
                <span><b>Content SID:</b> <span className="font-mono">{log.content_sid || '—'}</span></span>
                <span><b>Message SID:</b> <span className="font-mono">{log.twilio_message_sid || '—'}</span></span>
                {log.image_url && (
                  <span className="col-span-2 truncate"><b>Image URL:</b> <a href={log.image_url} target="_blank" rel="noreferrer" className="text-blue-500 underline">{log.image_url}</a></span>
                )}
              </div>

              {log.message && (
                <div className="text-xs text-gray-500 bg-white/60 rounded px-2 py-1 mb-1">{log.step && <b>{log.step}: </b>}{log.message}</div>
              )}
              {log.error_details && (
                <div className="text-xs text-red-600 bg-red-100/60 rounded px-2 py-1 font-mono break-all">{log.error_details}</div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}