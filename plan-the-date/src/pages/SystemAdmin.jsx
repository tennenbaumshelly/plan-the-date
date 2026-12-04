import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import AdminUsersTab from '@/components/admin/AdminUsersTab';
import AdminAnalyticsTab from '@/components/admin/AdminAnalyticsTab';
import AdminHealthTab from '@/components/admin/AdminHealthTab';
import AdminFeedbackTab from '@/components/admin/AdminFeedbackTab';
import { Shield, Users, BarChart2, Activity, MessageSquare, LogOut } from 'lucide-react';

const TABS = [
  { id: 'users',    label: 'Users',          icon: Users },
  { id: 'analytics',label: 'Usage Analytics', icon: BarChart2 },
  { id: 'health',   label: 'System Health',   icon: Activity },
  { id: 'feedback', label: 'Feedback',         icon: MessageSquare },
];

export default function SystemAdmin() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users');
  const navigate = useNavigate();

  useEffect(() => {
    base44.auth.me().then(u => {
      if (!u || u.role !== 'system_admin') {
        navigate('/Dashboard');
      } else {
        setUser(u);
      }
      setLoading(false);
    }).catch(() => navigate('/Dashboard'));
  }, [navigate]);

  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-slate-950">
      <div className="w-8 h-8 border-4 border-slate-600 border-t-indigo-500 rounded-full animate-spin" />
    </div>
  );

  if (!user) return null;

  const activeTabData = TABS.find(t => t.id === activeTab);
  const ActiveIcon = activeTabData?.icon || Shield;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex" dir="ltr">
      {/* Sidebar */}
      <aside className="w-56 bg-slate-900 border-r border-slate-800 flex flex-col fixed h-full z-10">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-600 w-9 h-9 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-bold text-slate-100 text-sm leading-tight">System Admin</div>
              <div className="text-xs text-slate-500">PlanTheDate</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all text-left ${
                activeTab === id
                  ? 'bg-indigo-600/20 text-indigo-400 font-semibold'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <div className="text-xs text-slate-500 mb-3 truncate">{user.email}</div>
          <button
            onClick={() => navigate('/Dashboard')}
            className="w-full flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Back to App
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-56 flex-1 p-6 overflow-auto">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6 flex items-center gap-3">
            <ActiveIcon className="w-6 h-6 text-indigo-400" />
            <h1 className="text-xl font-bold text-slate-100">
              {activeTabData?.label}
            </h1>
            <span className="ml-auto text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded-full">
              system_admin only
            </span>
          </div>

          {activeTab === 'users'     && <AdminUsersTab />}
          {activeTab === 'analytics' && <AdminAnalyticsTab />}
          {activeTab === 'health'    && <AdminHealthTab />}
          {activeTab === 'feedback'  && <AdminFeedbackTab />}
        </div>
      </main>
    </div>
  );
}