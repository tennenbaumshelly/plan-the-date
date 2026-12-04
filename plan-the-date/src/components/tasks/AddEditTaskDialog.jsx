import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, CheckCircle2, Circle, Clock } from 'lucide-react';
import { reportError } from '@/lib/reportError';

const defaultForm = {
  title: '', description: '', assigned_to: '',
  assigned_role: 'unassigned', due_date: '', status: 'todo', notes: '',
  subtasks: [],
};

const newSubtask = () => ({
  id: Math.random().toString(36).slice(2),
  title: '', status: 'todo', assigned_role: 'unassigned', due_date: '', notes: '',
});

const SUBTASK_STATUS_ICONS = {
  todo: <Circle className="w-4 h-4 text-gray-400" />,
  in_progress: <Clock className="w-4 h-4 text-amber-500" />,
  completed: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
};

export default function AddEditTaskDialog({ open, onClose, task, onSaved }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setForm(task ? {
      title: task.title || '',
      description: task.description || '',
      assigned_to: task.assigned_to || '',
      assigned_role: task.assigned_role || 'unassigned',
      due_date: task.due_date ? task.due_date.slice(0, 10) : '',
      status: task.status || 'todo',
      notes: task.notes || '',
      subtasks: (task.subtasks || []).map(s => ({ ...s, id: s.id || Math.random().toString(36).slice(2) })),
    } : defaultForm);
  }, [task, open]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const addSubtask = () => setForm(f => ({ ...f, subtasks: [...f.subtasks, newSubtask()] }));
  const removeSubtask = (id) => setForm(f => ({ ...f, subtasks: f.subtasks.filter(s => s.id !== id) }));
  const updateSubtask = (id, key, val) =>
    setForm(f => ({ ...f, subtasks: f.subtasks.map(s => s.id === id ? { ...s, [key]: val } : s) }));
  const toggleSubtaskDone = (id) =>
    setForm(f => ({ ...f, subtasks: f.subtasks.map(s => s.id === id ? { ...s, status: s.status === 'completed' ? 'todo' : 'completed' } : s) }));

  const completedCount = form.subtasks.filter(s => s.status === 'completed').length;
  const pct = form.subtasks.length ? Math.round((completedCount / form.subtasks.length) * 100) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {

    // Auto-complete main task if all subtasks done
    let finalStatus = form.status;
    if (form.subtasks.length > 0 && completedCount === form.subtasks.length) {
      finalStatus = 'completed';
    } else if (form.subtasks.length > 0 && completedCount > 0 && finalStatus === 'todo') {
      finalStatus = 'in_progress';
    }

    const data = {
      ...form,
      status: finalStatus,
      due_date: form.due_date || null,
      subtasks: form.subtasks.map(({ id, title, status, assigned_role, due_date, notes }) => ({
        id, title, status, assigned_role, due_date: due_date || null, notes: notes || null,
      })),
    };
    if (task) {
      await base44.entities.Task.update(task.id, data);
    } else {
      await base44.entities.Task.create(data);
    }
    setLoading(false);
    onSaved();
    } catch (err) {
      reportError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{task ? 'עריכת משימה' : 'משימה חדשה'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Main task fields */}
          <div>
            <Label>כותרת *</Label>
            <Input className="mt-1" value={form.title} onChange={e => set('title', e.target.value)}
              required placeholder="כותרת המשימה" />
          </div>
          <div>
            <Label>תיאור</Label>
            <Textarea className="mt-1 h-14" value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>אחראי/ת</Label>
              <Select value={form.assigned_role} onValueChange={v => set('assigned_role', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">לא שויך</SelectItem>
                  <SelectItem value="bride">כלה</SelectItem>
                  <SelectItem value="groom">חתן</SelectItem>
                  <SelectItem value="both">שניהם</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>סטטוס</Label>
              <Select value={form.status} onValueChange={v => set('status', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">לביצוע</SelectItem>
                  <SelectItem value="in_progress">בתהליך</SelectItem>
                  <SelectItem value="completed">הושלם</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>תאריך יעד</Label>
              <Input className="mt-1" type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)} />
            </div>
          </div>
          <div>
            <Label>הערות</Label>
            <Textarea className="mt-1 h-12" value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>

          {/* Subtasks Section */}
          <div className="border border-purple-100 rounded-xl p-4 space-y-3 bg-purple-50/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Label className="text-sm font-semibold text-purple-700">תת-משימות</Label>
                {form.subtasks.length > 0 && (
                  <span className="text-xs text-purple-500 bg-purple-100 px-2 py-0.5 rounded-full">
                    {completedCount}/{form.subtasks.length} הושלמו
                  </span>
                )}
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addSubtask}
                className="h-7 text-xs border-purple-200 text-purple-600 hover:bg-purple-50">
                <Plus className="w-3 h-3 ml-1" /> הוסף
              </Button>
            </div>

            {/* Progress bar */}
            {form.subtasks.length > 0 && (
              <div>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>התקדמות</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 bg-purple-100 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )}

            {form.subtasks.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-2">אין תת-משימות עדיין — לחץ הוסף כדי להתחיל</p>
            )}

            {/* Subtask rows */}
            <div className="space-y-2">
              {form.subtasks.map((s) => (
                <div key={s.id} className="bg-white rounded-lg border border-purple-100 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => toggleSubtaskDone(s.id)} className="flex-shrink-0">
                      {SUBTASK_STATUS_ICONS[s.status]}
                    </button>
                    <Input
                      value={s.title}
                      onChange={e => updateSubtask(s.id, 'title', e.target.value)}
                      placeholder="כותרת תת-משימה..."
                      className={`flex-1 h-8 text-sm ${s.status === 'completed' ? 'line-through text-gray-400' : ''}`}
                    />
                    <button type="button" onClick={() => removeSubtask(s.id)}
                      className="text-red-400 hover:text-red-600 flex-shrink-0 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pl-6">
                    <Select value={s.status} onValueChange={v => updateSubtask(s.id, 'status', v)}>
                      <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todo">לביצוע</SelectItem>
                        <SelectItem value="in_progress">בתהליך</SelectItem>
                        <SelectItem value="completed">הושלם</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={s.assigned_role} onValueChange={v => updateSubtask(s.id, 'assigned_role', v)}>
                      <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">לא שויך</SelectItem>
                        <SelectItem value="bride">כלה</SelectItem>
                        <SelectItem value="groom">חתן</SelectItem>
                        <SelectItem value="both">שניהם</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input type="date" value={s.due_date || ''} onChange={e => updateSubtask(s.id, 'due_date', e.target.value)}
                      className="h-7 text-xs" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>ביטול</Button>
            <Button type="submit" disabled={loading} className="bg-purple-500 hover:bg-purple-600 text-white">
              {loading ? 'שומר...' : task ? 'עדכן' : 'הוסף'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}