import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FolderOpen, CheckCircle2 } from 'lucide-react';

const SCENARIO_LABELS = { minimum: 'מינימום', maximum: 'מקסימום', confirmed: 'מאושרים' };

export default function LoadPlanDialog({ open, onClose, plans, activePlanId, onLoad }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle>פתח תוכנית הושבה</DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-2 max-h-80 overflow-y-auto">
          {plans.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">אין תוכניות שמורות</p>
          ) : plans.map(plan => (
            <button key={plan.id} onClick={() => onLoad(plan)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 text-right transition-all
                ${activePlanId === plan.id ? 'border-rose-400 bg-rose-50' : 'border-gray-200 hover:border-rose-200 bg-white'}`}>
              <FolderOpen className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-800 truncate">{plan.name}</div>
                <div className="text-xs text-gray-400">{SCENARIO_LABELS[plan.scenario] || plan.scenario}</div>
              </div>
              {activePlanId === plan.id && <CheckCircle2 className="w-4 h-4 text-rose-500 flex-shrink-0" />}
            </button>
          ))}
        </div>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>סגור</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}