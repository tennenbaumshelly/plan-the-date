import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';

const EMPTY_ROW = () => ({
  top_group: '', sub_group_name: '', contact_name: '', invite_name: '',
  phone: '', other_guest_names: '', invite_type: 'couple', gender: '',
  side: 'both', min_invited_count: '', max_invited_count: '', notes: '',
  _id: Math.random().toString(36).slice(2),
  _errors: {},
});

const DEFAULT_ROWS = 6;

function normalizeAndValidatePhone(raw) {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return { normalized: null, error: null };
  if (/^0/.test(cleaned)) {
    return { normalized: null, error: 'חייב להתחיל ב-972 (לא ב-0)' };
  }
  const normalized = cleaned.startsWith('+') ? cleaned : '+' + cleaned;
  if (!/^\+972\d{9}$/.test(normalized)) {
    return { normalized: null, error: 'פורמט לא תקין — +972XXXXXXXXX' };
  }
  return { normalized, error: null };
}

function validate(row) {
  const errors = {};
  if (!row.invite_name?.trim()) errors.invite_name = 'שדה חובה';
  if (!row.phone?.trim()) {
    errors.phone = 'שדה חובה';
  } else {
    const { error } = normalizeAndValidatePhone(row.phone);
    if (error) errors.phone = error;
  }
  if (!row.invite_type) errors.invite_type = 'שדה חובה';
  return errors;
}

const SIDE_OPTS   = [{ v: 'bride', l: 'כלה' }, { v: 'groom', l: 'חתן' }, { v: 'both', l: 'שניהם' }];
const TYPE_OPTS   = [{ v: 'single', l: 'יחיד/ה' }, { v: 'couple', l: 'זוג' }, { v: 'family', l: 'משפחה' }];
const GENDER_OPTS = [{ v: 'male', l: 'זכר' }, { v: 'female', l: 'נקבה' }];

// Columns: [field, header, width, type]
const COL_FIELDS = [
  'top_group','sub_group_name','contact_name','invite_name','phone',
  'other_guest_names','invite_type','gender','side','min_invited_count','max_invited_count','notes'
];

export default function BulkAddGuestsDialog({ open, onClose, onSaved }) {
  const [rows, setRows] = useState(() => Array.from({ length: DEFAULT_ROWS }, EMPTY_ROW));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const { toast } = useToast();
  const { user } = useAuth();
  const tableRef = useRef();

  const reset = () => { setRows(Array.from({ length: DEFAULT_ROWS }, EMPTY_ROW)); setSaved(false); setGlobalError(''); };
  const handleClose = () => { reset(); onClose(); };

  const setCell = (id, key, value) => {
    setRows(prev => prev.map(r => r._id === id ? { ...r, [key]: value, _errors: { ...r._errors, [key]: undefined } } : r));
  };

  const addRows = (n = 5) => setRows(prev => [...prev, ...Array.from({ length: n }, EMPTY_ROW)]);
  const removeRow = (id) => setRows(prev => prev.filter(r => r._id !== id));

  const filledRows = rows.filter(r => r.invite_name?.trim() || r.phone?.trim());

  const handleSave = async () => {
    setGlobalError('');
    let hasErrors = false;
    const validated = rows.map(r => {
      if (!r.invite_name?.trim() && !r.phone?.trim() && !r.contact_name?.trim()) return r;
      const errors = validate(r);
      if (Object.keys(errors).length > 0) hasErrors = true;
      return { ...r, _errors: errors };
    });
    setRows(validated);
    if (hasErrors) { toast({ title: 'יש שדות שגויים', variant: 'destructive' }); return; }
    if (filledRows.length === 0) { toast({ title: 'אין שורות לשמירה', variant: 'destructive' }); return; }

    setSaving(true);

    const rowsToCreate = filledRows.map(r => {
      const { normalized } = normalizeAndValidatePhone(r.phone);
      return {
        top_group: r.top_group.trim() || null,
        sub_group_name: r.sub_group_name.trim() || null,
        contact_name: r.contact_name.trim() || null,
        invite_name: r.invite_name.trim(),
        phone: normalized,
        other_guest_names: r.other_guest_names.trim() || null,
        invite_type: r.invite_type || 'couple',
        gender: r.invite_type === 'single' ? r.gender || null : null,
        side: r.side || 'both',
        min_invited_count: r.min_invited_count !== '' ? Number(r.min_invited_count) : null,
        max_invited_count: r.max_invited_count !== '' ? Number(r.max_invited_count) : null,
        notes: r.notes || null,
        status: 'not_sent',
        confirmed_count: 0,
      };
    });

    const existingGuests = user ? await base44.entities.Guests.filter({ created_by: user.email }) : [];
    const existingPhones = new Set((existingGuests || []).map(g => g.phone).filter(Boolean));

    const seenInBatch = new Set();
    let dupFound = false;
    const newValidated = [...rows];
    filledRows.forEach((r, batchIdx) => {
      const phone = rowsToCreate[batchIdx].phone;
      if (!phone) return;
      const rowIdx = rows.findIndex(row => row._id === r._id);
      if (existingPhones.has(phone) || seenInBatch.has(phone)) {
        newValidated[rowIdx] = { ...newValidated[rowIdx], _errors: { ...newValidated[rowIdx]._errors, phone: 'מספר כבר קיים' } };
        dupFound = true;
      } else {
        seenInBatch.add(phone);
      }
    });

    if (dupFound) {
      setRows(newValidated);
      setGlobalError('נמצאו מספרי טלפון כפולים');
      setSaving(false);
      return;
    }

    await base44.entities.Guests.bulkCreate(rowsToCreate);
    setSaving(false);
    setSaved(true);
    onSaved();
    toast({ title: `${rowsToCreate.length} קבוצות נוספו בהצלחה!` });
  };

  const handlePaste = (e, rowIdx, colIdx) => {
    const text = e.clipboardData.getData('text');
    if (!text.includes('\t') && !text.includes('\n')) return;
    e.preventDefault();
    const pastedRows = text.trim().split('\n').map(r => r.split('\t'));
    setRows(prev => {
      const next = [...prev];
      pastedRows.forEach((pastedRow, ri) => {
        const targetRowIdx = rowIdx + ri;
        while (next.length <= targetRowIdx) next.push(EMPTY_ROW());
        const rowUpdate = { ...next[targetRowIdx] };
        pastedRow.forEach((cell, ci) => {
          const fieldIdx = colIdx + ci;
          if (fieldIdx < COL_FIELDS.length) rowUpdate[COL_FIELDS[fieldIdx]] = cell.trim();
        });
        next[targetRowIdx] = rowUpdate;
      });
      return next;
    });
  };

  const cellCls = (err) => `h-8 text-sm border-0 rounded-none focus:ring-1 focus:ring-inset focus:ring-blue-400 w-full px-2 bg-transparent ${err ? 'bg-red-50 ring-1 ring-inset ring-red-400 text-red-700' : ''}`;

  const colHeaders = [
    { label: 'קטגוריה', w: 110 }, { label: 'מוזמן', w: 110 }, { label: 'איש קשר', w: 110 },
    { label: 'שם בהזמנה *', w: 130 }, { label: 'טלפון *', w: 130 }, { label: 'פירוט מוזמנים', w: 150 },
    { label: 'סוג *', w: 80 }, { label: 'מין', w: 70 }, { label: 'צד', w: 75 },
    { label: "מינ'", w: 55 }, { label: "מקס'", w: 55 }, { label: 'הערות', w: 120 },
  ];

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[95vw] w-full max-h-[90vh] flex flex-col" dir="rtl">
        <DialogHeader>
          <DialogTitle>הוספת קבוצות אורחים בבת-אחת</DialogTitle>
          <p className="text-xs text-gray-500 mt-1">כל שורה = תת-קבוצה אחת (משפחה / זוג / יחיד) • Tab לעבור בין תאים • ניתן להדביק מ-Excel</p>
        </DialogHeader>

        {saved ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 gap-3">
            <CheckCircle2 className="w-14 h-14 text-emerald-500" />
            <p className="font-semibold text-gray-800 text-lg">{filledRows.length} קבוצות נוספו!</p>
            <Button onClick={() => reset()} className="bg-rose-500 hover:bg-rose-600 text-white">הוסף עוד</Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-auto">
              <table ref={tableRef} className="w-full border-collapse text-sm" style={{ minWidth: 1200 }}>
                <thead className="sticky top-0 z-10 bg-gray-50 shadow-sm">
                  <tr>
                    <th className="w-8 px-2 py-2.5 border border-gray-200 text-center text-xs text-gray-400">#</th>
                    {colHeaders.map((h, i) => (
                      <th key={i} className="px-2 py-2.5 border border-gray-200 text-right text-xs font-semibold text-gray-600" style={{ minWidth: h.w }}>
                        {h.label}
                      </th>
                    ))}
                    <th className="w-8 border border-gray-200" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, ri) => {
                    const isEmpty = !row.invite_name?.trim() && !row.phone?.trim() && !row.contact_name?.trim();
                    const hasErr = Object.values(row._errors || {}).some(Boolean);
                    return (
                      <tr key={row._id} className={`group ${hasErr ? 'bg-red-50/40' : isEmpty ? 'bg-white' : 'bg-blue-50/10'}`}>
                        <td className="border border-gray-200 text-center text-xs text-gray-400 px-1">{ri + 1}</td>
                        {COL_FIELDS.map((field, ci) => {
                          if (field === 'invite_type') {
                            return (
                              <td key={field} className="border border-gray-200 p-0">
                                <Select value={row.invite_type} onValueChange={v => setCell(row._id, 'invite_type', v)}>
                                  <SelectTrigger className={`h-8 border-0 rounded-none text-xs focus:ring-1 ${row._errors?.invite_type ? 'ring-1 ring-red-400 bg-red-50' : ''}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>{TYPE_OPTS.map(o => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}</SelectContent>
                                </Select>
                              </td>
                            );
                          }
                          if (field === 'gender') {
                            return (
                              <td key={field} className="border border-gray-200 p-0">
                                <Select value={row.gender} onValueChange={v => setCell(row._id, 'gender', v)} disabled={row.invite_type !== 'single'}>
                                  <SelectTrigger className="h-8 border-0 rounded-none text-xs disabled:opacity-40">
                                    <SelectValue placeholder="—" />
                                  </SelectTrigger>
                                  <SelectContent>{GENDER_OPTS.map(o => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}</SelectContent>
                                </Select>
                              </td>
                            );
                          }
                          if (field === 'side') {
                            return (
                              <td key={field} className="border border-gray-200 p-0">
                                <Select value={row.side} onValueChange={v => setCell(row._id, 'side', v)}>
                                  <SelectTrigger className="h-8 border-0 rounded-none text-xs"><SelectValue /></SelectTrigger>
                                  <SelectContent>{SIDE_OPTS.map(o => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}</SelectContent>
                                </Select>
                              </td>
                            );
                          }
                          const isNum = field === 'min_invited_count' || field === 'max_invited_count';
                          const isPhone = field === 'phone';
                          return (
                            <td key={field} className="border border-gray-200 p-0">
                              <input
                                data-cell={`${ri}-${ci}`}
                                className={cellCls(row._errors?.[field])}
                                type={isNum ? 'number' : 'text'}
                                min={isNum ? '0' : undefined}
                                value={row[field]}
                                onChange={e => setCell(row._id, field, e.target.value)}
                                onPaste={e => handlePaste(e, ri, ci)}
                                dir={isPhone ? 'ltr' : 'rtl'}
                                placeholder={isPhone ? '972501234567' : ''}
                              />
                              {row._errors?.[field] && <div className="text-xs text-red-500 px-2 pb-0.5">{row._errors[field]}</div>}
                            </td>
                          );
                        })}
                        <td className="border border-gray-200 text-center">
                          <button onClick={() => removeRow(row._id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-red-400 hover:text-red-600">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {(rows.some(r => Object.values(r._errors || {}).some(Boolean)) || globalError) && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {globalError || 'יש שורות עם שגיאות — אנא תקן לפני השמירה'}
              </div>
            )}

            <DialogFooter className="flex items-center justify-between gap-3 flex-wrap pt-2">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => addRows(5)} className="text-blue-600 border-blue-200 hover:bg-blue-50">
                  <Plus className="w-3.5 h-3.5 ml-1" /> הוסף 5 שורות
                </Button>
                <span className="text-xs text-gray-400">{filledRows.length} שורות מלאות</span>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose}>ביטול</Button>
                <Button onClick={handleSave} disabled={saving || filledRows.length === 0}
                  className="bg-rose-500 hover:bg-rose-600 text-white">
                  <Save className="w-4 h-4 ml-1" />
                  {saving ? 'שומר...' : `שמור ${filledRows.length > 0 ? filledRows.length : ''} קבוצות`}
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}