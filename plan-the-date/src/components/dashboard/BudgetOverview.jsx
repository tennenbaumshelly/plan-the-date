import { Link } from 'react-router-dom';

export default function BudgetOverview({ budgetItems, setting, confirmedAttendees }) {
  const totalExpenses = budgetItems.reduce((s, i) => s + (i.amount || 0), 0);
  const totalPaid = budgetItems
    .filter(i => i.payment_status === 'paid')
    .reduce((s, i) => s + (i.amount || 0), 0)
    + budgetItems
      .filter(i => i.payment_status === 'deposit_paid')
      .reduce((s, i) => s + (i.deposit_paid || 0), 0);

  const budgetTarget = setting?.budget_target || 0;
  const avgGift = setting?.average_gift_amount || 0;
  const expectedGifts = confirmedAttendees * avgGift;
  const remaining = budgetTarget - totalExpenses + expectedGifts;
  const pct = budgetTarget > 0 ? Math.min(Math.round((totalExpenses / budgetTarget) * 100), 100) : 0;

  return (
    <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-700">תקציב</h3>
        <Link to="/Budget" className="text-xs text-emerald-500 hover:underline">פירוט</Link>
      </div>

      {budgetTarget > 0 ? (
        <>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>הוצאות: ₪{totalExpenses.toLocaleString()}</span>
            <span>יעד: ₪{budgetTarget.toLocaleString()}</span>
          </div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden mb-4">
            <div
              className={`h-full rounded-full transition-all ${pct > 90 ? 'bg-red-400' : pct > 70 ? 'bg-amber-400' : 'bg-emerald-400'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </>
      ) : (
        <Link to="/Setup" className="block text-xs text-center text-emerald-500 underline mb-4">הגדר יעד תקציב</Link>
      )}

      <div className="space-y-2">
        {[
          { label: 'שולם', value: `₪${totalPaid.toLocaleString()}`, color: 'text-emerald-600' },
          { label: 'נותר לתשלום', value: `₪${(totalExpenses - totalPaid).toLocaleString()}`, color: 'text-red-500' },
          ...(avgGift > 0 ? [{ label: 'הכנסה צפויה ממתנות', value: `₪${expectedGifts.toLocaleString()}`, color: 'text-blue-500' }] : []),
          ...(budgetTarget > 0 ? [{ label: 'יתרה צפויה', value: `₪${remaining.toLocaleString()}`, color: remaining >= 0 ? 'text-emerald-600' : 'text-red-500' }] : []),
        ].map(({ label, value, color }) => (
          <div key={label} className="flex justify-between">
            <span className="text-xs text-gray-500">{label}</span>
            <span className={`text-xs font-semibold ${color}`}>{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}