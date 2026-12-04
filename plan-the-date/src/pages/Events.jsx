import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Calendar, MapPin, Users, Crown, Shield, Eye } from 'lucide-react';
import EventDialog from '@/components/events/EventDialog';
import EventMembersDialog from '@/components/events/EventMembersDialog';

const ROLE_BADGE = {
  owner: { label: 'בעלים', icon: Crown, cls: 'bg-amber-50 text-amber-700' },
  admin: { label: 'מנהל', icon: Shield, cls: 'bg-rose-50 text-rose-700' },
  viewer: { label: 'צופה', icon: Eye, cls: 'bg-gray-100 text-gray-600' },
};

export default function Events() {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [membersEvent, setMembersEvent] = useState(null);

  const { data: events, isLoading } = useQuery({
    queryKey: ['my-events'],
    queryFn: async () => {
      const res = await base44.functions.invoke('getMyEvents');
      return res.data?.events || [];
    },
  });

  const openCreate = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (ev) => { setEditing(ev); setDialogOpen(true); };
  const handleDelete = async (ev) => {
    if (!confirm(`למחוק את האירוע "${ev.event_name}"?`)) return;
    await base44.entities.Events.delete(ev.id);
    qc.invalidateQueries(['my-events']);
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">אירועים</h1>
          <p className="text-sm text-gray-500">האירועים שלך והגדרות ההזמנה לכל אירוע. ניתן לשתף אירוע עם חברי צוות.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> הוסף אירוע
        </Button>
      </header>

      {isLoading && <p className="text-gray-400">טוען...</p>}
      {!isLoading && (!events || events.length === 0) && (
        <p className="text-gray-500">אין אירועים עדיין. לחצו על "הוסף אירוע" כדי להתחיל.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {events?.map((ev) => {
          const role = ev.membership?.role || 'viewer';
          const badge = ROLE_BADGE[role] || ROLE_BADGE.viewer;
          const RoleIcon = badge.icon;
          return (
            <div key={ev.id} className="bg-white rounded-2xl border border-rose-100/60 shadow-sm overflow-hidden">
              {ev.invitation_image_url && (
                <img src={ev.invitation_image_url} alt={ev.event_name} className="w-full h-40 object-cover" />
              )}
              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-lg text-gray-800">{ev.event_name}</h3>
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${badge.cls}`}>
                    <RoleIcon className="w-3 h-3" /> {badge.label}
                  </span>
                </div>
                {ev.event_date && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4" /> {ev.event_date}
                  </div>
                )}
                {ev.event_location && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="w-4 h-4" /> {ev.event_location}
                  </div>
                )}
                {ev.host_names && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Users className="w-4 h-4" /> {ev.host_names}
                  </div>
                )}
                <div className="text-xs text-gray-400 space-y-1 pt-2 border-t border-rose-50">
                  <div>Template SID: {ev.twilio_template_sid || '—'}</div>
                  <div>Sender: {ev.whatsapp_sender || '—'}</div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button size="sm" variant="outline" onClick={() => setMembersEvent(ev)}>
                    <Users className="w-3.5 h-3.5" /> חברי צוות
                  </Button>
                  {role !== 'viewer' && (
                    <Button size="sm" variant="outline" onClick={() => openEdit(ev)}>
                      <Pencil className="w-3.5 h-3.5" /> עריכה
                    </Button>
                  )}
                  {role === 'owner' && (
                    <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => handleDelete(ev)}>
                      <Trash2 className="w-3.5 h-3.5" /> מחיקה
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <EventDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={() => qc.invalidateQueries(['my-events'])}
        event={editing}
      />
      <EventMembersDialog
        open={!!membersEvent}
        onClose={() => setMembersEvent(null)}
        event={membersEvent}
      />
    </div>
  );
}