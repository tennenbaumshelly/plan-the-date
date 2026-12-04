import { Link } from 'react-router-dom';

const CATEGORY_COUNT = 12; // total vendor categories

export default function VendorProgress({ vendors }) {
  const booked = new Set(vendors.filter(v => v.status === 'contract_signed').map(v => v.category)).size;
  const evaluating = new Set(
    vendors
      .filter(v => ['contacted', 'checking_availability', 'quote_received', 'negotiating'].includes(v.status))
      .map(v => v.category)
  ).size - booked;
  const notStarted = CATEGORY_COUNT - booked - Math.max(evaluating, 0);

  const segments = [
    { label: 'נחתם חוזה', count: booked, color: 'bg-emerald-400', textColor: 'text-emerald-600' },
    { label: 'בהערכה', count: Math.max(evaluating, 0), color: 'bg-amber-400', textColor: 'text-amber-600' },
    { label: 'לא התחיל', count: Math.max(notStarted, 0), color: 'bg-gray-200', textColor: 'text-gray-400' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-700">ספקים</h3>
        <Link to="/Vendors" className="text-xs text-blue-500 hover:underline">הכל</Link>
      </div>

      <div className="flex rounded-full overflow-hidden h-3 mb-4 gap-0.5">
        {segments.map(s => s.count > 0 && (
          <div key={s.label} className={`${s.color}`}
            style={{ width: `${(s.count / CATEGORY_COUNT) * 100}%` }} />
        ))}
      </div>

      <div className="space-y-2">
        {segments.map(({ label, count, textColor }) => (
          <div key={label} className="flex justify-between">
            <span className="text-xs text-gray-500">{label}</span>
            <span className={`text-xs font-semibold ${textColor}`}>{count} / {CATEGORY_COUNT}</span>
          </div>
        ))}
      </div>
    </div>
  );
}