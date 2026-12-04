import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { UserPlus, RefreshCw, Send, TrendingUp, Sheet, Download } from 'lucide-react';
import StatsCards from '@/components/dashboard/StatsCards';
import GuestsTable from '@/components/dashboard/GuestsTable';
import AttendanceForecast from '@/components/dashboard/AttendanceForecast';
import ImportGuestsDialog from '@/components/guests/ImportGuestsDialog';
import BulkAddGuestsDialog from '@/components/guests/BulkAddGuestsDialog';
import SendMessageWizard from '@/components/messaging/SendMessageWizard';
import { useAuth } from '@/lib/AuthContext';

export default function GuestManagement() {
  const [importOpen, setImportOpen] = useState(false);
  const [bulkAddOpen, setBulkAddOpen] = useState(false);
  const [messagingOpen, setMessagingOpen] = useState(false);
  const [showForecast, setShowForecast] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: guests = [], isLoading } = useQuery({
    queryKey: ['guests', user?.email],
    queryFn: () => base44.entities.Guests.filter({ created_by: user.email }, { sort: '-created_date', limit: 500 }).then(r => r.items),
    enabled: !!user,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['guests'] });

  return (
    <div className="min-h-screen bg-stone-50/60">
      <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-gray-800">ניהול אורחים</h1>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={refresh} className="border-gray-200 text-gray-500 hover:bg-gray-50">
              <RefreshCw className="w-4 h-4 ml-1" /> רענון
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowForecast(!showForecast)}
              className="border-gray-200 text-gray-500 hover:bg-gray-50">
              <TrendingUp className="w-4 h-4 ml-1" /> תחזית
            </Button>
            <Button variant="outline" size="sm" onClick={() => setMessagingOpen(true)}
              className="border-gray-200 text-gray-500 hover:bg-gray-50">
              <Send className="w-4 h-4 ml-1" /> שלח הודעה
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* HERO Summary */}
            <div className="bg-gradient-to-r from-rose-50 via-pink-50 to-rose-50 rounded-2xl px-6 py-5 mb-6 shadow-sm border border-rose-100">
              <p className="text-xs font-medium text-rose-400 mb-3 uppercase tracking-wide">סיכום אורחים</p>
              <StatsCards guests={guests} />
            </div>
            {showForecast && <AttendanceForecast guests={guests} />}
            <div className="bg-white rounded-2xl shadow-sm border border-rose-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-gray-700">רשימת אורחים</h2>
                <Button size="sm" onClick={() => setBulkAddOpen(true)} className="bg-rose-500 hover:bg-rose-600 text-white">
                  <UserPlus className="w-4 h-4 ml-1" /> הוספת אורחים
                </Button>
              </div>
              <GuestsTable guests={guests} onRefresh={refresh} onImport={() => setImportOpen(true)} onAddGuest={() => setBulkAddOpen(true)} />
            </div>
          </>
        )}
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => setMessagingOpen(true)}
        className="fixed bottom-6 left-6 z-50 flex items-center gap-2 bg-rose-500 hover:bg-rose-600 active:scale-95 text-white px-5 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200"
      >
        <Send className="w-4 h-4" />
        <span className="text-sm font-medium">שלח הודעה</span>
      </button>

      <ImportGuestsDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={refresh} />
      <BulkAddGuestsDialog open={bulkAddOpen} onClose={() => setBulkAddOpen(false)} onSaved={refresh} />
      <SendMessageWizard open={messagingOpen} onClose={() => setMessagingOpen(false)} onSent={refresh} />
    </div>
  );
}