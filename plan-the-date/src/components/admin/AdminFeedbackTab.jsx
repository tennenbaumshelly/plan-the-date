import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Filter, ExternalLink } from 'lucide-react';

const STATUS_OPTIONS = ['new', 'in_progress', 'resolved'];
const TYPE_COLORS = {
  bug:        'bg-red-900/40 text-red-400',
  suggestion: 'bg-indigo-900/40 text-indigo-400',
  question:   'bg-amber-900/40 text-amber-400',
};
const STATUS_COLORS = {
  new:         'bg-rose-900/40 text-rose-400',
  in_progress: 'bg-amber-900/40 text-amber-400',
  resolved:    'bg-emerald-900/40 text-emerald-400',
};

export default function AdminFeedbackTab() {
  const [filter, setFilter] = useState('all');
  const qc = useQueryClient();

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['admin-feedback'],
    queryFn: () => base44.entities.FeedbackReport.list('-created_date', 200),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.FeedbackReport.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-feedback'] }),
  });

  const filtered = filter === 'all' ? reports : reports.filter(r => r.status === filter);

  const counts = {
    new:         reports.filter(r => r.status === 'new').length,
    in_progress: reports.filter(r => r.status === 'in_progress').length,
    resolved:    reports.filter(r => r.status === 'resolved').length,
  };

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 border border-rose-800/40 rounded-xl p-4">
          <div className="text-2xl font-bold text-rose-400">{counts.new}</div>
          <div className="text-xs text-slate-400 mt-1">New Reports</div>
        </div>
        <div className="bg-slate-800 border border-amber-800/40 rounded-xl p-4">
          <div className="text-2xl font-bold text-amber-400">{counts.in_progress}</div>
          <div className="text-xs text-slate-400 mt-1">In Progress</div>
        </div>
        <div className="bg-slate-800 border border-emerald-800/40 rounded-xl p-4">
          <div className="text-2xl font-bold text-emerald-400">{counts.resolved}</div>
          <div className="text-xs text-slate-400 mt-1">Resolved</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-slate-500" />
        {['all', ...STATUS_OPTIONS].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-lg text-xs transition-colors ${
              filter === f ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {f === 'all' ? 'All' : f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Cards */}
      {isLoading ? (
        <div className="text-center py-8 text-slate-500">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-8 text-slate-500">No reports found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => (
            <div key={r.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLORS[r.report_type] || 'bg-slate-700 text-slate-400'}`}>
                    {r.report_type}
                  </span>
                  <span className="text-sm font-medium text-slate-200">{r.user_name || r.user_email}</span>
                  <span className="text-xs text-slate-500">{r.user_email}</span>
                  {r.page && <span className="text-xs text-slate-600 bg-slate-700 px-1.5 py-0.5 rounded">on: {r.page}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={r.status}
                    onChange={e => updateStatus.mutate({ id: r.id, status: e.target.value })}
                    className={`text-xs rounded-lg px-2 py-1 border-0 focus:outline-none cursor-pointer ${STATUS_COLORS[r.status] || 'bg-slate-700 text-slate-400'}`}
                  >
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                  <span className="text-xs text-slate-600">
                    {r.created_date ? format(new Date(r.created_date), 'MMM d, HH:mm') : ''}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">{r.message}</p>
              {r.screenshot_url && (
                <a
                  href={r.screenshot_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300"
                >
                  <ExternalLink className="w-3 h-3" /> View Screenshot
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}