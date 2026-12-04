import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { base44 } from '@/api/base44Client';
import { Sheet, ExternalLink, AlertCircle, CheckCircle2, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return { headers: [], rows: [] };
  const parseRow = (line) => {
    const result = [];
    let cur = '', inQ = false;
    for (const ch of line) {
      if (ch === '"') inQ = !inQ;
      else if (ch === ',' && !inQ) { result.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    result.push(cur.trim());
    return result;
  };
  const headers = parseRow(lines[0]).map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const rows = lines.slice(1).filter(l => l.trim()).map(l => {
    const vals = parseRow(l);
    return Object.fromEntries(headers.map((h, i) => [h, (vals[i] || '').trim()]));
  });
  return { headers, rows };
}

const INVITE_TYPE_MAP = { 'יחיד': 'single', 'זוג': 'couple', 'משפחה': 'family', single: 'single', couple: 'couple', family: 'family' };
const SIDE_MAP = { 'כלה': 'bride', 'חתן': 'groom', 'שניהם': 'both', bride: 'bride', groom: 'groom', both: 'both' };
const GENDER_MAP = { 'זכר': 'male', 'נקבה': 'female', male: 'male', female: 'female' };

function validateAndTransformRow(raw, rowNum) {
  const errors = [];
  const guest = { status: 'not_sent', confirmed_count: 0 };

  if (!raw.invite_name) {
    errors.push({ row: rowNum, field: 'invite_name', msg: 'שדה חובה' });
  } else {
    guest.invite_name = raw.invite_name;
  }

  if (raw.top_group) guest.top_group = raw.top_group;
  if (raw.sub_group_name) guest.sub_group_name = raw.sub_group_name;
  if (raw.contact_name) guest.contact_name = raw.contact_name;
  if (raw.other_guest_names) guest.other_guest_names = raw.other_guest_names;

  const mappedInviteType = INVITE_TYPE_MAP[raw.invite_type?.trim()];
  if (raw.invite_type && !mappedInviteType) {
    errors.push({ row: rowNum, field: 'invite_type', msg: 'חייב להיות: יחיד / זוג / משפחה' });
  } else if (mappedInviteType) {
    guest.invite_type = mappedInviteType;
  } else {
    guest.invite_type = 'couple';
  }

  if (!raw.phone) {
    errors.push({ row: rowNum, field: 'phone', msg: 'שדה חובה' });
  } else {
    const cleaned = raw.phone.trim().replace(/\s+/g, '');
    if (/^0/.test(cleaned)) {
      errors.push({ row: rowNum, field: 'phone', msg: 'מספר חייב להתחיל ב-972 (לא ב-0)' });
    } else {
      const normalized = cleaned.startsWith('+') ? cleaned : '+' + cleaned;
      if (!/^\+972\d{9}$/.test(normalized)) {
        errors.push({ row: rowNum, field: 'phone', msg: 'פורמט לא תקין — 972XXXXXXXXX' });
      } else {
        guest.phone = normalized;
      }
    }
  }

  if (raw.gender?.trim()) {
    const mappedGender = GENDER_MAP[raw.gender.trim()];
    if (!mappedGender) {
      errors.push({ row: rowNum, field: 'gender', msg: 'זכר / נקבה בלבד' });
    } else if (guest.invite_type === 'single') {
      guest.gender = mappedGender;
    }
  }

  if (raw.side?.trim()) {
    const mappedSide = SIDE_MAP[raw.side.trim()];
    if (!mappedSide) {
      errors.push({ row: rowNum, field: 'side', msg: 'כלה / חתן / שניהם בלבד' });
    } else {
      guest.side = mappedSide;
    }
  } else {
    guest.side = 'both';
  }

  const numFields = [
    { key: 'min_invited_count', label: 'min_invited_count' },
    { key: 'max_invited_count', label: 'max_invited_count' },
  ];
  for (const { key, label } of numFields) {
    if (raw[key] !== '' && raw[key] !== undefined) {
      const n = Number(raw[key]);
      if (isNaN(n) || n < 0) {
        errors.push({ row: rowNum, field: label, msg: 'חייב להיות מספר חיובי' });
      } else {
        guest[key] = n;
      }
    }
  }

  if (guest.min_invited_count !== undefined && guest.max_invited_count !== undefined &&
      guest.min_invited_count > guest.max_invited_count) {
    errors.push({ row: rowNum, field: 'max_invited_count', msg: 'max חייב להיות ≥ min' });
  }

  if (raw.notes) guest.notes = raw.notes;

  // Optional: status
  const validStatuses = ['not_sent', 'pending', 'confirmed', 'declined'];
  if (raw.status?.trim() && validStatuses.includes(raw.status.trim())) {
    guest.status = raw.status.trim();
  } else {
    guest.status = 'not_sent';
  }

  // Optional: confirmed_count
  if (raw.confirmed_count !== '' && raw.confirmed_count !== undefined) {
    const n = Number(raw.confirmed_count);
    if (!isNaN(n) && n >= 0) guest.confirmed_count = n;
  }

  return { guest: errors.length === 0 ? guest : null, errors };
}

export default function ImportGuestsDialog({ open, onClose, onImported }) {
  const [step, setStep] = useState('home');
  const [sheetsUrl, setSheetsUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [creatingSheet, setCreatingSheet] = useState(false);
  const [error, setError] = useState('');
  const [validRows, setValidRows] = useState([]);
  const [rowErrors, setRowErrors] = useState([]);
  const [importResult, setImportResult] = useState(null);
  const [showErrors, setShowErrors] = useState(true);
  const { user } = useAuth();

  const reset = () => {
    setStep('home'); setSheetsUrl(''); setLoading(false); setCreatingSheet(false);
    setError(''); setValidRows([]); setRowErrors([]); setImportResult(null);
  };
  const handleClose = () => { reset(); onClose(); };

  // Download an empty template that opens in Excel / Google Sheets (UTF-8 with BOM for Hebrew).
  const handleOpenSampleSheet = () => {
    const headers = ['invite_name', 'phone', 'invite_type', 'gender', 'side', 'top_group', 'sub_group_name',
      'contact_name', 'other_guest_names', 'status', 'confirmed_count', 'notes'];
    const example = ['משפחת כהן', '0501234567', 'משפחה', '', 'חתן', 'משפחת החתן', 'דוד אבי', 'אבי כהן', 'רינה, נועם', '', '', ''];
    const csv = '\uFEFF' + [headers, example].map(r => r.map(v => `"${v}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'guests-template.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLoading(true); setError('');
    try {
      const text = (await file.text()).replace(/^\uFEFF/, '');
      const existingGuests = user ? await base44.entities.Guests.filter({ created_by: user.email }) : [];
      processCsv(text, existingGuests);
    } catch (err) {
      setError(err?.message || 'שגיאה בקריאת הקובץ');
    } finally { setLoading(false); }
  };

  const processCsv = (csv, existingGuests) => {
    const { rows } = parseCSV(csv);
    if (!rows.length) { setError('הקובץ ריק.'); return; }
    const existingPhones = new Set((existingGuests || []).map(g => g.phone).filter(Boolean));
    const valid = [], errors = [];
    rows.forEach((raw, i) => {
      const hasAnyData = Object.values(raw).some(v => v && v.trim());
      if (!hasAnyData) return;
      const { guest, errors: rowErrs } = validateAndTransformRow(raw, i + 2);
      if (rowErrs.length) {
        errors.push(...rowErrs);
      } else if (guest) {
        if (existingPhones.has(guest.phone)) {
          errors.push({ row: i + 2, field: 'phone', msg: 'מספר הטלפון כבר קיים במערכת' });
        } else {
          existingPhones.add(guest.phone);
          valid.push(guest);
        }
      }
    });
    setValidRows(valid); setRowErrors(errors); setStep('preview');
  };

  const handleFetchSheet = async () => {
    if (!sheetsUrl.trim()) return;
    setLoading(true); setError('');
    try {
      const [sheetRes, existingGuests] = await Promise.all([
        base44.functions.invoke('fetchGoogleSheetCSV', { url: sheetsUrl.trim() }),
        user ? base44.entities.Guests.filter({ created_by: user.email }) : Promise.resolve([]),
      ]);
      if (!sheetRes.data?.csv) { setError(sheetRes.data?.error || 'שגיאה בטעינת הגיליון'); setLoading(false); return; }
      processCsv(sheetRes.data.csv, existingGuests);
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'שגיאה בטעינת הגיליון');
    } finally { setLoading(false); }
  };

  const handleImport = async () => {
    if (!validRows.length) return;
    setLoading(true);
    try {
      await base44.entities.Guests.bulkCreate(validRows);
      setImportResult({ created: validRows.length, failed: rowErrors.length });
      setStep('done');
      onImported();
    } catch { setError('שגיאה בשמירת הנתונים.'); }
    finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>ייבוא אורחים מ-Google Sheets</DialogTitle>
        </DialogHeader>

        {step === 'home' && (
          <div className="py-2 space-y-4">
            <p className="text-sm text-gray-500">הורידו קובץ לדוגמה, מלאו אותו ב-Excel או ב-Google Sheets, ואז ייבאו.</p>
            {error && <ErrorBox msg={error} />}
            <div className="border-2 border-dashed border-green-200 rounded-xl p-4 space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">שלב 1 — הורדת קובץ לדוגמה</p>
              <button onClick={handleOpenSampleSheet} disabled={creatingSheet}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50">
                <Sheet className="w-4 h-4" />
                הורדת קובץ CSV לדוגמה
              </button>
            </div>
            <div className="border-2 border-dashed border-blue-200 rounded-xl p-4 space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">שלב 2 — ייבא</p>
              <button onClick={() => { setError(''); setStep('enter_url'); }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors">
                <ArrowRight className="w-4 h-4" /> ייבא מ-Google Sheets
              </button>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-blue-300 text-blue-700 text-sm font-medium hover:bg-blue-50 transition-colors cursor-pointer mr-2">
                {loading ? 'טוען...' : 'העלאת קובץ CSV מהמחשב'}
                <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvFile} disabled={loading} />
              </label>
            </div>
          </div>
        )}

        {step === 'enter_url' && (
          <div className="py-2 space-y-4">
            <button onClick={() => { setError(''); setStep('home'); }} className="text-xs text-gray-400 hover:text-gray-600">← חזרה</button>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
              <p className="font-medium mb-1">הוראות:</p>
              <ol className="list-decimal list-inside space-y-1 text-xs">
                <li>פתח את הגיליון ב-Google Sheets</li>
                <li>לחץ שתף ← "כל מי שיש לו קישור" יכול לצפות</li>
                <li>העתק את ה-URL והדבק למטה</li>
              </ol>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">קישור לגיליון</label>
              <Input dir="ltr" placeholder="https://docs.google.com/spreadsheets/d/..." value={sheetsUrl}
                onChange={e => setSheetsUrl(e.target.value)} className="text-sm" />
            </div>
            {error && <ErrorBox msg={error} />}
            <Button onClick={handleFetchSheet} disabled={loading || !sheetsUrl.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white">
              {loading ? 'טוען ומאמת...' : 'טען וידא גיליון'}
            </Button>
          </div>
        )}

        {step === 'preview' && (
          <div className="py-2 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-emerald-600">{validRows.length}</p>
                <p className="text-xs text-emerald-700 mt-0.5">שורות תקינות לייבוא</p>
              </div>
              <div className={`border rounded-xl p-3 text-center ${rowErrors.length > 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                <p className={`text-2xl font-bold ${rowErrors.length > 0 ? 'text-red-600' : 'text-gray-400'}`}>{rowErrors.length}</p>
                <p className={`text-xs mt-0.5 ${rowErrors.length > 0 ? 'text-red-700' : 'text-gray-500'}`}>שגיאות</p>
              </div>
            </div>
            {validRows.length > 0 && (
              <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-emerald-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-right font-semibold text-emerald-700">שם בהזמנה</th>
                      <th className="px-3 py-2 text-right font-semibold text-emerald-700">טלפון</th>
                      <th className="px-3 py-2 text-right font-semibold text-emerald-700">סוג</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validRows.slice(0, 20).map((g, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-emerald-50/30'}>
                        <td className="px-3 py-1.5">{g.invite_name}</td>
                        <td className="px-3 py-1.5 font-mono" dir="ltr">{g.phone}</td>
                        <td className="px-3 py-1.5">{g.invite_type}</td>
                      </tr>
                    ))}
                    {validRows.length > 20 && (
                      <tr><td colSpan={3} className="px-3 py-2 text-center text-gray-400">...ועוד {validRows.length - 20}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
            {rowErrors.length > 0 && (
              <div className="border border-red-200 rounded-xl overflow-hidden">
                <button onClick={() => setShowErrors(v => !v)}
                  className="w-full flex items-center justify-between px-4 py-2.5 bg-red-50 text-red-700 text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />{rowErrors.length} שגיאות
                  </span>
                  {showErrors ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showErrors && (
                  <div className="max-h-48 overflow-y-auto divide-y divide-red-100">
                    {rowErrors.map((e, i) => (
                      <div key={i} className="px-4 py-2 text-xs text-red-800 bg-white">
                        <span className="font-semibold">שורה {e.row}:</span> <span className="font-mono text-red-600">{e.field}</span> — {e.msg}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {error && <ErrorBox msg={error} />}
          </div>
        )}

        {step === 'done' && importResult && (
          <div className="py-10 text-center space-y-3">
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <p className="font-semibold text-gray-800 text-lg">הייבוא הושלם!</p>
            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
              <div className="bg-emerald-50 rounded-xl p-3">
                <p className="text-xl font-bold text-emerald-600">{importResult.created}</p>
                <p className="text-xs text-emerald-700">קבוצות נוצרו</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xl font-bold text-gray-500">{importResult.failed}</p>
                <p className="text-xs text-gray-500">שורות נכשלו</p>
              </div>
            </div>
            <Button onClick={handleClose} className="mt-4 bg-rose-500 hover:bg-rose-600 text-white">סגור</Button>
          </div>
        )}

        {step !== 'done' && (
          <DialogFooter className="flex gap-2 justify-end flex-wrap">
            <Button variant="outline" onClick={handleClose}>ביטול</Button>
            {step === 'preview' && (
              <>
                <Button variant="outline" onClick={() => { setError(''); setStep('enter_url'); }}>← חזרה</Button>
                <Button onClick={handleImport} disabled={loading || validRows.length === 0}
                  className="bg-rose-500 hover:bg-rose-600 text-white">
                  {loading ? 'מייבא...' : `ייבא ${validRows.length} קבוצות`}
                </Button>
              </>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ErrorBox({ msg }) {
  return (
    <div className="flex items-start gap-2 text-red-600 text-sm bg-red-50 border border-red-200 p-3 rounded-xl">
      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{msg}</span>
    </div>
  );
}