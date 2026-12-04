import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const SHAPES = [
  { value: 'rectangle', label: 'מלבן', emoji: '▬' },
  { value: 'square',    label: 'ריבוע', emoji: '■' },
  { value: 'circle',    label: 'עגול',  emoji: '●' },
];

export default function TableConfigDialog({ open, onClose, table, onSave }) {
  const [name, setName] = useState('');
  const [seats, setSeats] = useState(8);
  const [shape, setShape] = useState('rectangle');

  useEffect(() => {
    if (table) {
      setName(table.name || '');
      setSeats(table.seat_count || 8);
      setShape(table.shape || 'rectangle');
    } else {
      setName('');
      setSeats(8);
      setShape('rectangle');
    }
  }, [table, open]);

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({ name: name.trim(), seat_count: Math.max(2, Math.min(30, parseInt(seats) || 8)), shape });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle>{table ? 'עריכת שולחן' : 'שולחן חדש'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">שם / מספר שולחן</label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="לדוגמה: שולחן 1" autoFocus />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">צורת שולחן</label>
            <div className="grid grid-cols-3 gap-2">
              {SHAPES.map(s => (
                <button key={s.value} onClick={() => setShape(s.value)}
                  className={`py-3 rounded-xl border-2 text-center transition-all ${
                    shape === s.value ? 'border-rose-400 bg-rose-50' : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}>
                  <div className="text-lg mb-0.5">{s.emoji}</div>
                  <div className="text-xs text-gray-600 font-medium">{s.label}</div>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">מספר מושבים</label>
            <Input type="number" min={2} max={30} value={seats} onChange={e => setSeats(e.target.value)} />
            {shape === 'rectangle' && (
              <p className="text-xs text-gray-400 mt-1">
                2 מושבי ראש + {Math.max(0, (parseInt(seats) || 8) - 2)} מושבים על הצדדים
              </p>
            )}
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>ביטול</Button>
          <Button onClick={handleSave} disabled={!name.trim()} className="bg-rose-500 hover:bg-rose-600 text-white">
            {table ? 'עדכן' : 'צור שולחן'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}