import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SavePlanDialog({ open, onClose, plan, onSave }) {
  const [name, setName] = useState('');

  useEffect(() => {
    if (plan) setName(plan.name || '');
    else setName('');
  }, [plan, open]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle>שמור תוכנית הושבה</DialogTitle>
        </DialogHeader>
        <div className="py-2">
          <label className="text-sm font-medium text-gray-700 block mb-1">שם התוכנית</label>
          <Input value={name} onChange={e => setName(e.target.value)}
            placeholder="לדוגמה: תוכנית א׳" autoFocus />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>ביטול</Button>
          <Button onClick={() => onSave({ name })} disabled={!name.trim()}
            className="bg-rose-500 hover:bg-rose-600 text-white">
            שמור
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}