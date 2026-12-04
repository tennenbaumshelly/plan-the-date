import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Send, MessageSquare, History, FileEdit, Activity } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import MonitorPanel from '@/components/messaging/MonitorPanel';
import SendMessageWizard from '@/components/messaging/SendMessageWizard';
import CampaignHistoryTable from '@/components/messaging/CampaignHistoryTable';
import MessageTemplatesManager from '@/components/messaging/MessageTemplatesManager';

export default function Messaging() {
  const [wizardOpen, setWizardOpen] = useState(false);
  const [monitorOpen, setMonitorOpen] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const handleSent = () => {
    queryClient.invalidateQueries({ queryKey: ['message-campaigns'] });
  };

  return (
    <div className="min-h-screen bg-stone-50/60">
      <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-rose-50 w-9 h-9 rounded-xl flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-rose-500" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-800">הודעות</h1>
              <p className="text-xs text-gray-400">שליחת הודעות WhatsApp לאורחים</p>
            </div>
          </div>
          <div className="flex gap-2">
            {user?.role === 'admin' && (
              <Button variant="outline" onClick={() => setMonitorOpen(true)} className="border-gray-200 text-gray-500 hover:bg-gray-50">
                <Activity className="w-4 h-4 ml-1" />
                Monitor
              </Button>
            )}
            <Button onClick={() => setWizardOpen(true)} className="bg-rose-500 hover:bg-rose-600">
              <Send className="w-4 h-4 ml-1" />
              שלח הודעה
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-rose-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <FileEdit className="w-4 h-4 text-gray-400" />
            <h2 className="text-base font-semibold text-gray-700">עריכת תבניות הודעה</h2>
          </div>
          <MessageTemplatesManager />
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-rose-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <History className="w-4 h-4 text-gray-400" />
            <h2 className="text-base font-semibold text-gray-700">היסטוריית הודעות</h2>
          </div>
          <CampaignHistoryTable />
        </div>
      </main>

      <SendMessageWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onSent={handleSent}
      />
      {user?.role === 'admin' && (
        <MonitorPanel open={monitorOpen} onClose={() => setMonitorOpen(false)} />
      )}
    </div>
  );
}