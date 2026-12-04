import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { startOfDay, startOfWeek, startOfMonth, subDays } from 'date-fns';

const FEATURE_EVENTS = [
  { key: 'feature_guests',          label: 'Guest Management' },
  { key: 'feature_vendors',         label: 'Vendor Management' },
  { key: 'feature_budget',          label: 'Budget Management' },
  { key: 'feature_tasks',           label: 'Tasks' },
  { key: 'feature_messaging',       label: 'WhatsApp / Messaging' },
  { key: 'feature_sheets',          label: 'Google Sheets Sync' },
  { key: 'feature_invitation_sent', label: 'Sent Invitations' },
];

const COLORS = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#f43f5e'];

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <div className="text-2xl font-bold text-slate-100">{value}</div>
      <div className="text-xs text-slate-400 mt-1">{label}</div>
      {sub && <div className="text-xs text-slate-600 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function AdminAnalyticsTab() {
  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['admin-activities'],
    queryFn: () => base44.entities.UserActivity.list('-created_date', 2000),
  });

  const now = new Date();
  const todayStart = startOfDay(now).getTime();
  const weekStart = startOfWeek(now).getTime();
  const monthStart = startOfMonth(now).getTime();

  const logins = activities.filter(a => a.event_type === 'login');

  const activeToday = new Set(logins.filter(a => new Date(a.created_date).getTime() >= todayStart).map(a => a.user_email)).size;
  const activeWeek  = new Set(logins.filter(a => new Date(a.created_date).getTime() >= weekStart).map(a => a.user_email)).size;
  const activeMonth = new Set(logins.filter(a => new Date(a.created_date).getTime() >= monthStart).map(a => a.user_email)).size;
  const newThisWeek = users.filter(u => new Date(u.created_date).getTime() >= weekStart).length;
  const onboardingDone = new Set(activities.filter(a => a.event_type === 'onboarding_completed').map(a => a.user_email)).size;
  const onboardingStarted = new Set(logins.map(a => a.user_email)).size;

  // Sessions per user
  const sessionsByUser = logins.reduce((acc, a) => { acc[a.user_email] = (acc[a.user_email] || 0) + 1; return acc; }, {});
  const avgSessions = Object.keys(sessionsByUser).length
    ? (Object.values(sessionsByUser).reduce((s, v) => s + v, 0) / Object.keys(sessionsByUser).length).toFixed(1)
    : 0;

  // Feature usage: unique users per feature
  const featureData = FEATURE_EVENTS.map(({ key, label }) => ({
    name: label,
    users: new Set(activities.filter(a => a.event_type === key).map(a => a.user_email)).size,
  }));

  // Daily active users last 7 days
  const dailyActive = Array.from({ length: 7 }, (_, i) => {
    const day = subDays(now, 6 - i);
    const dayStart = startOfDay(day).getTime();
    const dayEnd = dayStart + 86400000;
    return {
      name: day.toLocaleDateString('en', { weekday: 'short' }),
      users: new Set(logins.filter(a => {
        const t = new Date(a.created_date).getTime();
        return t >= dayStart && t < dayEnd;
      }).map(a => a.user_email)).size,
    };
  });

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={users.length} />
        <StatCard label="New This Week" value={newThisWeek} />
        <StatCard label="Active Today" value={activeToday} />
        <StatCard label="Active This Week" value={activeWeek} />
        <StatCard label="Active This Month" value={activeMonth} />
        <StatCard label="Avg Sessions / User" value={avgSessions} />
        <StatCard label="Onboarding Completed" value={onboardingDone} />
        <StatCard label="Started but not completed" value={Math.max(0, onboardingStarted - onboardingDone)} />
      </div>

      {/* Daily Active Users */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Daily Active Users — Last 7 Days</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={dailyActive} barSize={28}>
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0' }} />
            <Bar dataKey="users" radius={[4, 4, 0, 0]}>
              {dailyActive.map((_, i) => <Cell key={i} fill="#6366f1" />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Feature usage */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Feature Usage — Unique Users</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={featureData} layout="vertical" barSize={16}>
            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <YAxis dataKey="name" type="category" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} width={150} />
            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0' }} />
            <Bar dataKey="users" radius={[0, 4, 4, 0]}>
              {featureData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}