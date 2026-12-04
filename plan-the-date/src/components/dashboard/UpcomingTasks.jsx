import { format, isPast } from 'date-fns';
import { Link } from 'react-router-dom';
import { Calendar, ChevronLeft } from 'lucide-react';

const roleIcon = { bride: '👰', groom: '🤵', both: '👫', unassigned: '' };

export default function UpcomingTasks({ tasks }) {
  const upcoming = tasks
    .filter(t => t.status !== 'completed')
    .sort((a, b) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(a.due_date) - new Date(b.due_date);
    })
    .slice(0, 5);

  return (
    <div className="bg-white rounded-2xl border border-purple-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-700">משימות קרובות</h3>
        <Link to="/Tasks" className="text-xs text-purple-500 hover:underline flex items-center gap-0.5">
          הכל <ChevronLeft className="w-3 h-3" />
        </Link>
      </div>
      {upcoming.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-4">אין משימות פתוחות 🎉</p>
      ) : (
        <div className="space-y-2">
          {upcoming.map(task => {
            const overdue = task.due_date && isPast(new Date(task.due_date));
            return (
              <div key={task.id} className={`flex items-center gap-3 p-2.5 rounded-xl border ${overdue ? 'border-red-100 bg-red-50' : 'border-gray-100 bg-gray-50'}`}>
                <span className="text-lg flex-shrink-0">{roleIcon[task.assigned_role] || '📋'}</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${overdue ? 'text-red-700' : 'text-gray-700'}`}>
                    {task.title}
                  </p>
                  {task.due_date && (
                    <div className="flex items-center gap-1 mt-0.5">
                      <Calendar className={`w-3 h-3 ${overdue ? 'text-red-400' : 'text-gray-400'}`} />
                      <span className={`text-xs ${overdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                        {format(new Date(task.due_date), 'dd/MM/yyyy')}
                        {overdue && ' — באיחור!'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}