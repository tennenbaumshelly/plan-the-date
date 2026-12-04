import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Plus, Settings, Pencil, Trash2, ChevronLeft, Wallet } from 'lucide-react';
import AddEditBudgetDialog from '@/components/budget/AddEditBudgetDialog';
import BudgetSettingsDialog from '@/components/budget/BudgetSettingsDialog';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';
import { reportError } from '@/lib/reportError';
import { cn } from '@/lib/utils';

const ils = (n) => `₪${Math.round(n || 0).toLocaleString('he-IL')}`;

const CATEGORY_LABEL = {
  venue: 'אולם', catering: 'קייטרינג', photography: 'צילום', video: 'וידאו', dj: 'DJ', music: 'מוזיקה',
  hair: 'תסרוקת', makeup: 'איפור', dress: 'שמלה וחליפה', clothing: 'לבוש', decor: 'עיצוב',
  flowers: 'פרחים', transport: 'הסעות', other: 'אחר',
};

function vendorPaid(v) {
  if (v.final_payment_paid) return v.price || 0;
  if (v.deposit_required && v.deposit_paid) return v.deposit_amount || 0;
  return 0;
}

function Stat({ label, value, tone }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={cn('text-xl sm:text-2xl font-bold mt-0.5 truncate', tone || 'text-gray-900')}>{value}</div>
    </div>
  );
}

export default function Budget() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const q = (key, entity, opts) => ({
    queryKey: [key, user?.email],
    queryFn: () => opts
      ? base44.entities[entity].filter({ created_by: user.email }, opts).then(r => r.items)
      : base44.entities[entity].filter({ created_by: user.email }),
    enabled: !!user,
  });
  const { data: manualItems = [], isLoading } = useQuery(q('budgetItems', 'BudgetItem', { sort: '-created_date', limit: 300 }));
  const { data: settings = [] } = useQuery(q('weddingSettings', 'WeddingSettings'));
  const { data: guests = [] } = useQuery(q('guests', 'Guests'));
  const { data: vendors = [] } = useQuery(q('vendors', 'Vendor'));

  const refresh = () => {
    ['budgetItems', 'weddingSettings', 'vendors'].forEach(k => queryClient.invalidateQueries({ queryKey: [k] }));
  };

  const setting = settings[0] || {};
  const target = setting.budget_target || 0;
  const avgGift = setting.average_gift_amount || 0;

  // One list of expense rows: vendors marked "in budget" + manual expenses
  const rows = [
    ...vendors.filter(v => v.include_in_budget && v.price).map(v => ({
      id: `v-${v.id}`, kind: 'vendor', item: v,
      title: CATEGORY_LABEL[v.category] || 'ספק',
      sub: `${v.name}${v.status === 'contract_signed' || v.contract_signed ? '' : ' · עוד לא נסגר'}`,
      amount: v.price || 0, paid: vendorPaid(v),
    })),
    ...manualItems.map(i => ({
      id: `m-${i.id}`, kind: 'manual', item: i,
      title: i.name || CATEGORY_LABEL[i.category] || 'הוצאה',
      sub: CATEGORY_LABEL[i.category] || 'הוצאה ידנית',
      amount: i.amount || 0,
      paid: i.payment_status === 'paid' ? (i.amount || 0) : (i.deposit_paid || 0),
    })),
  ].sort((a, b) => b.amount - a.amount);

  const planned = rows.reduce((t, r) => t + r.amount, 0);
  const paid = rows.reduce((t, r) => t + r.paid, 0);
  const confirmedPeople = guests.reduce((t, g) => t + (g.status === 'confirmed' ? (g.confirmed_count || 0) : 0), 0);
  const giftForecast = confirmedPeople * avgGift;
  const left = target - planned;

  const signed = vendors.filter(v => v.status === 'contract_signed' || v.contract_signed);
  const inProgress = vendors.filter(v => !(v.status === 'contract_signed' || v.contract_signed) && v.status !== 'not_available');

  const handleDelete = async (item) => {
    if (!confirm(`למחוק את "${item.name}"?`)) return;
    try {
      await base44.entities.BudgetItem.delete(item.id);
      refresh();
      toast({ title: 'ההוצאה נמחקה' });
    } catch (e) { reportError(e, 'המחיקה נכשלה'); }
  };

  const openAdd = () => { setEditing(null); setDialogOpen(true); };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">תקציב</h1>
          <p className="text-gray-500 mt-1 text-sm">הוצאות של ספקים מתעדכנות לבד מכרטיס הספק. כאן מוסיפים גם הוצאות נוספות.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setSettingsOpen(true)} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-rose-200 bg-white text-sm text-gray-700 hover:bg-rose-50">
            <Settings className="w-4 h-4" /> יעד ומתנות
          </button>
          <button onClick={openAdd} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium shadow-sm">
            <Plus className="w-4 h-4" /> הוספת הוצאה
          </button>
        </div>
      </header>

      {/* Summary */}
      <section className="bg-white rounded-2xl border border-rose-100 shadow-sm p-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <Stat label="יעד" value={target ? ils(target) : <button onClick={() => setSettingsOpen(true)} className="text-base text-rose-600 font-medium">להגדרה</button>} />
          <Stat label="מתוכנן" value={ils(planned)} />
          <Stat label="שולם" value={ils(paid)} tone="text-rose-700" />
          <Stat label={left >= 0 ? 'נשאר מהיעד' : 'חריגה מהיעד'} value={target ? ils(Math.abs(left)) : '—'} tone={!target ? 'text-gray-400' : left >= 0 ? 'text-emerald-600' : 'text-rose-600'} />
          <Stat label={avgGift ? `צפי מתנות (${confirmedPeople} × ${ils(avgGift)})` : 'צפי מתנות'} value={avgGift ? ils(giftForecast) : '—'} tone={avgGift ? 'text-violet-700' : 'text-gray-400'} />
        </div>
        {(target > 0 || planned > 0) && (
          <div className="mt-5">
            <div className="h-3 rounded-full bg-rose-100 overflow-hidden flex">
              <div className="h-full bg-rose-600" style={{ width: `${Math.min(100, (paid / Math.max(target, planned)) * 100)}%` }} />
              <div className="h-full bg-rose-300" style={{ width: `${Math.min(100, ((planned - paid) / Math.max(target, planned)) * 100)}%` }} />
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-600" />שולם</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-300" />נשאר לשלם</span>
              {target > 0 && <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-100 border border-rose-200" />פנוי ביעד</span>}
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Expenses */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-rose-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-4">הוצאות</h2>
          {isLoading ? (
            <div className="flex justify-center py-10"><div className="w-7 h-7 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin" /></div>
          ) : rows.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center mx-auto mb-3"><Wallet className="w-5 h-5 text-rose-500" /></div>
              <p className="text-sm text-gray-600">עוד אין הוצאות.</p>
              <p className="text-xs text-gray-500 mt-1">הוסיפו ספק ב<Link to="/Vendors" className="text-rose-600 underline">ספקים</Link> וסמנו "בתקציב", או הוסיפו הוצאה ידנית.</p>
              <button onClick={openAdd} className="mt-4 inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-rose-600 text-white text-sm"><Plus className="w-4 h-4" /> הוספת הוצאה</button>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-500 border-b border-rose-100">
                    <th className="text-right font-medium px-2 pb-2">הוצאה</th>
                    <th className="text-right font-medium px-2 pb-2">סכום</th>
                    <th className="text-right font-medium px-2 pb-2">שולם</th>
                    <th className="text-right font-medium px-2 pb-2 w-32">התקדמות</th>
                    <th className="w-16" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-50">
                  {rows.map(r => {
                    const pct = r.amount ? Math.min(100, (r.paid / r.amount) * 100) : 0;
                    return (
                      <tr key={r.id} className="group">
                        <td className="px-2 py-3">
                          <div className="font-medium text-gray-900">{r.title}</div>
                          <div className="text-xs text-gray-500">{r.sub}</div>
                        </td>
                        <td className="px-2 py-3 font-semibold text-gray-900 whitespace-nowrap">{ils(r.amount)}</td>
                        <td className="px-2 py-3 text-gray-700 whitespace-nowrap">{ils(r.paid)}</td>
                        <td className="px-2 py-3">
                          {pct >= 100
                            ? <span className="text-xs font-medium text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5">שולם</span>
                            : <div className="h-2 rounded-full bg-rose-100 overflow-hidden"><div className="h-full bg-rose-500 rounded-full" style={{ width: `${pct}%` }} /></div>}
                        </td>
                        <td className="px-2 py-3">
                          {r.kind === 'manual' ? (
                            <div className="flex gap-1 justify-end opacity-60 group-hover:opacity-100">
                              <button aria-label="עריכה" onClick={() => { setEditing(r.item); setDialogOpen(true); }} className="p-1.5 rounded-lg text-gray-500 hover:bg-rose-50"><Pencil className="w-3.5 h-3.5" /></button>
                              <button aria-label="מחיקה" onClick={() => handleDelete(r.item)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          ) : (
                            <Link to="/Vendors" className="text-xs text-rose-600 opacity-70 group-hover:opacity-100 whitespace-nowrap">לספק ←</Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Vendors summary */}
        <aside className="bg-white rounded-2xl border border-rose-100 shadow-sm p-5 h-fit">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">ספקים</h2>
            <Link to="/Vendors" className="text-sm text-rose-600 flex items-center">לכל הספקים<ChevronLeft className="w-4 h-4" /></Link>
          </div>
          {vendors.length === 0 ? (
            <p className="text-sm text-gray-500">עוד אין ספקים. <Link to="/Vendors" className="text-rose-600 font-medium">להוספת ספק</Link></p>
          ) : (
            <div className="space-y-4">
              {[{ title: 'נסגרו', list: signed, tag: 'חוזה חתום', tagCls: 'bg-emerald-50 text-emerald-700' },
                { title: 'בתהליך', list: inProgress, tag: 'בתהליך', tagCls: 'bg-amber-50 text-amber-700' }].map(group => group.list.length > 0 && (
                <div key={group.title}>
                  <div className="text-xs font-semibold text-gray-500 mb-2">{group.title} · {group.list.length}</div>
                  <ul className="space-y-2">
                    {group.list.slice(0, 5).map(v => (
                      <li key={v.id} className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-semibold text-sm flex items-center justify-center flex-shrink-0">{(v.name || '?').charAt(0)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-gray-900 truncate">{v.name}</div>
                          <div className="text-xs text-gray-500 truncate">{CATEGORY_LABEL[v.category] || 'ספק'}{v.price ? ` · ${ils(v.price)}` : ''}</div>
                        </div>
                        <span className={cn('text-[11px] rounded-full px-2 py-0.5 whitespace-nowrap', group.tagCls)}>{group.tag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <AddEditBudgetDialog open={dialogOpen} onClose={() => setDialogOpen(false)} item={editing}
        onSaved={() => { setDialogOpen(false); refresh(); }} />
      <BudgetSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={setting}
        onSaved={() => { setSettingsOpen(false); refresh(); }} />
    </div>
  );
}
