import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Search, CheckCircle, XCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function AdminUsersTab() {
  const [search, setSearch] = useState('');

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['admin-activities'],
    queryFn: () => base44.entities.UserActivity.list('-created_date', 500),
  });

  // Aggregate per-user activity
  const activityMap = activities.reduce((acc, a) => {
    if (!acc[a.user_email]) acc[a.user_email] = { login_count: 0, last_login: null, onboarding: false };
    if (a.event_type === 'login') {
      acc[a.user_email].login_count++;
      if (!acc[a.user_email].last_login || a.created_date > acc[a.user_email].last_login) {
        acc[a.user_email].last_login = a.created_date;
      }
    }
    if (a.event_type === 'onboarding_completed') acc[a.user_email].onboarding = true;
    return acc;
  }, {});

  const filtered = users.filter(u =>
    !search ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  const statusBadge = (u) => {
    if (u.is_blocked) return <span className="px-2 py-0.5 rounded-full text-xs bg-red-900/40 text-red-400">Blocked</span>;
    const act = activityMap[u.email];
    if (!act?.last_login) return <span className="px-2 py-0.5 rounded-full text-xs bg-slate-700 text-slate-400">Inactive</span>;
    return <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-900/40 text-emerald-400">Active</span>;
  };

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Users', value: users.length, icon: '👥' },
          { label: 'Onboarding Done', value: Object.values(activityMap).filter(a => a.onboarding).length, icon: '✅' },
          { label: 'Never Logged In', value: users.filter(u => !activityMap[u.email]?.login_count).length, icon: '💤' },
        ].map(s => (
          <div key={s.label} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="text-2xl font-bold text-slate-100">{s.value}</div>
            <div className="text-xs text-slate-400 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
      </div>

      {/* Table */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 text-xs uppercase tracking-wider">
                <th className="text-left px-4 py-3">User</th>
                <th className="text-left px-4 py-3">Email</th>
                <th className="text-left px-4 py-3">Joined</th>
                <th className="text-left px-4 py-3">Last Login</th>
                <th className="text-left px-4 py-3">Logins</th>
                <th className="text-left px-4 py-3">Onboarding</th>
                <th className="text-left px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8 text-slate-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-slate-500">No users found</td></tr>
              ) : filtered.map(u => {
                const act = activityMap[u.email] || {};
                return (
                  <tr key={u.id} className="border-b border-slate-800/60 hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-200">{u.full_name || '—'}</td>
                    <td className="px-4 py-3 text-slate-400">{u.email}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {u.created_date ? format(new Date(u.created_date), 'MMM d, yyyy') : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {act.last_login ? format(new Date(act.last_login), 'MMM d, HH:mm') : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-400">{act.login_count || 0}</td>
                    <td className="px-4 py-3">
                      {act.onboarding
                        ? <CheckCircle className="w-4 h-4 text-emerald-500" />
                        : <XCircle className="w-4 h-4 text-slate-600" />}
                    </td>
                    <td className="px-4 py-3">{statusBadge(u)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}