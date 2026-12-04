import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Users, DollarSign, Store, CheckSquare } from 'lucide-react';
import WeddingHero from '@/components/dashboard/WeddingHero';
import RSVPPieChart from '@/components/dashboard/RSVPPieChart';
import GuestCharts from '@/components/dashboard/GuestCharts';
import BudgetOverview from '@/components/dashboard/BudgetOverview';
import VendorProgress from '@/components/dashboard/VendorProgress';
import UpcomingTasks from '@/components/dashboard/UpcomingTasks';
import AttendanceForecast from '@/components/dashboard/AttendanceForecast';
import QuickActions from '@/components/dashboard/QuickActions';
import { useAuth } from '@/lib/AuthContext';

function SummaryCard({ title, icon: Icon, iconBg, iconColor, value1, label1, value2, label2, to, helpTitle, helpDesc }) {
  return (
    <Link to={to} data-help-title={helpTitle} data-help-description={helpDesc} className="block bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className={`${iconBg} w-10 h-10 rounded-xl flex items-center justify-center mb-3`}>
        <Icon className={`w-5 h-5 ${iconColor}`} strokeWidth={2} />
      </div>
      <div className="text-xs text-gray-500 mb-1">{title}</div>
      <div className="text-2xl font-bold text-gray-800">{value1}</div>
      <div className="text-xs text-gray-400">{label1}</div>
      {value2 !== undefined && (
        <div className="mt-2 pt-2 border-t border-gray-50">
          <div className="text-sm font-semibold text-gray-600">{value2}</div>
          <div className="text-xs text-gray-400">{label2}</div>
        </div>
      )}
    </Link>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: guests = [] } = useQuery({ queryKey: ['guests', user?.email], queryFn: () => base44.entities.Guests.filter({ created_by: user.email }), enabled: !!user });
  const { data: budgetItems = [] } = useQuery({ queryKey: ['budgetItems', user?.email], queryFn: () => base44.entities.BudgetItem.filter({ created_by: user.email }), enabled: !!user });
  const { data: vendors = [] } = useQuery({ queryKey: ['vendors', user?.email], queryFn: () => base44.entities.Vendor.filter({ created_by: user.email }), enabled: !!user });
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks', user?.email], queryFn: () => base44.entities.Task.filter({ created_by: user.email }), enabled: !!user });
  const { data: settings = [] } = useQuery({ queryKey: ['weddingSettings', user?.email], queryFn: () => base44.entities.WeddingSettings.filter({ created_by: user.email }), enabled: !!user });

  const setting = settings[0] || {};
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['weddingSettings'] });

  const confirmedAttendees = guests.reduce((s, g) => s + (g.confirmed_count || 0), 0);
  const totalInvited = guests.reduce((s, g) => s + (g.invited_count || 1), 0);

  // Budget: same logic as Budget page — vendors with include_in_budget + manual items
  const budgetVendors = vendors.filter(v => v.include_in_budget && v.price);
  const committedBudget = budgetVendors.reduce((s, v) => s + (v.price || 0), 0);
  const actualPaid = budgetVendors.reduce((s, v) => {
    if (v.final_payment_paid) return s + (v.price || 0);
    if (v.deposit_required && v.deposit_paid) return s + (v.deposit_amount || 0);
    return s;
  }, 0);
  const manualTotal = budgetItems.reduce((s, i) => s + (i.amount || 0), 0);
  const manualPaid = budgetItems.filter(i => i.payment_status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
  const totalExpenses = committedBudget + manualTotal;
  const totalPaid = actualPaid + manualPaid;
  const signedVendors = vendors.filter(v => v.status === 'contract_signed').length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;

  return (
    <div className="min-h-screen bg-stone-50/60">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <WeddingHero settings={setting} onRefresh={refresh} />
        <QuickActions />

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SummaryCard title="אורחים" icon={Users} iconBg="bg-blue-50" iconColor="text-blue-500" to="/GuestManagement"
            value1={totalInvited} label1="מוזמנים" value2={confirmedAttendees} label2="אישרו הגעה"
            helpTitle="כרטיס אורחים" helpDesc="מציג את מספר המוזמנים ואת מי שאישר הגעה. לחצו לניהול רשימת האורחים המלאה." />
          <SummaryCard title="תקציב" icon={DollarSign} iconBg="bg-emerald-50" iconColor="text-emerald-600" to="/Budget"
            value1={`₪${totalPaid.toLocaleString()}`} label1="שולם" value2={`₪${totalExpenses.toLocaleString()}`} label2="סה״כ מתוכנן"
            helpTitle="כרטיס תקציב" helpDesc="מציג כמה שולם מול התקציב המתוכנן. לחצו לצפייה בפירוט ההוצאות." />
          <SummaryCard title="ספקים" icon={Store} iconBg="bg-violet-50" iconColor="text-violet-600" to="/Vendors"
            value1={signedVendors} label1="חוזים נחתמו" value2={vendors.length} label2="סה״כ ספקים"
            helpTitle="כרטיס ספקים" helpDesc="מציג את מספר הספקים עם חוזים חתומים מול סך כל הספקים." />
          <SummaryCard title="משימות" icon={CheckSquare} iconBg="bg-purple-50" iconColor="text-purple-600" to="/Tasks"
            value1={`${completedTasks}/${tasks.length}`} label1="הושלמו"
            value2={tasks.filter(t => t.status !== 'completed').length} label2="פתוחות"
            helpTitle="כרטיס משימות" helpDesc="מציג את מספר המשימות שהושלמו ואת הפתוחות. לחצו לניהול רשימת המשימות." />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <RSVPPieChart guests={guests} />
          <GuestCharts guests={guests} />
          <div className="space-y-5">
            <BudgetOverview budgetItems={budgetItems} setting={setting} confirmedAttendees={confirmedAttendees} />
            <VendorProgress vendors={vendors} />
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <UpcomingTasks tasks={tasks} />
          <AttendanceForecast guests={guests} />
        </div>
      </main>
    </div>
  );
}