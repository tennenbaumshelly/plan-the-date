import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Plus, RefreshCw, Settings, Pencil, Trash2, DollarSign, TrendingUp, CreditCard, PiggyBank, AlertCircle, Gift, Users } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import AddEditBudgetDialog from '@/components/budget/AddEditBudgetDialog';
import BudgetSettingsDialog from '@/components/budget/BudgetSettingsDialog';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';

const categoryLabel = {
  venue: 'אולם', catering: 'קייטרינג', photography: 'צילום', music: 'מוזיקה',
  decor: 'עיצוב', clothing: 'לבוש', flowers: 'פרחים', transport: 'הסעות', other: 'אחר'
};
const paymentStatusLabel = { unpaid: 'לא שולם', deposit_paid: 'מקדמה', paid: 'שולם' };
const paymentStatusColor = {
  unpaid: 'bg-red-100 text-red-600',
  deposit_paid: 'bg-amber-100 text-amber-600',
  paid: 'bg-emerald-100 text-emerald-700'
};

const PIE_COLORS = ['#f472b6','#fb923c','#a78bfa','#60a5fa','#34d399','#fbbf24','#f87171','#94a3b8'];

function SummaryCard({ icon: Icon, iconBg, label, value, sub, valueColor = 'text-gray-800' }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-emerald-100 shadow-sm">
      <div className={`w-9 h-9 ${iconBg} rounded-xl flex items-center justify-center mb-3`}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div className="text-xs text-gray-500 mb-0.5">{label}</div>
      <div className={`text-xl font-bold ${valueColor}`}>{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function Budget() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [scenario, setScenario] = useState('confirmed'); // 'confirmed' | '90pct' | '80pct' | 'custom'
  const [customCount, setCustomCount] = useState('');
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { user } = useAuth();

  const { data: manualItems = [], isLoading } = useQuery({
    queryKey: ['budgetItems', user?.email],
    queryFn: () => base44.entities.BudgetItem.filter({ created_by: user.email }, { sort: '-created_date', limit: 200 }).then(r => r.items),
    enabled: !!user,
  });
  const { data: settings = [] } = useQuery({
    queryKey: ['weddingSettings', user?.email],
    queryFn: () => base44.entities.WeddingSettings.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const { data: guests = [] } = useQuery({
    queryKey: ['guests', user?.email],
    queryFn: () => base44.entities.Guests.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors', user?.email],
    queryFn: () => base44.entities.Vendor.filter({ created_by: user.email }),
    enabled: !!user,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['budgetItems'] });
    queryClient.invalidateQueries({ queryKey: ['weddingSettings'] });
    queryClient.invalidateQueries({ queryKey: ['vendors'] });
  };

  const setting = settings[0] || {};
  const budgetTarget = setting.budget_target || 0;

  // ── Vendor-derived budget numbers (only include_in_budget=true vendors) ───
  const budgetVendors = vendors.filter(v => v.include_in_budget && v.price);
  const signedVendors = budgetVendors.filter(v => v.contract_signed);
  const committedBudget = budgetVendors.reduce((s, v) => s + (v.price || 0), 0);

  const actualPaid = budgetVendors.reduce((s, v) => {
    if (v.final_payment_paid) return s + (v.price || 0);
    if (v.deposit_required && v.deposit_paid) return s + (v.deposit_amount || 0);
    return s;
  }, 0);

  const stillToPay = budgetVendors.reduce((s, v) => {
    if (v.final_payment_paid) return s;
    const paid = (v.deposit_required && v.deposit_paid) ? (v.deposit_amount || 0) : 0;
    return s + ((v.price || 0) - paid);
  }, 0);

  // ── Manual items ───────────────────────────────────────────────────────────
  const manualTotal = manualItems.reduce((s, i) => s + (i.amount || 0), 0);
  const manualPaid = manualItems.filter(i => i.payment_status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
  const totalCommitted = committedBudget + manualTotal;
  const totalPaid = actualPaid + manualPaid;
  const unallocated = budgetTarget > 0 ? budgetTarget - totalCommitted : null;

  // ── Scenario planning ──────────────────────────────────────────────────────
  const totalInvited = guests.reduce((s, g) => s + (g.invited_count || 1), 0);
  const confirmedAttendees = guests.reduce((s, g) => s + (g.confirmed_count || 0), 0);

  const scenarioCount = (() => {
    if (scenario === 'confirmed') return confirmedAttendees;
    if (scenario === '90pct') return Math.round(totalInvited * 0.9);
    if (scenario === '80pct') return Math.round(totalInvited * 0.8);
    if (scenario === 'custom') return parseInt(customCount) || 0;
    return confirmedAttendees;
  })();

  const expectedGiftIncome = scenarioCount * (setting.average_gift_amount || 0);

  const budgetPct = budgetTarget > 0 ? Math.min(Math.round((totalCommitted / budgetTarget) * 100), 100) : 0;

  // ── Pie chart ──────────────────────────────────────────────────────────────
  const vendorPieData = Object.entries(
    budgetVendors.reduce((acc, v) => {
      const label = v.category || 'other';
      acc[label] = (acc[label] || 0) + v.price;
      return acc;
    }, {})
  ).map(([key, value]) => ({
    name: { venue:'אולם', catering:'קייטרינג', photography:'צילום', dj:'DJ', video:'וידאו',
            hair:'תסרוקת', makeup:'איפור', dress:'לבוש', decor:'עיצוב', flowers:'פרחים',
            transport:'הסעות', other:'אחר' }[key] || key,
    value
  }));

  const manualPieData = Object.entries(
    manualItems.reduce((acc, i) => {
      const label = categoryLabel[i.category] || i.category || 'אחר';
      acc[label] = (acc[label] || 0) + (i.amount || 0);
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const pieData = [...vendorPieData, ...manualPieData].filter(d => d.value > 0);

  const handleDelete = async (item) => {
    if (!confirm(`למחוק את "${item.name}"?`)) return;
    await base44.entities.BudgetItem.delete(item.id);
    refresh();
    toast({ title: 'הפריט נמחק' });
  };

  const getVendorPaymentStatus = (v) => {
    if (v.final_payment_paid) return { label: 'שולם במלואו', color: 'bg-emerald-100 text-emerald-700' };
    if (v.deposit_required && v.deposit_paid) return { label: 'מקדמה שולמה', color: 'bg-amber-100 text-amber-700' };
    if (v.deposit_required && !v.deposit_paid) return { label: 'מקדמה נדרשת', color: 'bg-red-100 text-red-600' };
    if (!v.deposit_required) return { label: 'לא נדרש מקדמה', color: 'bg-gray-100 text-gray-500' };
    return { label: 'לא הוזמן', color: 'bg-gray-100 text-gray-500' };
  };

  return (
    <div className="min-h-screen bg-stone-50/60">
      <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-gray-800">תקציב</h1>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={refresh} className="border-emerald-200 text-emerald-600 hover:bg-emerald-50">
              <RefreshCw className="w-4 h-4 ml-1" /> רענון
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)} className="border-gray-200 text-gray-600">
              <Settings className="w-4 h-4 ml-1" /> הגדרות תקציב
            </Button>
            <Button size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}
              className="bg-emerald-500 hover:bg-emerald-600 text-white">
              <Plus className="w-4 h-4 ml-1" /> הוצאה ידנית
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* HERO Summary */}
        <div className="bg-gradient-to-r from-rose-50 via-pink-50 to-rose-50 rounded-2xl p-6 shadow-sm border border-rose-100">
          <h2 className="text-base font-semibold text-gray-700 mb-4">סיכום תקציב</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'יעד תקציב', value: budgetTarget > 0 ? `₪${budgetTarget.toLocaleString()}` : 'לא הוגדר', accent: false },
              { label: 'מחויב (חוזים)', value: `₪${totalCommitted.toLocaleString()}`, accent: false },
              { label: 'שולם בפועל', value: `₪${totalPaid.toLocaleString()}`, accent: true },
              { label: 'נותר לתשלום', value: `₪${stillToPay.toLocaleString()}`, accent: false },
              ...(unallocated !== null ? [{ label: unallocated >= 0 ? 'יתרה פנויה' : 'חריגה', value: `₪${Math.abs(unallocated).toLocaleString()}`, accent: false }] : []),
            ].map(({ label, value, accent }) => (
              <div key={label} className={`${accent ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-gray-100'} rounded-xl p-4 text-center border shadow-sm`}>
                <div className={`text-xl font-bold ${accent ? 'text-emerald-700' : 'text-gray-800'}`}>{value}</div>
                <div className="text-xs text-gray-400 mt-1">{label}</div>
              </div>
            ))}
          </div>
          {budgetTarget > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>ניצול תקציב</span>
                <span>{budgetPct}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-rose-300 rounded-full transition-all" style={{ width: `${budgetPct}%` }} />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pie */}
          {pieData.length > 0 && (
            <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">פילוח הוצאות</h2>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" paddingAngle={2}>
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [`₪${v.toLocaleString()}`]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map(({ name, value }, i) => (
                  <div key={name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-xs text-gray-600 flex-1">{name}</span>
                    <span className="text-xs font-semibold text-gray-700">₪{value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Right column: vendor payments + manual items */}
          <div className={`space-y-5 ${pieData.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}`}>

            {/* Vendor payments (auto) */}
            <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-700">ספקים בתקציב</h2>
                <Badge className="bg-blue-50 text-blue-600 border-0 text-xs">מסונכרן מספקים</Badge>
              </div>
              {budgetVendors.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">אין ספקים המסומנים לתקציב עדיין</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-blue-50/60">
                      <tr>
                        {['ספק', 'מחיר כולל', 'שולם', 'יתרה', 'סטטוס'].map(h => (
                          <th key={h} className="px-3 py-2 text-right text-xs font-semibold text-blue-700">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {budgetVendors.map((v, i) => {
                        const paid = v.final_payment_paid ? v.price : ((v.deposit_required && v.deposit_paid) ? (v.deposit_amount || 0) : 0);
                        const remaining = v.final_payment_paid ? 0 : (v.price - paid);
                        return (
                          <tr key={v.id} className={`border-t border-blue-50 ${i % 2 === 0 ? 'bg-white' : 'bg-blue-50/20'}`}>
                            <td className="px-3 py-2 font-medium">{v.name}</td>
                            <td className="px-3 py-2">₪{(v.price || 0).toLocaleString()}</td>
                            <td className="px-3 py-2 text-emerald-600 font-semibold">₪{paid.toLocaleString()}</td>
                            <td className="px-3 py-2 text-amber-600 font-semibold">₪{remaining.toLocaleString()}</td>
                            <td className="px-3 py-2">
                              {(() => { const s = getVendorPaymentStatus(v); return (
                                <Badge className={`${s.color} border-0 text-xs`}>{s.label}</Badge>
                              ); })()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Manual budget items */}
            <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-700">הוצאות ידניות</h2>
                <Button size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}
                  className="h-7 text-xs bg-emerald-500 hover:bg-emerald-600 text-white">
                  <Plus className="w-3 h-3 ml-1" /> הוסף
                </Button>
              </div>
              {isLoading ? (
                <div className="flex justify-center py-6"><div className="w-6 h-6 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin" /></div>
              ) : manualItems.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-2">
                    <DollarSign className="w-5 h-5 text-emerald-400" />
                  </div>
                  <p className="text-sm text-gray-400">אין הוצאות ידניות</p>
                  <p className="text-xs text-gray-400 mt-0.5">הוסף טיפים, מתנות, הוצאות בלתי צפויות וכד׳</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-emerald-50/60">
                      <tr>
                        {['קטגוריה', 'שם', 'סכום', 'מקדמה', 'סטטוס', ''].map(h => (
                          <th key={h} className="px-3 py-2 text-right text-xs font-semibold text-emerald-700">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {manualItems.map((item, i) => (
                        <tr key={item.id} className={`border-t border-emerald-50 ${i % 2 === 0 ? 'bg-white' : 'bg-emerald-50/20'}`}>
                          <td className="px-3 py-2 text-xs text-gray-500">{categoryLabel[item.category] || item.category}</td>
                          <td className="px-3 py-2 font-medium">{item.name}</td>
                          <td className="px-3 py-2 font-semibold">₪{(item.amount || 0).toLocaleString()}</td>
                          <td className="px-3 py-2 text-amber-600">₪{(item.deposit_paid || 0).toLocaleString()}</td>
                          <td className="px-3 py-2">
                            <Badge className={`${paymentStatusColor[item.payment_status] || 'bg-gray-100 text-gray-500'} border-0 text-xs`}>
                              {paymentStatusLabel[item.payment_status] || '—'}
                            </Badge>
                          </td>
                          <td className="px-2 py-2">
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" onClick={() => { setEditing(item); setDialogOpen(true); }}
                                className="h-7 w-7 text-gray-400 hover:bg-gray-50"><Pencil className="w-3 h-3" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => handleDelete(item)}
                                className="h-7 w-7 text-red-400 hover:bg-red-50"><Trash2 className="w-3 h-3" /></Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <AddEditBudgetDialog open={dialogOpen} onClose={() => setDialogOpen(false)} item={editing}
        onSaved={() => { setDialogOpen(false); refresh(); }} />
      <BudgetSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={setting}
        onSaved={() => { setSettingsOpen(false); refresh(); }} />
    </div>
  );
}