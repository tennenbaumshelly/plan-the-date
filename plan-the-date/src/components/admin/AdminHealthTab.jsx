import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { AlertTriangle, CheckCircle, Filter } from 'lucide-react';

const STATUS_COLORS = {
  success: 'text-emerald-400 bg-emerald-900/30',
  failed:  'text-red-400 bg-red-900/30',
  error:   'text-red-400 bg-red-900/30',
};

export default function AdminHealthTab() {
  const [filter, setFilter] = useState('all');

  const { data: debugLogs = [], isLoading } = useQuery({
    queryKey: ['admin-rsvp-debug'],
    queryFn: () => base44.entities.RsvpDebugLog.list('-created_date', 200),
  });

  const failed  = debugLogs.filter(l => l.status === 'failed');
  const success = debugLogs.filter(l => l.status === 'success');

  // Error type breakdown
  const errorTypes = failed.reduce((acc, l) => {
    const key = l.step || 'unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const filtered = filter === 'all' ? debugLogs : debugLogs.filter(l => l.status === filter);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <div className="text-2xl font-bold text-slate-100">{debugLogs.length}</div>
          <div className="text-xs text-slate-400 mt-1">Total WhatsApp Attempts</div>
        </div>
        <div className="bg-slate-800 border border-emerald-800/40 rounded-xl p-4">
          <div className="text-2xl font-bold text-emerald-400">{success.length}</div>
          <div className="text-xs text-slate-400 mt-1">Successful Sends</div>
        </div>
        <div className="bg-slate-800 border border-red-800/40 rounded-xl p-4">
          <div className="text-2xl font-bold text-red-400">{failed.length}</div>
          <div className="text-xs text-slate-400 mt-1">Failed Sends</div>
        </div>
      </div>

      {/* Error type breakdown */}
      {Object.keys(errorTypes).length > 0 && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" /> Common Error Types
          </h3>
          <div className="space-y-2">
            {Object.entries(errorTypes).sort((a, b) => b[1] - a[1]).map(([step, count]) => (
              <div key={step} className="flex items-center justify-between">
                <span className="text-sm text-slate-400 font-mono">{step}</span>
                <span className="text-sm font-bold text-red-400">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-slate-500" />
        {['all','success','failed'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-lg text-xs transition-colors ${
              filter === f ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Logs table */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 text-xs uppercase tracking-wider">
                <th className="text-left px-4 py-3">Time</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Scope</th>
                <th className="text-left px-4 py-3">Mode</th>
                <th className="text-left px-4 py-3">Step</th>
                <th className="text-left px-4 py-3">Error</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">No logs found</td></tr>
              ) : filtered.slice(0, 100).map(l => (
                <tr key={l.id} className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {l.created_date ? format(new Date(l.created_date), 'MMM d, HH:mm') : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[l.status] || 'text-slate-400 bg-slate-700'}`}>
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">{l.send_scope || '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-400">{l.selected_mode || '—'}</td>
                  <td className="px-4 py-3 text-xs font-mono text-slate-500">{l.step || '—'}</td>
                  <td className="px-4 py-3 text-xs text-red-400 max-w-xs truncate" title={l.error_details}>
                    {l.error_details || l.message || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}