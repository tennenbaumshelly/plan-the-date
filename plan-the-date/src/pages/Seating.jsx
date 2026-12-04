import { useState, useMemo, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { Button } from '@/components/ui/button';
import { Plus, RefreshCw, Users, Save, FolderOpen, FilePlus, ChevronDown } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import GuestListPanel from '@/components/seating/GuestListPanel';
import SeatingTableCard from '@/components/seating/SeatingTableCard';
import TableConfigDialog from '@/components/seating/TableConfigDialog';
import SavePlanDialog from '@/components/seating/SavePlanDialog';
import LoadPlanDialog from '@/components/seating/LoadPlanDialog';

// Generate seat units from guests based on scenario
export function generateSeatUnits(guests, scenario) {
  const units = [];
  for (const guest of guests) {
    // Confirmed scenario: only confirmed guests
    if (scenario === 'confirmed' && guest.status !== 'confirmed') continue;

    let count = 0;
    if (scenario === 'minimum') count = guest.min_invited_count || 1;
    else if (scenario === 'maximum') count = guest.max_invited_count || guest.min_invited_count || 1;
    else if (scenario === 'confirmed') count = guest.confirmed_count || 0;

    if (count <= 0) continue;

    for (let i = 0; i < count; i++) {
      units.push({
        id: `${guest.id}:${i}`,
        guest_id: guest.id,
        guest_name: guest.invite_name || guest.contact_name || '',
        index: i,
        total: count,
        status: guest.status,
        top_group: guest.top_group,
        label: count === 1
          ? (guest.invite_name || guest.contact_name || '')
          : `${guest.invite_name || guest.contact_name || ''} ${i + 1}/${count}`,
      });
    }
  }
  return units;
}

const SCENARIO_LABELS = {
  minimum: 'מינימום',
  maximum: 'מקסימום',
  confirmed: 'מאושרים',
};

export default function Seating() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activePlanId, setActivePlanId] = useState(null);
  const [scenario, setScenario] = useState('confirmed');
  const [tableDialog, setTableDialog] = useState(null);
  const [editingTable, setEditingTable] = useState(null);
  const [savePlanOpen, setSavePlanOpen] = useState(false);
  const [loadPlanOpen, setLoadPlanOpen] = useState(false);

  const { data: guests = [] } = useQuery({
    queryKey: ['guests', user?.email],
    queryFn: () => base44.entities.Guests.filter({ created_by: user.email }, { sort: '-created_date', limit: 1000 }).then(r => r.items),
    enabled: !!user,
  });

  const { data: plans = [] } = useQuery({
    queryKey: ['seatingPlans', user?.email],
    queryFn: () => base44.entities.SeatingPlan.filter({ created_by: user.email }, { sort: '-created_date', limit: 50 }).then(r => r.items),
    enabled: !!user,
  });

  const { data: allTables = [], isLoading: tablesLoading } = useQuery({
    queryKey: ['seatingTables', user?.email],
    queryFn: () => base44.entities.SeatingTable.filter({ created_by: user.email }, { sort: 'created_date', limit: 500 }).then(r => r.items),
    enabled: !!user,
  });

  const activePlan = plans.find(p => p.id === activePlanId) || null;

  // Tables belonging to active plan (or unassigned tables if no plan selected)
  const tables = useMemo(() => {
    if (!activePlanId) return allTables.filter(t => !t.plan_id);
    return allTables.filter(t => t.plan_id === activePlanId);
  }, [allTables, activePlanId]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['seatingTables'] });
    queryClient.invalidateQueries({ queryKey: ['seatingPlans'] });
  };

  // Generate seat units based on scenario
  const seatUnits = useMemo(() => generateSeatUnits(guests, scenario), [guests, scenario]);
  const seatUnitMap = useMemo(() => Object.fromEntries(seatUnits.map(u => [u.id, u])), [seatUnits]);

  // Build set of all assigned unit IDs
  const assignedUnitIds = useMemo(() => {
    const ids = new Set();
    tables.forEach(t => (t.seats || []).forEach(s => s.unit_id && ids.add(s.unit_id)));
    return ids;
  }, [tables]);

  const handleDragEnd = useCallback(async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;

    // Dragging back to the guest panel = unassign
    if (destination.droppableId === 'guest-panel') {
      // Find which table/seat has this unit
      for (const table of tables) {
        const seat = (table.seats || []).find(s => s.unit_id === draggableId);
        if (seat) {
          const newSeats = table.seats.filter(s => s.unit_id !== draggableId);
          await base44.entities.SeatingTable.update(table.id, { seats: newSeats });
          refresh();
          return;
        }
      }
      return;
    }

    if (!destination.droppableId.startsWith('seat:')) return;
    if (destination.droppableId === source.droppableId) return;

    const [, tableId, seatIdxStr] = destination.droppableId.split(':');
    const seatIndex = parseInt(seatIdxStr);
    const unitId = draggableId;

    if (assignedUnitIds.has(unitId)) {
      toast({ title: 'יחידת מושב זו כבר שובצה', variant: 'destructive' });
      return;
    }

    const table = tables.find(t => t.id === tableId);
    if (!table) return;

    const existing = (table.seats || []).find(s => s.seat_index === seatIndex);
    if (existing?.unit_id) return;

    const unit = seatUnitMap[unitId];
    const newSeats = [
      ...(table.seats || []).filter(s => s.seat_index !== seatIndex),
      { seat_index: seatIndex, unit_id: unitId, guest_id: unit?.guest_id || '', guest_name: unit?.label || '' },
    ];

    await base44.entities.SeatingTable.update(tableId, { seats: newSeats });
    refresh();
  }, [tables, seatUnitMap, assignedUnitIds, toast]);

  const handleRemoveGuest = async (tableId, seatIndex) => {
    const table = tables.find(t => t.id === tableId);
    if (!table) return;
    const newSeats = (table.seats || []).filter(s => s.seat_index !== seatIndex);
    await base44.entities.SeatingTable.update(tableId, { seats: newSeats });
    refresh();
  };

  const handleCreateTable = async ({ name, seat_count, shape }) => {
    if (editingTable) {
      const newSeats = (editingTable.seats || []).filter(s => s.seat_index < seat_count);
      await base44.entities.SeatingTable.update(editingTable.id, { name, seat_count, shape, seats: newSeats });
    } else {
      await base44.entities.SeatingTable.create({ name, seat_count, shape, seats: [], plan_id: activePlanId || '' });
    }
    setTableDialog(null);
    setEditingTable(null);
    refresh();
  };

  const handleDeleteTable = async (table) => {
    if (!confirm(`למחוק את "${table.name}"?`)) return;
    await base44.entities.SeatingTable.delete(table.id);
    refresh();
  };

  const handleSavePlan = async ({ name }) => {
    let planId = activePlanId;
    if (!planId) {
      const plan = await base44.entities.SeatingPlan.create({ name, scenario });
      planId = plan.id;
      // Assign all current unassigned tables to this plan
      for (const t of tables) {
        if (!t.plan_id) await base44.entities.SeatingTable.update(t.id, { plan_id: planId });
      }
      setActivePlanId(planId);
    } else {
      await base44.entities.SeatingPlan.update(planId, { name, scenario });
    }
    setSavePlanOpen(false);
    refresh();
    toast({ title: 'תוכנית הושבה נשמרה' });
  };

  const handleNewPlan = async () => {
    if (!confirm('להתחיל תוכנית חדשה? שולחנות הנוכחיים לא יימחקו.')) return;
    setActivePlanId(null);
  };

  const handleLoadPlan = async (plan) => {
    setActivePlanId(plan.id);
    setScenario(plan.scenario || 'confirmed');
    setLoadPlanOpen(false);
    refresh();
  };

  const totalSeats = tables.reduce((s, t) => s + (t.seat_count || 0), 0);
  const filledSeats = assignedUnitIds.size;
  const totalUnits = seatUnits.length;

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="min-h-screen flex flex-col bg-stone-50/60" dir="rtl">
        {/* Header */}
        <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-20">
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-lg font-semibold text-gray-800">סידור הושבה</h1>
              {activePlan && (
                <span className="text-xs bg-rose-50 text-rose-600 border border-rose-200 rounded-full px-2.5 py-0.5 font-medium">
                  {activePlan.name}
                </span>
              )}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-100 rounded-full px-3 py-1">
                <Users className="w-3.5 h-3.5" />
                <span>{filledSeats}/{totalSeats} מושבים · {totalUnits} יחידות</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {/* Scenario switcher */}
              <div className="flex border border-gray-200 rounded-lg overflow-hidden text-xs">
                {(['minimum', 'maximum', 'confirmed']).map(s => (
                  <button key={s} onClick={() => setScenario(s)}
                    className={`px-2.5 py-1.5 font-medium transition-colors ${scenario === s ? 'bg-gray-800 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                    {SCENARIO_LABELS[s]}
                  </button>
                ))}
              </div>

              <Button variant="outline" size="sm" onClick={() => setLoadPlanOpen(true)} className="border-gray-200 text-gray-500 hover:bg-gray-50">
                <FolderOpen className="w-4 h-4 ml-1" /> פתח
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSavePlanOpen(true)} className="border-gray-200 text-gray-500 hover:bg-gray-50">
                <Save className="w-4 h-4 ml-1" /> שמור
              </Button>
              <Button variant="outline" size="sm" onClick={handleNewPlan} className="border-gray-200 text-gray-500 hover:bg-gray-50">
                <FilePlus className="w-4 h-4 ml-1" /> חדש
              </Button>
              <Button variant="outline" size="sm" onClick={refresh} className="border-gray-200 text-gray-500 hover:bg-gray-50">
                <RefreshCw className="w-4 h-4" />
              </Button>
              <Button size="sm" onClick={() => { setEditingTable(null); setTableDialog('new'); }}
                className="bg-rose-500 hover:bg-rose-600 text-white">
                <Plus className="w-4 h-4 ml-1" /> הוסף שולחן
              </Button>
            </div>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 65px)' }}>
          {/* Guest side panel */}
          <Droppable droppableId="guest-panel" isDropDisabled={false}>
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="flex-shrink-0 h-full overflow-y-auto">
                <GuestListPanel
                  seatUnits={seatUnits}
                  assignedUnitIds={assignedUnitIds}
                  scenario={scenario}
                />
                <div className="hidden">{provided.placeholder}</div>
              </div>
            )}
          </Droppable>

          {/* Main seating area */}
          <div className="flex-1 overflow-auto p-6">
            {tablesLoading ? (
              <div className="flex justify-center py-20">
                <div className="w-8 h-8 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin" />
              </div>
            ) : tables.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-20 text-center">
                <div className="w-20 h-20 bg-rose-50 rounded-2xl flex items-center justify-center mb-4 border border-rose-100">
                  <Users className="w-10 h-10 text-rose-400" />
                </div>
                <h2 className="text-lg font-semibold text-gray-700 mb-2">אין שולחנות עדיין</h2>
                <p className="text-sm text-gray-400 mb-5">צור שולחנות ואז גרור אורחים מהרשימה הצידית</p>
                <Button onClick={() => { setEditingTable(null); setTableDialog('new'); }}
                  className="bg-rose-500 hover:bg-rose-600 text-white">
                  <Plus className="w-4 h-4 ml-1" /> הוסף שולחן ראשון
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-start gap-8">
                {tables.map(table => (
                  <SeatingTableCard
                    key={table.id}
                    table={table}
                    seatUnitMap={seatUnitMap}
                    onEdit={() => { setEditingTable(table); setTableDialog('edit'); }}
                    onDelete={() => handleDeleteTable(table)}
                    onRemoveGuest={handleRemoveGuest}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <TableConfigDialog
        open={!!tableDialog}
        onClose={() => { setTableDialog(null); setEditingTable(null); }}
        table={editingTable}
        onSave={handleCreateTable}
      />
      <SavePlanDialog
        open={savePlanOpen}
        onClose={() => setSavePlanOpen(false)}
        plan={activePlan}
        onSave={handleSavePlan}
      />
      <LoadPlanDialog
        open={loadPlanOpen}
        onClose={() => setLoadPlanOpen(false)}
        plans={plans}
        activePlanId={activePlanId}
        onLoad={handleLoadPlan}
      />
    </DragDropContext>
  );
}