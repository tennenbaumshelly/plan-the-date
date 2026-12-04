import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { reportError } from '@/lib/reportError';

const categories = [
  { value: 'venue', label: 'אולם' }, { value: 'catering', label: 'קייטרינג' },
  { value: 'photography', label: 'צילום' }, { value: 'music', label: 'מוזיקה' },
  { value: 'decor', label: 'עיצוב' }, { value: 'clothing', label: 'לבוש' },
  { value: 'flowers', label: 'פרחים' }, { value: 'transport', label: 'הסעות' },
  { value: 'other', label: 'אחר' },
];

const defaultForm = { name: '', category: 'other', amount: '', deposit_paid: '', payment_status: 'unpaid', notes: '' };

export default function AddEditBudgetDialog({ open, onClose, item, onSaved }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setForm(item ? {
      name: item.name || '',
      category: item.category || 'other',
      amount: item.amount ?? '',
      deposit_paid: item.deposit_paid ?? '',
      payment_status: item.payment_status || 'unpaid',
      notes: item.notes || '',
    } : defaultForm);
  }, [item, open]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
    const data = {
      ...form,
      amount: form.amount !== '' ? Number(form.amount) : 0,
      deposit_paid: form.deposit_paid !== '' ? Number(form.deposit_paid) : 0,
    };
    if (item) {
      await base44.entities.BudgetItem.update(item.id, data);
    } else {
      await base44.entities.BudgetItem.create(data);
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
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>{item ? 'עריכת הוצאה' : 'הוספת הוצאה'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 pt-2">
          <div>
            <Label>שם *</Label>
            <Input className="mt-1" value={form.name} onChange={e => set('name', e.target.value)}
              required placeholder="למשל: DJ, צלם, אולם..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>קטגוריה</Label>
              <Select value={form.category} onValueChange={v => set('category', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>סטטוס תשלום</Label>
              <Select value={form.payment_status} onValueChange={v => set('payment_status', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unpaid">לא שולם</SelectItem>
                  <SelectItem value="deposit_paid">מקדמה שולמה</SelectItem>
                  <SelectItem value="paid">שולם במלואו</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>סכום כולל (₪)</Label>
              <Input className="mt-1" type="number" min="0" value={form.amount}
                onChange={e => set('amount', e.target.value)} placeholder="0" />
            </div>
            <div>
              <Label>מקדמה ששולמה (₪)</Label>
              <Input className="mt-1" type="number" min="0" value={form.deposit_paid}
                onChange={e => set('deposit_paid', e.target.value)} placeholder="0" />
            </div>
          </div>
          <div>
            <Label>הערות</Label>
            <Textarea className="mt-1 h-16" value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>
          <DialogFooter className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>ביטול</Button>
            <Button type="submit" disabled={loading} className="bg-emerald-500 hover:bg-emerald-600 text-white">
              {loading ? 'שומר...' : item ? 'עדכן' : 'הוסף'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}