import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MessageCircle, Trash2, Search, Sheet, Plus, SlidersHorizontal, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import SingleGuestMessageWizard from '@/components/messaging/SingleGuestMessageWizard';

const STATUS_CFG = {
  not_sent:  { label: 'טרם נשלח', bg: 'bg-gray-100',    text: 'text-gray-500' },
  pending:   { label: 'ממתין',    bg: 'bg-amber-100',   text: 'text-amber-700' },
  confirmed: { label: 'מאושר',    bg: 'bg-emerald-100', text: 'text-emerald-700' },
  declined:  { label: 'לא מגיע', bg: 'bg-slate-100',   text: 'text-slate-500' },
};

const SIDE_OPTS = [
  { value: 'bride', label: 'כלה' },
  { value: 'groom', label: 'חתן' },
  { value: 'both',  label: 'שניהם' },
];

const INVITE_TYPE_OPTS = [
  { value: 'single', label: 'יחיד/ה' },
  { value: 'couple', label: 'זוג' },
  { value: 'family', label: 'משפחה' },
];

const GENDER_OPTS = [
  { value: 'male',   label: 'זכר' },
  { value: 'female', label: 'נקבה' },
];

const SIDE_LABEL = Object.fromEntries(SIDE_OPTS.map(s => [s.value, s.label]));
const TYPE_LABEL = Object.fromEntries(INVITE_TYPE_OPTS.map(t => [t.value, t.label]));
const GENDER_LABEL = Object.fromEntries(GENDER_OPTS.map(g => [g.value, g.label]));

const NUM_COLS = ['min_invited_count', 'max_invited_count', 'confirmed_count'];

const COLS = [
  { key: 'top_group',        header: 'קטגוריה',           minW: 120, type: 'text',   dir: 'rtl' },
  { key: 'sub_group_name',   header: 'מוזמן',             minW: 130, type: 'text',   dir: 'rtl' },
  { key: 'contact_name',     header: 'איש קשר',           minW: 120, type: 'text',   dir: 'rtl' },
  { key: 'invite_name',      header: 'שם בהזמנה',         minW: 150, type: 'text',   dir: 'rtl' },
  { key: 'phone',            header: 'טלפון',             minW: 130, type: 'text',   dir: 'ltr' },
  { key: 'other_guest_names',header: 'פירוט מוזמנים',     minW: 160, type: 'text',   dir: 'rtl' },
  { key: 'invite_type',      header: 'סוג הזמנה',         minW: 90,  type: 'select', opts: INVITE_TYPE_OPTS },
  { key: 'gender',           header: 'מין',               minW: 70,  type: 'select', opts: GENDER_OPTS },
  { key: 'side',             header: 'צד',                minW: 80,  type: 'select', opts: SIDE_OPTS },
  { key: 'min_invited_count',header: 'מינ׳',              minW: 60,  type: 'num' },
  { key: 'max_invited_count',header: 'מקס׳',              minW: 60,  type: 'num' },
  { key: 'confirmed_count',  header: 'Confirmed Count',   minW: 75,  type: 'readonly' },
  { key: 'status',           header: 'סטטוס',             minW: 100, type: 'status' },
  { key: 'notes',            header: 'הערות',             minW: 140, type: 'text',   dir: 'rtl' },
];

const COMPACT_COLS = [
  { key: 'top_group',        header: 'קטגוריה',        minW: 110, type: 'text',     dir: 'rtl' },
  { key: 'sub_group_name',   header: 'מוזמן',          minW: 120, type: 'text',     dir: 'rtl' },
  { key: 'other_guest_names',header: 'פירוט מוזמנים',  minW: 150, type: 'text',     dir: 'rtl' },
  { key: 'side',             header: 'צד',             minW: 70,  type: 'select',   opts: SIDE_OPTS },
  { key: 'min_invited_count',header: 'מינ׳',           minW: 55,  type: 'num' },
  { key: 'max_invited_count',header: 'מקס׳',           minW: 55,  type: 'num' },
  { key: 'status',           header: 'סטטוס',          minW: 100, type: 'status' },
  { key: 'confirmed_count',  header: 'Confirmed',      minW: 75,  type: 'readonly' },
  { key: 'notes',            header: 'הערות',          minW: 130, type: 'text',     dir: 'rtl' },
];

export default function GuestsTable({ guests, onRefresh, onImport, onAddGuest }) {
  const [fullTable, setFullTable] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sideFilter, setSideFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [topGroupFilter, setTopGroupFilter] = useState('all');
  const [activeCell, setActiveCell] = useState(null);
  const [cellValue, setCellValue] = useState('');
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [msgGuest, setMsgGuest] = useState(null);
  const { toast } = useToast();

  // Derive unique top groups
  const topGroups = [...new Set(guests.map(g => g.top_group).filter(Boolean))].sort();

  const filtered = guests.filter(g => {
    if (search) {
      const q = search.toLowerCase();
      const match = g.invite_name?.toLowerCase().includes(q) ||
        g.contact_name?.toLowerCase().includes(q) ||
        g.sub_group_name?.toLowerCase().includes(q) ||
        g.top_group?.toLowerCase().includes(q) ||
        g.phone?.includes(search);
      if (!match) return false;
    }
    if (statusFilter !== 'all' && g.status !== statusFilter) return false;
    if (sideFilter !== 'all' && g.side !== sideFilter) return false;
    if (typeFilter !== 'all' && g.invite_type !== typeFilter) return false;
    if (topGroupFilter !== 'all' && g.top_group !== topGroupFilter) return false;
    return true;
  });

  const startEdit = (guest, col) => {
    if (activeCell?.rowId === guest.id && activeCell?.col === col) return;
    setActiveCell({ rowId: guest.id, col });
    setCellValue(String(guest[col] ?? ''));
  };

  const commitEdit = async () => {
    if (!activeCell) return;
    const { rowId, col } = activeCell;
    let val = cellValue;
    if (NUM_COLS.includes(col)) val = val !== '' ? Number(val) : null;
    await base44.entities.Guests.update(rowId, { [col]: val });
    setActiveCell(null);
    onRefresh();
  };

  const commitSelect = async (rowId, col, val) => {
    await base44.entities.Guests.update(rowId, { [col]: val });
    setActiveCell(null);
    onRefresh();
  };

  const cancelEdit = () => setActiveCell(null);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); commitEdit(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); }
  };

  const handleDelete = async (guest) => {
    if (!confirm(`למחוק את ${guest.invite_name}?`)) return;
    await base44.entities.Guests.delete(guest.id);
    onRefresh();
  };

  const toggleRow = (id) => setSelectedRows(prev => {
    const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n;
  });
  const toggleAll = () => setSelectedRows(
    selectedRows.size === filtered.length && filtered.length > 0
      ? new Set() : new Set(filtered.map(g => g.id))
  );
  const bulkDelete = async () => {
    if (!confirm(`למחוק ${selectedRows.size} שורות?`)) return;
    await Promise.all([...selectedRows].map(id => base44.entities.Guests.delete(id)));
    setSelectedRows(new Set()); onRefresh();
  };
  const bulkChange = async (field, val) => {
    await Promise.all([...selectedRows].map(id => base44.entities.Guests.update(id, { [field]: val })));
    setSelectedRows(new Set()); onRefresh();
  };

  const isActive = (rowId, col) => activeCell?.rowId === rowId && activeCell?.col === col;

  const renderCell = (g, colDef) => {
    const { key, type, dir, opts } = colDef;
    const active = isActive(g.id, key);

    if (type === 'readonly') {
      return (
        <td key={key} className="px-3 py-2 text-center border-l border-gray-100">
          <span className="text-sm font-semibold text-emerald-600">{g[key] || 0}</span>
        </td>
      );
    }

    if (type === 'status') {
      const cfg = STATUS_CFG[g[key]] || STATUS_CFG.not_sent;
      return (
        <td key={key} className="px-3 py-2 border-l border-gray-100">
          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
            {cfg.label}
          </span>
        </td>
      );
    }

    if (type === 'text' || type === 'num') {
      if (active) {
        return (
          <td key={key} className="p-0 border-l border-gray-100">
            <input
              autoFocus
              type={type === 'num' ? 'number' : 'text'}
              min={type === 'num' ? '0' : undefined}
              dir={dir || 'rtl'}
              value={cellValue}
              onChange={e => setCellValue(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={handleKeyDown}
              className="w-full h-full px-3 py-2 text-sm border-2 border-blue-400 rounded focus:outline-none bg-blue-50"
              style={{ minWidth: colDef.minW }}
            />
          </td>
        );
      }
      return (
        <td key={key}
          className="px-3 py-2 cursor-pointer hover:bg-blue-50/50 border-l border-gray-100 transition-colors"
          onClick={() => startEdit(g, key)}>
          <span className={`text-sm ${!g[key] && g[key] !== 0 ? 'text-gray-300' : 'text-gray-700'}`} dir={dir || 'rtl'}>
            {g[key] ?? '—'}
          </span>
        </td>
      );
    }

    if (type === 'select') {
      if (active) {
        return (
          <td key={key} className="p-0 border-l border-gray-100">
            <Select value={g[key] || ''} onValueChange={val => commitSelect(g.id, key, val)}>
              <SelectTrigger className="border-2 border-blue-400 bg-blue-50 h-9 text-xs rounded w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opts.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </td>
        );
      }
      const val = g[key];
      const labelMap = key === 'side' ? SIDE_LABEL : key === 'invite_type' ? TYPE_LABEL : GENDER_LABEL;
      const label = labelMap[val] || '—';
      return (
        <td key={key}
          className="px-2 py-2 cursor-pointer hover:bg-blue-50/50 border-l border-gray-100 transition-colors"
          onClick={() => startEdit(g, key)}>
          <span className="text-sm text-gray-600">{label}</span>
        </td>
      );
    }

    return <td key={key} className="px-3 py-2 border-l border-gray-100" />;
  };

  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFiltersCount = [statusFilter, sideFilter, typeFilter, topGroupFilter].filter(v => v !== 'all').length;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1 min-w-40">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pr-9 h-8 text-sm" placeholder="חיפוש שם, קבוצה, טלפון..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Button variant="outline" size="sm" onClick={() => setFiltersOpen(v => !v)}
          className={`h-8 text-xs gap-1.5 border-gray-200 ${activeFiltersCount > 0 ? 'bg-rose-50 border-rose-200 text-rose-600' : 'text-gray-500 hover:bg-gray-50'}`}>
          <SlidersHorizontal className="w-3.5 h-3.5" />
          סינון
          {activeFiltersCount > 0 && (
            <span className="bg-rose-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">{activeFiltersCount}</span>
          )}
        </Button>
        {onImport && (
          <Button variant="outline" size="sm" onClick={onImport} className="h-8 text-xs border-gray-200 text-gray-600 hover:bg-gray-50">
            <Sheet className="w-3.5 h-3.5 ml-1" /> ייבוא
          </Button>
        )}
      </div>

      {/* Collapsible Filters Panel */}
      {filtersOpen && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex flex-wrap gap-2 items-center">
          <span className="text-xs font-semibold text-gray-500 ml-1">סינון לפי:</span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-8 text-xs bg-white"><SelectValue placeholder="סטטוס" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">כל הסטטוסים</SelectItem>
              <SelectItem value="not_sent">טרם נשלח</SelectItem>
              <SelectItem value="pending">ממתינים</SelectItem>
              <SelectItem value="confirmed">מאושרים</SelectItem>
              <SelectItem value="declined">לא מגיעים</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sideFilter} onValueChange={setSideFilter}>
            <SelectTrigger className="w-28 h-8 text-xs bg-white"><SelectValue placeholder="צד" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">כל הצדדים</SelectItem>
              <SelectItem value="bride">כלה</SelectItem>
              <SelectItem value="groom">חתן</SelectItem>
              <SelectItem value="both">שניהם</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-28 h-8 text-xs bg-white"><SelectValue placeholder="סוג" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">כל הסוגים</SelectItem>
              <SelectItem value="single">יחיד/ה</SelectItem>
              <SelectItem value="couple">זוג</SelectItem>
              <SelectItem value="family">משפחה</SelectItem>
            </SelectContent>
          </Select>
          {topGroups.length > 0 && (
            <Select value={topGroupFilter} onValueChange={setTopGroupFilter}>
              <SelectTrigger className="w-36 h-8 text-xs bg-white"><SelectValue placeholder="קבוצה ראשית" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">כל הקבוצות</SelectItem>
                {topGroups.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-400 hover:text-gray-600"
              onClick={() => { setStatusFilter('all'); setSideFilter('all'); setTypeFilter('all'); setTopGroupFilter('all'); }}>
              <X className="w-3 h-3 ml-1" /> נקה סינון
            </Button>
          )}
        </div>
      )}

      {/* Bulk action bar */}
      {selectedRows.size > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-blue-700">{selectedRows.size} נבחרו</span>
          <Select onValueChange={val => bulkChange('side', val)}>
            <SelectTrigger className="h-7 w-24 text-xs"><SelectValue placeholder="שנה צד" /></SelectTrigger>
            <SelectContent>
              {SIDE_OPTS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select onValueChange={val => bulkChange('status', val)}>
            <SelectTrigger className="h-7 w-32 text-xs"><SelectValue placeholder="שנה סטטוס" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="not_sent">טרם נשלח</SelectItem>
              <SelectItem value="pending">ממתין</SelectItem>
              <SelectItem value="confirmed">מאושר</SelectItem>
              <SelectItem value="declined">לא מגיע</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" variant="destructive" onClick={bulkDelete} className="h-7 text-xs">
            <Trash2 className="w-3 h-3 ml-1" /> מחק
          </Button>
          <Button size="sm" variant="outline" onClick={() => setSelectedRows(new Set())} className="h-7 text-xs border-gray-200">ביטול</Button>
        </div>
      )}

      {/* Table mode toggle */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">{filtered.length} מתוך {guests.length} קבוצות</span>
        <button
          onClick={() => setFullTable(v => !v)}
          className="text-xs text-gray-500 hover:text-rose-500 underline underline-offset-2 transition-colors">
          {fullTable ? '← חזור לתצוגה מקוצרת' : 'הצג טבלה מלאה →'}
        </button>
      </div>

      {/* Spreadsheet */}
      <div className="rounded-xl border border-gray-200 overflow-hidden bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse" style={{ minWidth: fullTable ? 1100 : 800 }}>
            <thead>
              <tr className="bg-gray-50/80 border-b-2 border-gray-200">
                <th className="w-10 px-3 py-2.5 border-l border-gray-200">
                  <input type="checkbox"
                    checked={selectedRows.size === filtered.length && filtered.length > 0}
                    onChange={toggleAll} className="rounded border-gray-300 cursor-pointer" />
                </th>
                {(fullTable ? COLS : COMPACT_COLS).map(c => (
                  <th key={c.key}
                    className="px-3 py-2.5 text-right text-xs font-semibold text-gray-500 border-l border-gray-200 uppercase tracking-wide whitespace-nowrap"
                    style={{ minWidth: c.minW }}>
                    {c.header}
                  </th>
                ))}
                <th className="px-3 py-2.5 border-l border-gray-200 w-20" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={COLS.length + 2} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center">
                        <svg viewBox="0 0 24 24" className="w-7 h-7 text-rose-400" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M21.75 9v.906a2.25 2.25 0 01-1.183 1.981l-6.478 3.488M2.25 9v.906a2.25 2.25 0 001.183 1.981l6.478 3.488m8.839 2.51l-4.66-2.51m0 0l-1.023-.55a2.25 2.25 0 00-2.134 0l-1.022.55m0 0l-4.661 2.51m16.5 1.615a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V8.844a2.25 2.25 0 011.183-1.98l7.5-4.04a2.25 2.25 0 012.134 0l7.5 4.04a2.25 2.25 0 011.183 1.98V19.5z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-600">אין שורות להצגה</p>
                        <p className="text-xs text-gray-400 mt-0.5">הוסף קבוצות אורחים כדי להתחיל</p>
                      </div>
                      {onAddGuest && (
                        <Button size="sm" onClick={onAddGuest} className="bg-rose-500 hover:bg-rose-600 text-white">
                          <Plus className="w-4 h-4 ml-1" /> הוסף קבוצה ראשונה
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : filtered.map((g, i) => (
                <tr key={g.id}
                  className={`border-b border-gray-100 transition-colors
                    ${selectedRows.has(g.id) ? 'bg-blue-50' : i % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}
                    hover:bg-blue-50/20`}>
                  <td className="px-3 py-2 text-center border-l border-gray-100">
                    <input type="checkbox" checked={selectedRows.has(g.id)} onChange={() => toggleRow(g.id)}
                      className="rounded border-gray-300 cursor-pointer" />
                  </td>
                  {(fullTable ? COLS : COMPACT_COLS).map(colDef => renderCell(g, colDef))}
                  <td className="px-2 py-2 border-l border-gray-100">
                    <div className="flex gap-1 justify-center">
                      <Button size="icon" variant="ghost" title={g.phone ? "שלח הודעה" : "חסר מספר טלפון"}
                        onClick={() => setMsgGuest(g)} disabled={!g.phone}
                        className={`h-7 w-7 ${g.phone ? 'text-rose-400 hover:bg-rose-50' : 'text-gray-200 cursor-not-allowed'}`}>
                        <MessageCircle className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" title="מחיקה"
                        onClick={() => handleDelete(g)}
                        className="h-7 w-7 text-red-400 hover:bg-red-50">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-end text-xs text-gray-400">
        <span>לחץ על תא לעריכה • Enter לשמירה • Esc לביטול</span>
      </div>

      <SingleGuestMessageWizard
        open={!!msgGuest}
        guest={msgGuest}
        onClose={() => setMsgGuest(null)}
        onSent={() => { setMsgGuest(null); onRefresh(); }}
      />
    </div>
  );
}