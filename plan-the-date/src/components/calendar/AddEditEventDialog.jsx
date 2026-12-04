import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { base44 } from '@/api/base44Client';
import { CalendarDays, Loader2, RefreshCw } from 'lucide-react';
import { reportError } from '@/lib/reportError';

const EVENT_TYPES = [
  { value: 'vendor_meeting', label: 'פגישה עם ספק' },
  { value: 'payment_due',    label: 'תשלום צפוי' },
  { value: 'dress_fitting',  label: 'מדידת שמלה' },
  { value: 'tasting',        label: 'טעימה' },
  { value: 'venue_meeting',  label: 'פגישת אולם' },
  { value: 'task_deadline',  label: 'דדליין משימה' },
  { value: 'reminder',       label: 'תזכורת' },
  { value: 'milestone',      label: 'אבן דרך' },
  { value: 'other',          label: 'אחר' },
];

const defaultForm = {
  title: '', date: '', start_time: '', end_time: '',
  location: '', notes: '', event_type: 'vendor_meeting',
  linked_vendor_id: '', linked_vendor_name: '',
  linked_task_id: '', linked_task_title: '',
  sync_to_gcal: false,
};

export default function AddEditEventDialog({ open, onClose, event, vendors, tasks, onSaved }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title || '', date: event.date || '',
        start_time: event.start_time || '', end_time: event.end_time || '',
        location: event.location || '', notes: event.notes || '',
        event_type: event.event_type || 'vendor_meeting',
        linked_vendor_id: event.linked_vendor_id || '',
        linked_vendor_name: event.linked_vendor_name || '',
        linked_task_id: event.linked_task_id || '',
        linked_task_title: event.linked_task_title || '',
        sync_to_gcal: event.google_calendar_synced || false,
      });
    } else {
      setForm(defaultForm);
    }
  }, [event, open]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleVendorChange = (vendorId) => {
    if (vendorId === '__none__') { set('linked_vendor_id', ''); set('linked_vendor_name', ''); return; }
    const v = vendors.find(v => v.id === vendorId);
    set('linked_vendor_id', vendorId);
    set('linked_vendor_name', v?.name || '');
  };

  const handleTaskChange = (taskId) => {
    if (taskId === '__none__') { set('linked_task_id', ''); set('linked_task_title', ''); return; }
    const t = tasks.find(t => t.id === taskId);
    set('linked_task_id', taskId);
    set('linked_task_title', t?.title || '');
  };

  const isEditing = !!(event?.id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
    const data = {
      title: form.title, date: form.date,
      start_time: form.start_time || null, end_time: form.end_time || null,
      location: form.location || null, notes: form.notes || null,
      event_type: form.event_type,
      linked_vendor_id: form.linked_vendor_id || null,
      linked_vendor_name: form.linked_vendor_name || null,
      linked_task_id: form.linked_task_id || null,
      linked_task_title: form.linked_task_title || null,
    };
    let saved;
    if (isEditing) {
      saved = await base44.entities.CalendarEvent.update(event.id, data);
      saved = { ...saved, id: event.id };
    } else {
      saved = await base44.entities.CalendarEvent.create(data);
    }
    setLoading(false);

    // Sync to Google Calendar only after we have a valid saved ID
    if (form.sync_to_gcal && saved?.id) {
      setSyncing(true);
      await base44.functions.invoke('syncCalendarEvent', { eventId: saved.id, action: 'sync' });
      setSyncing(false);
    }

    onSaved();
    } catch (err) {
      reportError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResync = async () => {
    if (!event?.id) return;
    setSyncing(true);
    await base44.functions.invoke('syncCalendarEvent', { eventId: event.id, action: 'sync' });
    setSyncing(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-teal-500" />
            {event ? 'עריכת אירוע' : 'אירוע חדש'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div>
            <Label>כותרת *</Label>
            <Input className="mt-1" required value={form.title} onChange={e => set('title', e.target.value)} placeholder="פגישה עם הצלם..." />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>סוג אירוע</Label>
              <Select value={form.event_type} onValueChange={v => set('event_type', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{EVENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>תאריך *</Label>
              <Input className="mt-1" type="date" required value={form.date} onChange={e => set('date', e.target.value)} />
            </div>
            <div>
              <Label>שעת התחלה</Label>
              <Input className="mt-1" type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} />
            </div>
            <div>
              <Label>שעת סיום</Label>
              <Input className="mt-1" type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} />
            </div>
          </div>

          <div>
            <Label>מיקום</Label>
            <Input className="mt-1" value={form.location} onChange={e => set('location', e.target.value)} placeholder="כתובת / קישור..." />
          </div>

          {/* Vendor link */}
          {vendors.length > 0 && (
            <div>
              <Label>קישור לספק (אופציונלי)</Label>
              <Select value={form.linked_vendor_id || ''} onValueChange={handleVendorChange}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="בחר ספק..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">ללא</SelectItem>
                  {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Task link */}
          {tasks.length > 0 && (
            <div>
              <Label>קישור למשימה (אופציונלי)</Label>
              <Select value={form.linked_task_id || ''} onValueChange={handleTaskChange}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="בחר משימה..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">ללא</SelectItem>
                  {tasks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label>הערות</Label>
            <Textarea className="mt-1 h-16" value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>

          {/* Google Calendar sync */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <Label className="text-sm cursor-pointer">סנכרן ל-Google Calendar</Label>
              </div>
              <Switch checked={form.sync_to_gcal} onCheckedChange={v => set('sync_to_gcal', v)} />
            </div>
            {event?.google_calendar_synced && (
              <div className="flex items-center justify-between text-xs text-blue-600">
                <span>מסונכרן עם Google Calendar</span>
                <Button type="button" size="sm" variant="ghost" onClick={handleResync} disabled={syncing}
                  className="h-6 text-xs text-blue-500 hover:bg-blue-100">
                  {syncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  סנכרן מחדש
                </Button>
              </div>
            )}
            {event?.sync_error && (
              <p className="text-xs text-red-500">שגיאת סנכרון: {event.sync_error}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>ביטול</Button>
            <Button type="submit" disabled={loading || syncing} className="bg-teal-500 hover:bg-teal-600 text-white">
              {loading ? 'שומר...' : syncing ? 'מסנכרן...' : event ? 'עדכן' : 'צור אירוע'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}