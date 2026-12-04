import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { reportError } from '@/lib/reportError';

export default function BudgetSettingsDialog({ open, onClose, settings, onSaved }) {
  const [form, setForm] = useState({ average_gift_amount: '', budget_target: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setForm({
      average_gift_amount: settings?.average_gift_amount ?? '',
      budget_target: settings?.budget_target ?? '',
    });
  }, [settings, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
    const data = {
      average_gift_amount: form.average_gift_amount !== '' ? Number(form.average_gift_amount) : null,
      budget_target: form.budget_target !== '' ? Number(form.budget_target) : null,
    };
    if (settings?.id) {
      await base44.entities.WeddingSettings.update(settings.id, data);
    } else {
      await base44.entities.WeddingSettings.create(data);
    }
    setLoading(false);
    onSaved();
    } catch (err) {
      reportError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle>הגדרות תקציב</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div>
            <Label>ממוצע מתנה לאורח (₪)</Label>
            <p className="text-xs text-gray-500 mb-1">משמש לחישוב הכנסה צפויה ממתנות</p>
            <Input type="number" min="0" value={form.average_gift_amount}
              onChange={e => setForm(f => ({ ...f, average_gift_amount: e.target.value }))}
              placeholder="150" />
          </div>
          <div>
            <Label>יעד תקציב כולל (₪)</Label>
            <Input type="number" min="0" value={form.budget_target}
              onChange={e => setForm(f => ({ ...f, budget_target: e.target.value }))}
              placeholder="100000" />
          </div>
          <DialogFooter className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>ביטול</Button>
            <Button type="submit" disabled={loading} className="bg-emerald-500 hover:bg-emerald-600 text-white">
              {loading ? 'שומר...' : 'שמור'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}