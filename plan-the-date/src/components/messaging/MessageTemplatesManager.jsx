import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { Save, RotateCcw } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { reportError } from '@/lib/reportError';

const DEFAULT_TEMPLATES = {
  save_the_date:   `שלום [invite_name]! 💍\nשמרו את התאריך!\n[couple_names] מתחתנים ב-[event_date]\nמקום: [event_location]\nנשמח לראותכם! 🎉`,
  rsvp_invitation: `[invite_name], שלום!\n\nנשמח מאוד לחגוג איתכם בחתונה שלנו 💍\nנשמח לאישור הגעה.\n\nאנא ענה/י:\n*1* ✅ מגיעים\n*2* ❌ לא מגיעים`,
  reminder:        `שלום [invite_name]! 🌸\nתזכורת – החתונה של [couple_names] מתקרבת!\n📅 [event_date]\n📍 [event_location]\nמחכים לכם! ❤️`,
  wedding_update:  `שלום [invite_name]!\nעדכון חשוב לגבי החתונה של [couple_names].\n📅 [event_date]\n📍 [event_location]\nלפרטים נוספים צרו קשר.`,
  thank_you:       `שלום [invite_name]! 💕\nתודה רבה שהיית איתנו ביום המיוחד שלנו!\nזה אומר לנו הכל ❤️\n[couple_names]`,
};

const MSG_TYPES = [
  { value: 'save_the_date',   icon: '💌', label: 'Save The Date' },
  { value: 'rsvp_invitation', icon: '📩', label: 'הזמנה לאישור הגעה' },
  { value: 'reminder',        icon: '🔔', label: 'תזכורת' },
  { value: 'wedding_update',  icon: '📢', label: 'עדכון' },
  { value: 'thank_you',       icon: '💕', label: 'תודה' },
];

const VARS = ['[invite_name]', '[event_date]', '[event_location]', '[couple_names]'];

export default function MessageTemplatesManager() {
  const [selected, setSelected] = useState('rsvp_invitation');
  const [editText, setEditText] = useState(null); // null = not dirty
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: savedTemplates = [] } = useQuery({
    queryKey: ['message-templates', user?.email],
    queryFn: () => base44.entities.MessageTemplate.filter({ created_by: user.email }),
    enabled: !!user,
  });

  const getSaved = (type) => savedTemplates.find(t => t.message_type === type);
  const getCurrentText = (type) => {
    if (type === selected && editText !== null) return editText;
    return getSaved(type)?.template_text ?? DEFAULT_TEMPLATES[type] ?? '';
  };

  const handleSelect = (type) => {
    setSelected(type);
    setEditText(null);
  };

  const handleChange = (val) => setEditText(val);

  const handleSave = async () => {
    if (editText === null) return;
    setSaving(true);
    try {
    const existing = getSaved(selected);
    if (existing) {
      await base44.entities.MessageTemplate.update(existing.id, { template_text: editText });
    } else {
      await base44.entities.MessageTemplate.create({ message_type: selected, template_text: editText });
    }
    setSaving(false);
    setEditText(null);
    queryClient.invalidateQueries({ queryKey: ['message-templates'] });
    toast({ title: 'התבנית נשמרה!' });
    } catch (err) {
      reportError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const existing = getSaved(selected);
    if (existing) {
      await base44.entities.MessageTemplate.delete(existing.id);
      queryClient.invalidateQueries({ queryKey: ['message-templates'] });
    }
    setEditText(null);
    toast({ title: 'התבנית אופסה לברירת המחדל' });
  };

  const displayText = getCurrentText(selected);
  const isModified = editText !== null;
  const isCustomized = !!getSaved(selected);

  return (
    <div dir="rtl">
      {/* Type tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {MSG_TYPES.map(mt => (
          <button key={mt.value} onClick={() => handleSelect(mt.value)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border
              ${selected === mt.value ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-gray-600 border-gray-200 hover:border-rose-300'}`}>
            <span>{mt.icon}</span>
            <span>{mt.label}</span>
            {savedTemplates.find(t => t.message_type === mt.value) && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" title="מותאם אישית" />
            )}
          </button>
        ))}
      </div>

      {/* Editor */}
      <div className="space-y-3">
        {selected === 'rsvp_invitation' && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-800">
            ⚠️ הודעת RSVP חייבת לכלול את ההוראות: <strong>*1* מגיעים / *2* לא מגיעים</strong> — אחרת הבוט לא יוכל לעבד תשובות
          </div>
        )}

        {/* Variable chips */}
        <div>
          <p className="text-xs text-gray-400 mb-1.5">הוסף משתנה לטקסט:</p>
          <div className="flex flex-wrap gap-1.5">
            {VARS.map(v => (
              <button key={v}
                onClick={() => setEditText((displayText) + v)}
                className="px-2 py-1 text-xs bg-blue-50 text-blue-600 rounded border border-blue-200 hover:bg-blue-100 font-mono">
                {v}
              </button>
            ))}
          </div>
        </div>

        <Textarea
          value={displayText}
          onChange={e => handleChange(e.target.value)}
          className="min-h-[160px] font-medium text-sm leading-relaxed"
          dir="rtl"
          placeholder="כתוב תבנית הודעה..."
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isCustomized && (
              <Button variant="outline" size="sm" onClick={handleReset} className="text-gray-500 text-xs">
                <RotateCcw className="w-3.5 h-3.5 ml-1" /> אפס לברירת מחדל
              </Button>
            )}
            {!isModified && !isCustomized && (
              <span className="text-xs text-gray-400">ברירת מחדל</span>
            )}
            {isCustomized && !isModified && (
              <span className="text-xs text-blue-500">✓ מותאם אישית</span>
            )}
          </div>
          <Button onClick={handleSave} disabled={!isModified || saving} className="bg-rose-500 hover:bg-rose-600 text-sm">
            <Save className="w-3.5 h-3.5 ml-1" />
            {saving ? 'שומר...' : 'שמור תבנית'}
          </Button>
        </div>
      </div>
    </div>
  );
}