import { TrendingDown, TrendingUp } from 'lucide-react';

export default function AttendanceForecast({ guests }) {
  const totals = guests.reduce(
    (acc, g) => ({
      min: acc.min + (g.min_invited_count || 0),
      max: acc.max + (g.max_invited_count || 0),
    }),
    { min: 0, max: 0 }
  );

  const hasData = guests.some(g => g.min_invited_count || g.max_invited_count);

  return (
    <div className="mb-6">
      <h2 className="text-base font-semibold text-gray-700 mb-3">תחזית הגעה</h2>
      {!hasData ? (
        <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 text-sm text-purple-600">
          הוסף מינימום / מקסימום מוזמנים לקבוצות כדי לראות אומדן כולל.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'מינימום מוזמנים', value: totals.min, Icon: TrendingDown, bg: 'bg-white', border: 'border-slate-200', color: 'text-slate-600', iconColor: 'text-slate-400' },
            { label: 'מקסימום מוזמנים', value: totals.max, Icon: TrendingUp, bg: 'bg-white', border: 'border-emerald-200', color: 'text-emerald-600', iconColor: 'text-emerald-500' },
          ].map(({ label, value, Icon, bg, border, color, iconColor }) => (
            <div key={label} className={`${bg} rounded-xl border ${border} p-4 text-center`}>
              <Icon className={`w-5 h-5 ${iconColor} mx-auto mb-1`} />
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-gray-500 mt-1">{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}