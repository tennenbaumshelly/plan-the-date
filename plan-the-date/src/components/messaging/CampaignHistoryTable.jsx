import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { CheckCircle2, XCircle, Users, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

const SEGMENT_LABELS = {
  all: 'כל האורחים', confirmed: 'אישרו הגעה', declined: 'סירבו', no_response: 'לא הגיבו',
};
const TYPE_LABELS = {
  save_the_date: 'Save The Date', rsvp_invitation: 'הזמנה לאישור',
  reminder: 'תזכורת', wedding_update: 'עדכון', thank_you: 'תודה', custom: 'מותאם',
};
const TYPE_ICONS = {
  save_the_date: '💌', rsvp_invitation: '📩', reminder: '🔔',
  wedding_update: '📢', thank_you: '💕', custom: '✍️',
};

function CampaignRow({ campaign }) {
  const [expanded, setExpanded] = useState(false);
  const { user } = useAuth();

  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: ['deliveries', campaign.id],
    queryFn: () => base44.entities.MessageDeliveries.filter({ campaign_id: campaign.id }, { sort: '-sent_at', limit: 200 }).then(r => r.items),
    enabled: expanded && !!user,
  });

  const { data: guests = [] } = useQuery({
    queryKey: ['guests', user?.email],
    queryFn: () => base44.entities.Guests.filter({ created_by: user.email }, { sort: '-created_date', limit: 1000 }).then(r => r.items),
    enabled: expanded && !!user,
  });

  const guestMap = Object.fromEntries(guests.map(g => [g.id, g]));

  return (
    <>
      <tr
        className="border-b hover:bg-rose-50/40 transition-colors cursor-pointer"
        onClick={() => setExpanded(v => !v)}
      >
        <td className="py-3 px-4 text-gray-400 text-xs">
          {campaign.created_date ? format(new Date(campaign.created_date), 'dd/MM/yy HH:mm') : '—'}
        </td>
        <td className="py-3 px-4">
          <span className="flex items-center gap-1.5">
            <span>{TYPE_ICONS[campaign.message_type] || '📨'}</span>
            <span className="font-medium text-gray-700">{TYPE_LABELS[campaign.message_type] || campaign.message_type}</span>
          </span>
        </td>
        <td className="py-3 px-4 text-gray-500">{SEGMENT_LABELS[campaign.audience_segment] || campaign.audience_segment}</td>
        <td className="py-3 px-4">
          <div className="flex items-center gap-1 text-gray-600">
            <Users className="w-3.5 h-3.5 text-gray-400" />
            <span>{campaign.recipients_count || 0}</span>
          </div>
        </td>
        <td className="py-3 px-4">
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{campaign.sent_count || 0}</span>
          </div>
        </td>
        <td className="py-3 px-4">
          {(campaign.failed_count || 0) > 0 ? (
            <div className="flex items-center gap-1 text-red-500">
              <XCircle className="w-3.5 h-3.5" />
              <span>{campaign.failed_count}</span>
            </div>
          ) : (
            <span className="text-gray-200">—</span>
          )}
        </td>
        <td className="py-3 px-4 text-gray-400">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b bg-rose-50/30">
          <td colSpan={7} className="px-4 py-3">
            {isLoading ? (
              <div className="flex justify-center py-4">
                <div className="w-5 h-5 border-2 border-rose-300 border-t-rose-500 rounded-full animate-spin" />
              </div>
            ) : deliveries.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-2">אין נתוני שליחה מפורטים לקמפיין זה</p>
            ) : (
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-2">נמענים ({deliveries.length}):</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto">
                  {deliveries.map(d => {
                    const guest = guestMap[d.guest_id];
                    const name = guest?.invite_name || guest?.contact_name || d.phone || d.guest_id;
                    return (
                      <div key={d.id} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs ${
                        d.status === 'sent' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                      }`}>
                        {d.status === 'sent'
                          ? <CheckCircle2 className="w-3 h-3 flex-shrink-0" />
                          : <XCircle className="w-3 h-3 flex-shrink-0" />}
                        <span className="truncate">{name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

export default function CampaignHistoryTable() {
  const { user } = useAuth();
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['message-campaigns', user?.email],
    queryFn: () => base44.entities.MessageCampaigns.filter({ created_by: user.email }, { sort: '-created_date', limit: 50 }).then(r => r.items),
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-6 h-6 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-4xl mb-3">📨</div>
        <p className="text-sm text-gray-400">לא נשלחו הודעות עדיין</p>
        <p className="text-xs text-gray-300 mt-1">לחץ על "שלח הודעה" כדי להתחיל</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto" dir="rtl">
      <p className="text-xs text-gray-400 mb-3">לחץ על שורה לפרטי הנמענים</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-xs text-gray-500 font-medium">
            <th className="text-right py-3 px-4">תאריך</th>
            <th className="text-right py-3 px-4">סוג</th>
            <th className="text-right py-3 px-4">קהל יעד</th>
            <th className="text-right py-3 px-4">נמענים</th>
            <th className="text-right py-3 px-4">נשלח</th>
            <th className="text-right py-3 px-4">נכשל</th>
            <th className="py-3 px-4" />
          </tr>
        </thead>
        <tbody>
          {campaigns.map(c => <CampaignRow key={c.id} campaign={c} />)}
        </tbody>
      </table>
    </div>
  );
}