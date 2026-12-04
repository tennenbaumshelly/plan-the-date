import { useState, useMemo } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

const STATUS_STYLE = {
  confirmed: { dot: 'bg-emerald-400', text: 'text-emerald-700', bg: 'bg-emerald-50', label: 'אישר' },
  declined:  { dot: 'bg-red-400',     text: 'text-red-500',     bg: 'bg-red-50',     label: 'סירב' },
  pending:   { dot: 'bg-amber-400',   text: 'text-amber-700',   bg: 'bg-amber-50',   label: 'ממתין' },
  not_sent:  { dot: 'bg-gray-400',    text: 'text-gray-600',    bg: 'bg-gray-50',    label: 'לא נשלח' },
};

function getStyle(status) {
  return STATUS_STYLE[status] || STATUS_STYLE.not_sent;
}

export default function GuestListPanel({ seatUnits, assignedUnitIds, scenario }) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showOnlyUnassigned, setShowOnlyUnassigned] = useState(false);

  const categories = useMemo(() => {
    const cats = new Set(seatUnits.map(u => u.top_group).filter(Boolean));
    return ['all', ...Array.from(cats)];
  }, [seatUnits]);

  const filtered = useMemo(() => {
    return seatUnits.filter(u => {
      if (filterStatus !== 'all' && u.status !== filterStatus) return false;
      if (filterCategory !== 'all' && u.top_group !== filterCategory) return false;
      if (showOnlyUnassigned && assignedUnitIds.has(u.id)) return false;
      const name = u.label.toLowerCase();
      if (search && !name.includes(search.toLowerCase())) return false;
      return true;
    });
  }, [seatUnits, search, filterStatus, filterCategory, showOnlyUnassigned, assignedUnitIds]);

  const unassigned = filtered.filter(u => !assignedUnitIds.has(u.id));
  const assigned = filtered.filter(u => assignedUnitIds.has(u.id));

  const StatusBtn = ({ val, label }) => (
    <button
      onClick={() => setFilterStatus(val)}
      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${
        filterStatus === val
          ? 'bg-rose-500 text-white border-rose-500'
          : 'bg-white text-gray-500 border-gray-200 hover:border-rose-300'
      }`}
    >
      {label}
    </button>
  );

  const totalUnits = seatUnits.length;
  const unassignedCount = seatUnits.filter(u => !assignedUnitIds.has(u.id)).length;

  return (
    <div className="flex flex-col h-full bg-white border-l border-gray-100 shadow-sm" style={{ width: 280, minWidth: 240 }}>
      <div className="p-3 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-700 mb-1">יחידות מושב</h2>
        <p className="text-xs text-gray-400 mb-2">{unassignedCount} לא שובצו / {totalUnits} סה״כ</p>
        <div className="relative mb-2">
          <Search className="absolute right-2.5 top-2 w-3.5 h-3.5 text-gray-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="חיפוש..." className="h-8 text-xs pr-8" />
        </div>
        <div className="flex flex-wrap gap-1 mb-2">
          <StatusBtn val="all" label="הכל" />
          <StatusBtn val="confirmed" label="אישרו" />
          <StatusBtn val="pending" label="ממתינים" />
          <StatusBtn val="not_sent" label="לא נשלח" />
        </div>
        {categories.length > 1 && (
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
            className="w-full h-7 text-xs border border-gray-200 rounded-lg px-2 text-gray-600 mb-2"
          >
            {categories.map(c => <option key={c} value={c}>{c === 'all' ? 'כל הקבוצות' : c}</option>)}
          </select>
        )}
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={showOnlyUnassigned} onChange={e => setShowOnlyUnassigned(e.target.checked)}
            className="rounded border-gray-300 accent-rose-500" />
          <span className="text-xs text-gray-500">הצג רק לא שובצו</span>
        </label>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {unassigned.length === 0 && assigned.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-6">אין יחידות להצגה</p>
        )}
        {unassigned.map((unit, index) => {
          const s = getStyle(unit.status);
          return (
            <Draggable key={unit.id} draggableId={unit.id} index={index}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.draggableProps}
                  {...provided.dragHandleProps}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-grab active:cursor-grabbing transition-all text-xs
                    ${snapshot.isDragging ? 'shadow-lg opacity-90 bg-white ring-2 ring-rose-300 z-50' : `${s.bg} hover:shadow-sm`}`}
                >
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot}`} />
                  <span className={`flex-1 font-medium truncate ${s.text}`}>{unit.label}</span>
                </div>
              )}
            </Draggable>
          );
        })}

        {!showOnlyUnassigned && assigned.length > 0 && (
          <>
            <div className="text-xs text-gray-400 font-medium px-2 pt-3 pb-1 border-t border-gray-100 mt-2">
              ✓ שובצו ({assigned.length})
            </div>
            {assigned.map((unit) => {
              const s = getStyle(unit.status);
              return (
                <div key={unit.id}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs opacity-40 ${s.bg}`}>
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot}`} />
                  <span className={`flex-1 font-medium truncate line-through ${s.text}`}>{unit.label}</span>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}