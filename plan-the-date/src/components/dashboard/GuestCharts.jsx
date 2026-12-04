function HBar({ label, value, max, color }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="mb-2.5">
      <div className="flex justify-between mb-1">
        <span className="text-xs text-gray-600">{label}</span>
        <span className="text-xs font-semibold text-gray-700">{value}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export default function GuestCharts({ guests }) {
  const sum = (field, val) => guests.filter(g => g[field] === val).reduce((s, g) => s + (g.invited_count || 1), 0);
  const totalInvited = guests.reduce((s, g) => s + (g.invited_count || 1), 0);

  const sideData = [
    { label: 'צד הכלה', value: sum('side', 'bride'), color: '#f472b6' },
    { label: 'צד החתן', value: sum('side', 'groom'), color: '#60a5fa' },
    { label: 'שני הצדדים', value: sum('side', 'both'), color: '#a78bfa' },
  ];

  const catData = [
    { label: 'משפחה', value: sum('category', 'family'), color: '#f87171' },
    { label: 'חברים', value: sum('category', 'friends'), color: '#fb923c' },
    { label: 'עבודה', value: sum('category', 'work'), color: '#34d399' },
    { label: 'צבא', value: sum('category', 'army'), color: '#60a5fa' },
    { label: 'אחר', value: sum('category', 'other'), color: '#94a3b8' },
  ].filter(d => d.value > 0);

  if (guests.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-rose-100 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">פילוח אורחים</h3>
        <p className="text-center text-gray-400 text-sm py-6">אין נתונים עדיין</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-rose-100 p-5 shadow-sm space-y-5">
      <h3 className="text-sm font-semibold text-gray-700">פילוח אורחים</h3>
      <div>
        <p className="text-xs text-gray-400 font-medium mb-2 uppercase tracking-wide">לפי צד</p>
        {sideData.map(d => <HBar key={d.label} {...d} max={totalInvited} />)}
      </div>
      {catData.length > 0 && (
        <div>
          <p className="text-xs text-gray-400 font-medium mb-2 uppercase tracking-wide">לפי קטגוריה</p>
          {catData.map(d => <HBar key={d.label} {...d} max={totalInvited} />)}
        </div>
      )}
    </div>
  );
}