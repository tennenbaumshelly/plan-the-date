import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, RefreshCw, ChevronLeft, ChevronRight, Pencil, Trash2, CalendarDays, List } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, parseISO, isToday } from 'date-fns';
import AddEditEventDialog from '@/components/calendar/AddEditEventDialog';
import { useToast } from '@/components/ui/use-toast';
import { base44 as b44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const EVENT_TYPE_CFG = {
  vendor_meeting: { label: 'פגישת ספק',    color: 'bg-blue-500',   light: 'bg-blue-50 text-blue-700 border-blue-200' },
  payment_due:    { label: 'תשלום',         color: 'bg-red-500',    light: 'bg-red-50 text-red-700 border-red-200' },
  dress_fitting:  { label: 'מדידת שמלה',   color: 'bg-pink-500',   light: 'bg-pink-50 text-pink-700 border-pink-200' },
  tasting:        { label: 'טעימה',         color: 'bg-amber-500',  light: 'bg-amber-50 text-amber-700 border-amber-200' },
  venue_meeting:  { label: 'פגישת אולם',   color: 'bg-purple-500', light: 'bg-purple-50 text-purple-700 border-purple-200' },
  task_deadline:  { label: 'דדליין',        color: 'bg-orange-500', light: 'bg-orange-50 text-orange-700 border-orange-200' },
  reminder:       { label: 'תזכורת',        color: 'bg-teal-500',   light: 'bg-teal-50 text-teal-700 border-teal-200' },
  milestone:      { label: 'אבן דרך',       color: 'bg-emerald-500',light: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  other:          { label: 'אחר',            color: 'bg-gray-400',   light: 'bg-gray-50 text-gray-600 border-gray-200' },
};

const WEEKDAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

function SyncIcon({ synced, error }) {
  if (error) return <span title={error} className="w-2 h-2 rounded-full bg-red-400 inline-block flex-shrink-0" />;
  if (synced) return (
    <svg className="w-3 h-3 text-blue-500 flex-shrink-0" viewBox="0 0 24 24">
      <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
    </svg>
  );
  return null;
}

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState('month'); // 'month' | 'list'
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { user } = useAuth();

  const { data: events = [] } = useQuery({
    queryKey: ['calendarEvents', user?.email],
    queryFn: () => base44.entities.CalendarEvent.filter({ created_by: user.email }, { sort: '-date', limit: 300 }).then(r => r.items),
    enabled: !!user,
  });
  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors', user?.email],
    queryFn: () => base44.entities.Vendor.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', user?.email],
    queryFn: () => base44.entities.Task.filter({ created_by: user.email }),
    enabled: !!user,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['calendarEvents'] });

  const handleDelete = async (ev) => {
    if (!confirm(`למחוק "${ev.title}"?`)) return;
    if (ev.google_calendar_event_id) {
      await b44.functions.invoke('syncCalendarEvent', { eventId: ev.id, action: 'delete' });
    }
    await base44.entities.CalendarEvent.delete(ev.id);
    refresh();
    toast({ title: 'האירוע נמחק' });
  };

  const handleSaved = () => { setDialogOpen(false); setEditing(null); refresh(); };

  const openNew = (date) => {
    setEditing(null);
    setSelectedDate(date ? format(date, 'yyyy-MM-dd') : null);
    setDialogOpen(true);
  };

  // ── Month view ──────────────────────────────────────────────────────────────
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  // pad start
  const startDow = monthStart.getDay(); // 0=Sun
  const paddedDays = [...Array(startDow).fill(null), ...days];

  const eventsOnDay = (day) => events.filter(e => e.date && isSameDay(parseISO(e.date), day));

  // ── List view ───────────────────────────────────────────────────────────────
  const upcomingEvents = [...events]
    .filter(e => e.date)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="min-h-screen bg-stone-50/60">
      <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-gray-800">לוח שנה</h1>
            <div className="flex border border-gray-200 rounded-lg overflow-hidden">
              <button onClick={() => setView('month')}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${view === 'month' ? 'bg-gray-800 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                <CalendarDays className="w-3.5 h-3.5 inline ml-1" />חודש
              </button>
              <button onClick={() => setView('list')}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${view === 'list' ? 'bg-gray-800 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                <List className="w-3.5 h-3.5 inline ml-1" />רשימה
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={refresh} className="border-gray-200 text-gray-500 hover:bg-gray-50">
              <RefreshCw className="w-4 h-4 ml-1" /> רענון
            </Button>
            <Button size="sm" onClick={() => openNew(null)} className="bg-rose-500 hover:bg-rose-600 text-white">
              <Plus className="w-4 h-4 ml-1" /> אירוע חדש
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">

        {view === 'month' ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Month navigation */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
              <button onClick={() => setCurrentMonth(m => subMonths(m, 1))}
                className="w-8 h-8 rounded-lg hover:bg-gray-50 flex items-center justify-center transition-colors">
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </button>
              <h2 className="text-base font-semibold text-gray-800">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <button onClick={() => setCurrentMonth(m => addMonths(m, 1))}
                className="w-8 h-8 rounded-lg hover:bg-gray-50 flex items-center justify-center transition-colors">
                <ChevronLeft className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 border-b border-gray-50">
              {WEEKDAYS.map(d => (
                <div key={d} className="py-2 text-center text-xs font-medium text-gray-400">{d}</div>
              ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7">
              {paddedDays.map((day, idx) => {
                const dayEvents = day ? eventsOnDay(day) : [];
                const today = day && isToday(day);
                const inMonth = day && isSameMonth(day, currentMonth);
                return (
                  <div key={idx}
                    className={`min-h-[90px] border-b border-l border-gray-50 p-1.5 cursor-pointer group transition-colors
                      ${!inMonth ? 'bg-gray-50/30' : 'hover:bg-rose-50/20'}
                      ${today ? 'bg-rose-50/30' : ''}`}
                    onClick={() => day && openNew(day)}>
                    {day && (
                      <>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium mb-1 transition-colors
                          ${today ? 'bg-rose-400 text-white' : 'text-gray-600 group-hover:bg-rose-100'}`}>
                          {format(day, 'd')}
                        </div>
                        <div className="space-y-0.5">
                          {dayEvents.slice(0, 3).map(ev => {
                            const cfg = EVENT_TYPE_CFG[ev.event_type] || EVENT_TYPE_CFG.other;
                            return (
                              <div key={ev.id}
                                className={`text-xs px-1.5 py-0.5 rounded truncate flex items-center gap-1 ${cfg.light} border cursor-pointer`}
                                onClick={e => { e.stopPropagation(); setEditing(ev); setDialogOpen(true); }}>
                                <SyncIcon synced={ev.google_calendar_synced} error={ev.sync_error} />
                                <span className="truncate">{ev.title}</span>
                              </div>
                            );
                          })}
                          {dayEvents.length > 3 && (
                            <div className="text-xs text-gray-400 px-1">+{dayEvents.length - 3} עוד</div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* List view */
          <div className="space-y-3">
            {upcomingEvents.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CalendarDays className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-gray-400 text-sm">אין אירועים עדיין</p>
                <Button size="sm" onClick={() => openNew(null)} className="mt-4 bg-rose-500 hover:bg-rose-600 text-white">
                  <Plus className="w-4 h-4 ml-1" /> צור אירוע ראשון
                </Button>
              </div>
            ) : upcomingEvents.map(ev => {
              const cfg = EVENT_TYPE_CFG[ev.event_type] || EVENT_TYPE_CFG.other;
              return (
                <div key={ev.id} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow flex items-start gap-4">
                  <div className={`w-1 self-stretch rounded-full flex-shrink-0 ${cfg.color}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-medium text-gray-800">{ev.title}</span>
                      <Badge className={`${cfg.light} border text-xs`}>{cfg.label}</Badge>
                      {ev.google_calendar_synced && (
                        <span className="flex items-center gap-1 text-xs text-blue-500">
                          <svg className="w-3 h-3" viewBox="0 0 24 24"><path fill="currentColor" d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM7 11h5v5H7z"/></svg>
                          מסונכרן
                        </span>
                      )}
                      {ev.sync_error && <span className="text-xs text-red-500">שגיאת סנכרון</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                      <span>{ev.date && format(parseISO(ev.date), 'dd/MM/yyyy')}{ev.start_time && ` • ${ev.start_time}`}{ev.end_time && `–${ev.end_time}`}</span>
                      {ev.location && <span>📍 {ev.location}</span>}
                      {ev.linked_vendor_name && (
                        <span className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">ספק: {ev.linked_vendor_name}</span>
                      )}
                      {ev.linked_task_title && (
                        <span className="bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded">משימה: {ev.linked_task_title}</span>
                      )}
                    </div>
                    {ev.notes && <p className="text-xs text-gray-400 mt-1 line-clamp-1">{ev.notes}</p>}
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button size="icon" variant="ghost" onClick={() => { setEditing(ev); setDialogOpen(true); }}
                      className="h-7 w-7 text-gray-400 hover:bg-gray-50"><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(ev)}
                      className="h-7 w-7 text-red-400 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <AddEditEventDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditing(null); }}
        event={editing ? editing : (selectedDate ? { date: selectedDate } : null)}
        vendors={vendors}
        tasks={tasks}
        onSaved={handleSaved}
      />
    </div>
  );
}