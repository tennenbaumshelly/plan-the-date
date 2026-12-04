import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { UserPlus, Upload, Send, TrendingUp } from 'lucide-react';
import GuestsTable from '@/components/dashboard/GuestsTable';
import AttendanceForecast from '@/components/dashboard/AttendanceForecast';
import ImportGuestsDialog from '@/components/guests/ImportGuestsDialog';
import BulkAddGuestsDialog from '@/components/guests/BulkAddGuestsDialog';
import { useAuth } from '@/lib/AuthContext';
import { cn } from '@/lib/utils';

const FILTERS = [
  { key: 'all',       label: 'הכל',               dot: null,             match: () => true },
  { key: 'confirmed', label: 'אישרו',             dot: 'bg-emerald-500', match: g => g.status === 'confirmed' },
  { key: 'pending',   label: 'ממתינים לתשובה',    dot: 'bg-amber-400',   match: g => g.status === 'pending' },
  { key: 'declined',  label: 'לא מגיעים',         dot: 'bg-rose-500',    match: g => g.status === 'declined' },
  { key: 'not_sent',  label: 'טרם הוזמנו',        dot: 'bg-violet-400',  match: g => !g.status || g.status === 'not_sent' },
];

export default function GuestManagement() {
  const [importOpen, setImportOpen] = useState(false);
  const [bulkAddOpen, setBulkAddOpen] = useState(false);
  const [showForecast, setShowForecast] = useState(false);
  const [filter, setFilter] = useState('all');
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: guests = [], isLoading } = useQuery({
    queryKey: ['guests', user?.email],
    queryFn: () => base44.entities.Guests.filter({ created_by: user.email }, { sort: '-created_date', limit: 1000 }).then(r => r.items),
    enabled: !!user,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['guests'] });

  const invitedOf = (g) => g.max_invited_count || g.min_invited_count || g.invited_count || 1;
  const totalPeople = guests.reduce((t, g) => t + invitedOf(g), 0);
  const confirmedPeople = guests.reduce((t, g) => t + (g.status === 'confirmed' ? (g.confirmed_count || 0) : 0), 0);
  const notSent = guests.filter(FILTERS[4].match).length;
  const active = FILTERS.find(f => f.key === filter);
  const visible = guests.filter(active.match);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">רשימת אורחים</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {guests.length} הזמנות · עד {totalPeople} אנשים · <span className="text-emerald-600 font-medium">{confirmedPeople} אישרו הגעה</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setImportOpen(true)} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-rose-200 bg-white text-sm text-gray-700 hover:bg-rose-50">
            <Upload className="w-4 h-4" /> ייבוא מאקסל / גוגל שיטס
          </button>
          <button onClick={() => setBulkAddOpen(true)} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium shadow-sm">
            <UserPlus className="w-4 h-4" /> הוספת אורחים
          </button>
        </div>
      </header>

      {/* Status filter chips */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(f => {
          const count = guests.filter(f.match).length;
          const on = filter === f.key;
          return (
            <button key={f.key} onClick={() => setFilter(f.key)} aria-pressed={on}
              className={cn('inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm border transition-colors',
                on ? 'bg-rose-600 border-rose-600 text-white font-medium' : 'bg-white border-rose-200 text-gray-700 hover:bg-rose-50')}>
              {f.dot && <span className={cn('w-2 h-2 rounded-full', on ? 'bg-white' : f.dot)} />}
              {f.label} · {count}
            </button>
          );
        })}
        <button onClick={() => setShowForecast(v => !v)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-gray-500 hover:text-rose-600">
          <TrendingUp className="w-4 h-4" /> {showForecast ? 'הסתרת תחזית' : 'תחזית הגעה'}
        </button>
      </div>

      {notSent > 0 && guests.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-violet-50 border border-violet-100 px-5 py-3">
          <p className="text-sm text-violet-900">{notSent} הזמנות עוד לא נשלחו.</p>
          <Link to="/Messaging" className="inline-flex items-center gap-2 text-sm font-medium text-violet-700 hover:text-violet-900">
            <Send className="w-4 h-4" /> לשליחת ההזמנות בוואטסאפ ←
          </Link>
        </div>
      )}

      {showForecast && <AttendanceForecast guests={guests} />}

      <section className="bg-white rounded-2xl shadow-sm border border-rose-100 p-4 sm:p-5">
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin" />
          </div>
        ) : (
          <GuestsTable guests={visible} onRefresh={refresh} onImport={() => setImportOpen(true)} onAddGuest={() => setBulkAddOpen(true)} />
        )}
      </section>

      <ImportGuestsDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={refresh} />
      <BulkAddGuestsDialog open={bulkAddOpen} onClose={() => setBulkAddOpen(false)} onSaved={refresh} />
    </div>
  );
}
