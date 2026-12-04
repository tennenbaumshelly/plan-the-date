import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { reportError } from '@/lib/reportError';

export default function AddCategoryDialog({ open, onClose, onSaved }) {
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    setLoading(true);
    try {
    await base44.entities.VendorCategory.create({ label: label.trim() });
    setLoading(false);
    setLabel('');
    onSaved();
    } catch (err) {
      reportError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) { setLabel(''); onClose(); } }}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle>יצירת קטגוריית ספקים חדשה</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div>
            <Label>שם הקטגוריה *</Label>
            <Input className="mt-1" value={label} onChange={e => setLabel(e.target.value)}
              placeholder="לדוגמה: שיער וסטיילינג" required autoFocus />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { setLabel(''); onClose(); }}>ביטול</Button>
            <Button type="submit" disabled={loading || !label.trim()} className="bg-blue-500 hover:bg-blue-600 text-white">
              {loading ? 'יוצר...' : 'צור קטגוריה'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}