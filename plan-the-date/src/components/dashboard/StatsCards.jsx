export default function StatsCards({ guests }) {
  const notSent   = guests.filter(g => g.status === 'not_sent').length;
  const sent      = guests.filter(g => g.message_sent && g.status === 'pending').length;
  const confirmedInvitations = guests.filter(g => g.status === 'confirmed').length;
  const confirmedGuests      = guests.filter(g => g.status === 'confirmed').reduce((s, g) => s + (g.confirmed_count || 0), 0);
  const declined  = guests.filter(g => g.status === 'declined').length;
  const pending   = guests.filter(g => g.status === 'pending').length;

  const stats = [
    { label: 'טרם נשלח',    value: notSent,             bg: 'bg-gray-100/80',    text: 'text-gray-500',   dot: 'bg-gray-400' },
    { label: 'הוזמנו',      value: sent,                bg: 'bg-pink-100/80',    text: 'text-pink-600',   dot: 'bg-pink-400' },
    { label: 'אישרו הגעה',  value: confirmedInvitations, bg: 'bg-emerald-100/80', text: 'text-emerald-700',dot: 'bg-emerald-400' },
    { label: 'סך מאושרים',  value: confirmedGuests,      bg: 'bg-teal-100/80',    text: 'text-teal-700',   dot: 'bg-teal-500' },
    { label: 'לא מגיעים',   value: declined,            bg: 'bg-red-100/80',     text: 'text-red-600',    dot: 'bg-red-400' },
    { label: 'ממתינים',     value: pending,              bg: 'bg-amber-100/80',   text: 'text-amber-700',  dot: 'bg-amber-400' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {stats.map(({ label, value, bg, text, dot }) => (
        <div key={label} className="text-center">
          <div className={`text-3xl font-bold ${text}`}>{value}</div>
          <div className="flex items-center justify-center gap-1.5 mt-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${dot}`} />
            <span className={`text-xs font-medium ${text}`}>{label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}