import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const SLICES = [
  { key: 'confirmed', label: 'מאושרים', color: '#10b981' },
  { key: 'pending', label: 'ממתינים', color: '#f59e0b' },
  { key: 'declined', label: 'לא מגיעים', color: '#94a3b8' },
  { key: 'not_sent', label: 'טרם נשלח', color: '#e2e8f0' },
];

export default function RSVPPieChart({ guests }) {
  const counts = SLICES.map(s => ({
    ...s,
    value: guests.filter(g => g.status === s.key).length,
  }));

  const sent = guests.filter(g => g.status !== 'not_sent').length;
  const responded = guests.filter(g => g.status === 'confirmed' || g.status === 'declined').length;
  const responseRate = sent > 0 ? Math.round((responded / sent) * 100) : 0;

  const data = counts.filter(c => c.value > 0);

  return (
    <div className="bg-white rounded-2xl border border-rose-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">סטטוס RSVP</h3>
        <span className="text-xs bg-rose-50 text-rose-600 font-semibold px-3 py-1 rounded-full">
          {responseRate}% הגיבו
        </span>
      </div>

      {guests.length === 0 ? (
        <div className="text-center py-8 text-gray-400 text-sm">אין אורחים עדיין</div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={data} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v, n) => [v, n]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-y-2 mt-2">
            {counts.map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                <span className="text-xs text-gray-500 flex-1">{label}</span>
                <span className="text-xs font-bold text-gray-700">{value}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}