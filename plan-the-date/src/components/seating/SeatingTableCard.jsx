import { Droppable, Draggable } from '@hello-pangea/dnd';
import { Pencil, Trash2, X } from 'lucide-react';

const STATUS_DOT = {
  confirmed: 'bg-emerald-400',
  declined:  'bg-red-400',
  pending:   'bg-amber-400',
  not_sent:  'bg-gray-400',
};

const SEAT_SIZE = 28;
const GAP = 10; // gap between table edge and center of seat circle

// ── Seat geometry helpers ────────────────────────────────────────────

function getRectSeatPositions(seatCount, tableW, tableH) {
  // 2 head seats (end caps) + distribute rest on long sides
  const positions = [];
  const sideSeats = seatCount - 2;
  const perSide = Math.ceil(sideSeats / 2);
  const otherSide = sideSeats - perSide;

  // Head seat left (index 0)
  positions.push({ x: -(SEAT_SIZE / 2 + GAP), y: tableH / 2 - SEAT_SIZE / 2 });
  // Head seat right (index 1)
  positions.push({ x: tableW + GAP, y: tableH / 2 - SEAT_SIZE / 2 });

  // Top side
  for (let i = 0; i < perSide; i++) {
    const pct = perSide > 1 ? (i + 1) / (perSide + 1) : 0.5;
    positions.push({ x: tableW * pct - SEAT_SIZE / 2, y: -(SEAT_SIZE / 2 + GAP) });
  }
  // Bottom side
  for (let i = 0; i < otherSide; i++) {
    const pct = otherSide > 1 ? (i + 1) / (otherSide + 1) : 0.5;
    positions.push({ x: tableW * pct - SEAT_SIZE / 2, y: tableH + GAP });
  }

  return positions;
}

function getSquareSeatPositions(seatCount, size) {
  const positions = [];
  const perSide = Math.ceil(seatCount / 4);
  const sides = ['top', 'right', 'bottom', 'left'];
  let placed = 0;

  for (const side of sides) {
    if (placed >= seatCount) break;
    const count = Math.min(perSide, seatCount - placed);
    for (let i = 0; i < count; i++) {
      const pct = count > 1 ? (i + 1) / (count + 1) : 0.5;
      if (side === 'top')    positions.push({ x: size * pct - SEAT_SIZE / 2, y: -(SEAT_SIZE / 2 + GAP) });
      if (side === 'right')  positions.push({ x: size + GAP, y: size * pct - SEAT_SIZE / 2 });
      if (side === 'bottom') positions.push({ x: size * pct - SEAT_SIZE / 2, y: size + GAP });
      if (side === 'left')   positions.push({ x: -(SEAT_SIZE / 2 + GAP), y: size * pct - SEAT_SIZE / 2 });
      placed++;
    }
  }
  return positions;
}

function getCircleSeatPositions(seatCount, radius) {
  const positions = [];
  const seatRadius = radius + GAP + SEAT_SIZE / 2;
  for (let i = 0; i < seatCount; i++) {
    const angle = (2 * Math.PI * i) / seatCount - Math.PI / 2;
    const cx = radius + seatRadius * Math.cos(angle);
    const cy = radius + seatRadius * Math.sin(angle);
    positions.push({ x: cx - SEAT_SIZE / 2, y: cy - SEAT_SIZE / 2 });
  }
  return positions;
}

// ── Main component ───────────────────────────────────────────────────

export default function SeatingTableCard({ table, seatUnitMap, onEdit, onDelete, onRemoveGuest }) {
  const shape = table.shape || 'rectangle';
  const capacity = table.seat_count || 8;

  // Table dimensions
  let tableW, tableH, canvasW, canvasH, seatPositions;
  const pad = SEAT_SIZE + GAP + 6;

  if (shape === 'circle') {
    const radius = Math.max(50, Math.min(90, 30 + capacity * 5));
    const diameter = radius * 2;
    tableW = diameter;
    tableH = diameter;
    seatPositions = getCircleSeatPositions(capacity, radius);
    canvasW = diameter + (SEAT_SIZE + GAP) * 2 + 20;
    canvasH = canvasW;
  } else if (shape === 'square') {
    const size = Math.max(100, Math.min(160, 60 + capacity * 8));
    tableW = size; tableH = size;
    seatPositions = getSquareSeatPositions(capacity, size);
    canvasW = size + pad * 2;
    canvasH = size + pad * 2;
  } else {
    // rectangle
    tableW = Math.max(150, Math.min(220, 100 + capacity * 8));
    tableH = 90;
    seatPositions = getRectSeatPositions(capacity, tableW, tableH);
    canvasW = tableW + pad * 2;
    canvasH = tableH + pad * 2;
  }

  const offsetX = pad;
  const offsetY = shape === 'circle' ? (SEAT_SIZE + GAP + 10) : pad;

  const filledSeats = (table.seats || []).filter(s => s.unit_id);
  const occupancy = filledSeats.length;

  return (
    <div className="inline-flex flex-col items-center">
      <div style={{ position: 'relative', width: canvasW, height: canvasH }}>
        {/* Table surface */}
        <div
          className="absolute bg-amber-50 border-2 border-amber-200 shadow-md flex flex-col items-center justify-center"
          style={{
            left: offsetX,
            top: offsetY,
            width: tableW,
            height: tableH,
            borderRadius: shape === 'circle' ? '50%' : shape === 'square' ? 12 : 16,
          }}
        >
          <div className="text-xs font-bold text-gray-700 text-center px-2 leading-tight">{table.name}</div>
          <div className={`text-[10px] mt-0.5 font-semibold ${occupancy >= capacity ? 'text-rose-500' : 'text-gray-400'}`}>
            {occupancy}/{capacity}
          </div>
          {/* Edit/Delete */}
          <div className="absolute top-1 right-1 flex gap-0.5">
            <button onClick={onEdit} className="p-1 rounded hover:bg-amber-100 text-gray-400 hover:text-gray-600 transition-colors">
              <Pencil className="w-3 h-3" />
            </button>
            <button onClick={onDelete} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Seats */}
        {seatPositions.map((pos, seatIdx) => {
          const seatData = (table.seats || []).find(s => s.seat_index === seatIdx);
          const unit = seatData?.unit_id ? seatUnitMap[seatData.unit_id] : null;
          const droppableId = `seat:${table.id}:${seatIdx}`;
          const dot = STATUS_DOT[unit?.status] || 'bg-gray-300';

          return (
            <Droppable key={droppableId} droppableId={droppableId} isDropDisabled={!!unit}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  style={{
                    position: 'absolute',
                    left: offsetX + pos.x,
                    top: offsetY + pos.y,
                    width: SEAT_SIZE,
                    height: SEAT_SIZE,
                  }}
                  className={`rounded-full flex items-center justify-center border-2 transition-all z-10
                    ${unit
                      ? 'border-transparent'
                      : snapshot.isDraggingOver
                        ? 'border-rose-400 bg-rose-100 scale-110'
                        : 'border-gray-300 bg-white hover:border-rose-300'
                    }`}
                  title={unit ? unit.label : `מושב ${seatIdx + 1}`}
                >
                  {unit ? (
                    <div className={`w-full h-full rounded-full ${dot} flex items-center justify-center group relative`}>
                      <span className="text-white text-[8px] font-bold leading-none px-0.5 text-center truncate max-w-[22px]">
                        {(unit.label || '?').charAt(0)}
                      </span>
                      <button
                        onClick={() => onRemoveGuest(table.id, seatIdx)}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full items-center justify-center hidden group-hover:flex shadow-sm z-20"
                      >
                        <X className="w-2.5 h-2.5 text-white" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-3 h-0.5 bg-gray-300 rounded" />
                  )}
                  <div className="hidden">{provided.placeholder}</div>
                </div>
              )}
            </Droppable>
          );
        })}
      </div>

      {/* Name tooltip strip */}
      {filledSeats.length > 0 && (
        <div className="text-[10px] text-gray-400 text-center max-w-[200px] truncate -mt-1">
          {filledSeats.slice(0, 3).map(s => seatUnitMap[s.unit_id]?.label || '').filter(Boolean).join(', ')}
          {filledSeats.length > 3 && ` +${filledSeats.length - 3}`}
        </div>
      )}
    </div>
  );
}