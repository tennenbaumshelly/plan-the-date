import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, CheckCircle2, Circle, Clock, Heart, User, Users, Sparkles } from 'lucide-react';
import AddEditTaskDialog from '@/components/tasks/AddEditTaskDialog';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';
import { useAuth } from '@/lib/AuthContext';

const openAssistant = (prompt) => window.dispatchEvent(new CustomEvent('open-assistant', { detail: { prompt } }));

const statusConfig = {
  todo: { label: 'לביצוע', color: 'bg-gray-100 text-gray-600', Icon: Circle },
  in_progress: { label: 'בתהליך', color: 'bg-amber-100 text-amber-600', Icon: Clock },
  completed: { label: 'הושלם', color: 'bg-emerald-100 text-emerald-700', Icon: CheckCircle2 },
};

const RolePill = ({ role }) => {
  if (!role || role === 'unassigned') return null;
  const cfg = {
    bride:  { label: 'כלה',    bg: 'bg-pink-100',   text: 'text-pink-600',   icon: Heart },
    groom:  { label: 'חתן',    bg: 'bg-blue-100',   text: 'text-blue-600',   icon: User  },
    both:   { label: 'שניהם', bg: 'bg-violet-100', text: 'text-violet-700', icon: Users },
  }[role];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <Icon className="w-2.5 h-2.5" strokeWidth={2} /> {cfg.label}
    </span>
  );
};

function TaskScoreboard({ tasks }) {
  const brideTotal = tasks.filter(t => t.assigned_role === 'bride').length;
  const groomTotal = tasks.filter(t => t.assigned_role === 'groom').length;
  const brideCompleted = tasks.filter(t => t.assigned_role === 'bride' && t.status === 'completed').length;
  const groomCompleted = tasks.filter(t => t.assigned_role === 'groom' && t.status === 'completed').length;

  if (brideTotal === 0 && groomTotal === 0) return null;

  const isLeading = brideCompleted !== groomCompleted
    ? (brideCompleted > groomCompleted ? 'bride' : 'groom')
    : 'tie';

  return (
    <div className="bg-white rounded-xl border border-rose-100 shadow-sm px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-shrink-0">
          <span className="w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-2.5 h-2.5 text-white"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
          </span>
          {isLeading === 'tie' ? 'שוויון' : isLeading === 'bride' ? 'כלה בהובלה' : 'חתן בהובלה'}
        </div>
        <div className="flex gap-3 flex-1">
          {[
            { role: 'bride', icon: <Heart className="w-3.5 h-3.5 text-pink-400 fill-pink-200" />, label: 'כלה', completed: brideCompleted, total: brideTotal, bar: 'bg-pink-400', track: 'bg-pink-100' },
            { role: 'groom', icon: <User className="w-3.5 h-3.5 text-blue-400" />, label: 'חתן', completed: groomCompleted, total: groomTotal, bar: 'bg-blue-400', track: 'bg-blue-100' },
          ].map(({ role, icon, label, completed, total, bar, track }) => (
            <div key={role} className="flex-1 flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1 flex-shrink-0">
                {icon}
                <span className="text-xs font-medium text-gray-600">{label}</span>
                {isLeading === role && <span className="text-xs text-yellow-500">★</span>}
              </div>
              <div className={`flex-1 h-1.5 ${track} rounded-full overflow-hidden`}>
                <div className={`h-full ${bar} rounded-full transition-all`}
                  style={{ width: total > 0 ? `${(completed / total) * 100}%` : '0%' }} />
              </div>
              <span className="text-xs font-semibold text-gray-700 flex-shrink-0">{completed}/{total}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Tasks() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedTasks, setExpandedTasks] = useState({});
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { user } = useAuth();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', user?.email],
    queryFn: () => base44.entities.Task.filter({ created_by: user.email }, { sort: '-created_date', limit: 200 }).then(r => r.items),
    enabled: !!user,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['tasks'] });

  const rawFiltered = statusFilter === 'all' ? tasks : tasks.filter(t => t.status === statusFilter);
  // Completed tasks go to the bottom
  const filtered = [
    ...rawFiltered.filter(t => t.status !== 'completed'),
    ...rawFiltered.filter(t => t.status === 'completed'),
  ];

  const handleDelete = async (task) => {
    if (!confirm(`למחוק את "${task.title}"?`)) return;
    await base44.entities.Task.delete(task.id);
    refresh();
    toast({ title: 'המשימה נמחקה' });
  };

  const handleToggleComplete = async (task) => {
    const newStatus = task.status === 'completed' ? 'todo' : 'completed';
    await base44.entities.Task.update(task.id, { status: newStatus });
    refresh();
  };

  const handleToggleSubtask = async (task, subtaskId) => {
    const updatedSubtasks = (task.subtasks || []).map(s =>
      s.id === subtaskId ? { ...s, status: s.status === 'completed' ? 'todo' : 'completed' } : s
    );
    const allDone = updatedSubtasks.every(s => s.status === 'completed');
    await base44.entities.Task.update(task.id, {
      subtasks: updatedSubtasks,
      ...(allDone && task.status !== 'completed' ? { status: 'completed' } : {}),
    });
    refresh();
  };

  const toggleExpand = (taskId) => setExpandedTasks(prev => ({ ...prev, [taskId]: !prev[taskId] }));

  const isOverdue = (task) =>
    task.status !== 'completed' && task.due_date && new Date(task.due_date) < new Date();

  const doneCount = tasks.filter(t => t.status === 'completed').length;
  const openCount = tasks.length - doneCount;
  const overdueCount = tasks.filter(isOverdue).length;
  const filterBtns = [
    { key: 'all', label: 'הכל', count: tasks.length },
    { key: 'todo', label: 'לביצוע', count: tasks.filter(t => t.status === 'todo' || !t.status).length },
    { key: 'in_progress', label: 'בתהליך', count: tasks.filter(t => t.status === 'in_progress').length },
    { key: 'completed', label: 'הושלמו', count: doneCount },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">משימות</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {tasks.length === 0 ? 'כל מה שצריך לעשות עד החתונה, במקום אחד.' : <>
              {openCount} פתוחות · <span className="text-emerald-600 font-medium">{doneCount} הושלמו</span>
              {overdueCount > 0 && <> · <span className="text-rose-600 font-medium">{overdueCount} באיחור</span></>}
            </>}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => openAssistant('תבנה לי רשימת משימות לחתונה לפי התאריך שלנו')}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-violet-200 bg-violet-50 text-violet-700 text-sm font-medium hover:bg-violet-100">
            <Sparkles className="w-4 h-4" /> רשימה מהעוזר
          </button>
          <button onClick={() => { setEditing(null); setDialogOpen(true); }}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium shadow-sm">
            <Plus className="w-4 h-4" /> משימה חדשה
          </button>
        </div>
      </header>

      {tasks.length > 0 && (
        <div className="bg-white rounded-2xl border border-rose-100 shadow-sm p-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-700 font-medium">התקדמות</span>
            <span className="text-gray-500">{doneCount} מתוך {tasks.length}</span>
          </div>
          <div className="h-2.5 rounded-full bg-rose-100 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-l from-rose-500 to-pink-400 transition-all" style={{ width: `${tasks.length ? (doneCount / tasks.length) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      <TaskScoreboard tasks={tasks} />

      {/* Filter chips */}
      {tasks.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {filterBtns.map(({ key, label, count }) => {
            const on = statusFilter === key;
            return (
              <button key={key} onClick={() => setStatusFilter(key)} aria-pressed={on}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm border transition-colors ${
                  on ? 'bg-rose-600 border-rose-600 text-white font-medium' : 'bg-white border-rose-200 text-gray-700 hover:bg-rose-50'}`}>
                {label} · {count}
              </button>
            );
          })}
        </div>
      )}

      <main className="space-y-5">
        {/* Task List */}
        {isLoading ? (
          <div className="flex justify-center py-10">
            <div className="w-7 h-7 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-2xl border border-rose-100">
            <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6 text-rose-400" />
            </div>
            {tasks.length === 0 ? (
              <>
                <p className="text-gray-800 font-medium">עוד אין משימות</p>
                <p className="text-gray-500 text-sm mt-1">הוסיפו משימה ראשונה, או בקשו מהעוזר החכם לבנות לכם רשימה מלאה.</p>
                <div className="flex justify-center gap-2 mt-4">
                  <button onClick={() => { setEditing(null); setDialogOpen(true); }} className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-rose-600 text-white text-sm"><Plus className="w-4 h-4" /> משימה חדשה</button>
                  <button onClick={() => openAssistant('תבנה לי רשימת משימות לחתונה לפי התאריך שלנו')} className="inline-flex items-center gap-2 h-9 px-4 rounded-xl border border-violet-200 bg-violet-50 text-violet-700 text-sm"><Sparkles className="w-4 h-4" /> רשימה מהעוזר</button>
                </div>
              </>
            ) : <p className="text-gray-500 text-sm">אין משימות בסינון הזה</p>}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(task => {
              const sc = statusConfig[task.status] || statusConfig.todo;
              const StatusIcon = sc.Icon;
              const overdue = isOverdue(task);
              const isCompleted = task.status === 'completed';
              const isExpanded = expandedTasks[task.id];
              const hasSubtasks = task.subtasks?.length > 0;
              return (
                <div key={task.id} className={`rounded-xl border shadow-sm transition-all ${
                  isCompleted ? 'bg-emerald-50 border-emerald-200' : overdue ? 'bg-white border-rose-300' : 'bg-white border-rose-100'
                }`}>
                  <div className={`p-4 flex items-start gap-3 ${ hasSubtasks ? 'cursor-pointer hover:bg-opacity-80' : '' }`}
                    onClick={hasSubtasks ? () => toggleExpand(task.id) : undefined}>
                    <button onClick={e => { e.stopPropagation(); handleToggleComplete(task); }} className="mt-0.5 flex-shrink-0">
                      <StatusIcon className={`w-5 h-5 transition-colors ${isCompleted ? 'text-emerald-500' : 'text-gray-300 hover:text-gray-400'}`} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-medium ${isCompleted ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                          {task.title}
                        </span>
                        <Badge className={`${sc.color} border-0 text-xs`}>{sc.label}</Badge>
                        {overdue && <Badge className="bg-red-100 text-red-600 border-0 text-xs">באיחור</Badge>}
                        {hasSubtasks && (
                          <span className="text-xs text-gray-400">
                            {isExpanded ? '▲' : '▼'} {task.subtasks.filter(s => s.status === 'completed').length}/{task.subtasks.length}
                          </span>
                        )}
                      </div>
                      {task.description && <p className="text-sm text-gray-500 mt-0.5">{task.description}</p>}
                      {hasSubtasks && !isExpanded && (() => {
                        const done = task.subtasks.filter(s => s.status === 'completed').length;
                        const total = task.subtasks.length;
                        const pct = Math.round((done / total) * 100);
                        return (
                          <div className="mt-2 space-y-1">
                            <div className="h-1.5 bg-rose-100 rounded-full overflow-hidden">
                              <div className="h-full bg-rose-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })()}
                      <div className="flex gap-3 mt-1 text-xs text-gray-400 flex-wrap items-center">
                        <RolePill role={task.assigned_role} />
                        {task.assigned_to && !task.assigned_role && <span>אחראי/ת: {task.assigned_to}</span>}
                        {task.due_date && (
                          <span className={overdue ? 'text-red-500 font-medium' : ''}>
                            יעד: {format(new Date(task.due_date), 'dd/MM/yyyy')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" onClick={() => { setEditing(task); setDialogOpen(true); }}
                        className="h-7 w-7 text-gray-400 hover:bg-gray-50">
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(task)}
                        className="h-7 w-7 text-red-400 hover:bg-red-50">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  {/* Expanded subtasks */}
                  {hasSubtasks && isExpanded && (
                    <div className="border-t border-rose-100 px-4 pb-3 pt-2 space-y-1.5">
                      {task.subtasks.map(sub => {
                        const subDone = sub.status === 'completed';
                        return (
                          <div key={sub.id} className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                            subDone ? 'bg-emerald-100 text-emerald-700' : 'bg-white border border-rose-100 text-gray-700'
                          }`}>
                            <button onClick={() => handleToggleSubtask(task, sub.id)} className="flex-shrink-0">
                              {subDone
                                ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                : <Circle className="w-4 h-4 text-gray-300 hover:text-gray-400" />}
                            </button>
                            <span className={`flex-1 ${subDone ? 'line-through' : ''}`}>{sub.title}</span>
                            {sub.assigned_role && <RolePill role={sub.assigned_role} />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <AddEditTaskDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        task={editing}
        onSaved={() => { setDialogOpen(false); refresh(); }}
      />
    </div>
  );
}