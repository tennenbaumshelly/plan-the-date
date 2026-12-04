import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, RefreshCw, Pencil, Trash2, Phone, ArrowLeft, FolderPlus,
  Building2, Camera, Video, Music, Scissors, Sparkles,
  ShoppingBag, Flower2, Car, Package, Utensils, CheckCircle2, FileText } from 'lucide-react';
import AddEditVendorDialog from '@/components/vendors/AddEditVendorDialog';
import AddCategoryDialog from '@/components/vendors/AddCategoryDialog';
import VendorDetailModal from '@/components/vendors/VendorDetailModal';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';

const BUILTIN_CATEGORIES = [
  { value: 'venue',        label: 'אולם',         icon: Building2,  color: 'text-gray-600' },
  { value: 'catering',    label: 'קייטרינג',      icon: Utensils,   color: 'text-gray-600' },
  { value: 'photography', label: 'צלם/ת',         icon: Camera,     color: 'text-gray-600' },
  { value: 'video',       label: 'וידאוגרף',       icon: Video,      color: 'text-gray-600' },
  { value: 'dj',          label: 'DJ',            icon: Music,      color: 'text-gray-600' },
  { value: 'hair',        label: 'תסרוקת',        icon: Scissors,   color: 'text-gray-600' },
  { value: 'makeup',      label: 'איפור',          icon: Sparkles,   color: 'text-gray-600' },
  { value: 'dress',       label: 'שמלה / חליפה',  icon: ShoppingBag, color: 'text-gray-600' },
  { value: 'decor',       label: 'עיצוב',          icon: Flower2,    color: 'text-gray-600' },
  { value: 'flowers',     label: 'פרחים',          icon: Flower2,    color: 'text-gray-600' },
  { value: 'transport',   label: 'הסעות',          icon: Car,        color: 'text-gray-600' },
  { value: 'other',       label: 'אחר',            icon: Package,    color: 'text-gray-600' },
];

const getCategoryStatus = (catVendors) => {
  if (!catVendors.length) return 'none';
  if (catVendors.some(v => v.status === 'contract_signed')) return 'booked';
  if (catVendors.some(v => ['quote_received', 'negotiating'].includes(v.status))) return 'evaluating';
  return 'started';
};

const catStatusStyle = {
  none: { pill: 'bg-gray-100 text-gray-500', label: 'עוד לא התחלנו', iconBg: 'bg-gray-100 text-gray-400' },
  started: { pill: 'bg-amber-50 text-amber-700', label: 'בבדיקה', iconBg: 'bg-amber-50 text-amber-600' },
  evaluating: { pill: 'bg-violet-50 text-violet-700', label: 'הצעת מחיר / מו״מ', iconBg: 'bg-violet-50 text-violet-600' },
  booked: { pill: 'bg-emerald-50 text-emerald-700', label: 'נסגר', iconBg: 'bg-emerald-50 text-emerald-600' },
};

const vendorStatusLabel = {
  not_contacted: 'לא נוצר קשר', contacted: 'נוצר קשר',
  checking_availability: 'בדיקת זמינות', quote_received: 'הצעת מחיר',
  negotiating: 'משא ומתן', contract_signed: 'חוזה נחתם', not_available: 'לא זמין'
};
const vendorStatusColor = {
  not_contacted: 'bg-gray-100 text-gray-500', contacted: 'bg-blue-100 text-blue-600',
  checking_availability: 'bg-amber-100 text-amber-600', quote_received: 'bg-purple-100 text-purple-600',
  negotiating: 'bg-orange-100 text-orange-600', contract_signed: 'bg-emerald-100 text-emerald-700',
  not_available: 'bg-red-100 text-red-500'
};
const priorityLabel = { 1: '🥇 בחירה ראשונה', 2: '🥈 אופציה חלופית', 3: '🥉 אלטרנטיבה' };

// Status priority: active/in-progress first, closed last
const STATUS_PRIORITY = {
  negotiating: 1, quote_received: 2, checking_availability: 3,
  contacted: 4, not_contacted: 5, contract_signed: 6, not_available: 7,
};

export default function Vendors() {
  // selectedCategory is either 'builtin:venue' or 'custom:<id>'
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewingVendor, setViewingVendor] = useState(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { user } = useAuth();

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendors', user?.email],
    queryFn: () => base44.entities.Vendor.filter({ created_by: user.email }, { sort: '-created_date', limit: 200 }).then(r => r.items),
    enabled: !!user,
  });

  const { data: customCategories = [] } = useQuery({
    queryKey: ['vendorCategories', user?.email],
    queryFn: () => base44.entities.VendorCategory.filter({ created_by: user.email }),
    enabled: !!user,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['vendors'] });
    queryClient.invalidateQueries({ queryKey: ['vendorCategories'] });
  };

  const handleDelete = async (v) => {
    if (!confirm(`למחוק את "${v.name}"?`)) return;
    await base44.entities.Vendor.delete(v.id);
    refresh();
    toast({ title: 'הספק נמחק' });
  };

  // Build unified category list: built-ins + custom
  const allCategories = [
    ...BUILTIN_CATEGORIES.map(c => ({ key: `builtin:${c.value}`, ...c, isCustom: false })),
    ...customCategories.map(c => ({
      key: `custom:${c.id}`, value: c.id, label: c.label,
      icon: Package, color: 'text-gray-600', isCustom: true,
    })),
  ];

  // Get vendors for a given category key
  const getVendorsForKey = (key) => {
    if (key.startsWith('builtin:')) {
      const catValue = key.replace('builtin:', '');
      // exclude vendors that belong to a custom category (they set category='other' + custom_category)
      return vendors.filter(v => v.category === catValue && !v.custom_category);
    } else {
      const customId = key.replace('custom:', '');
      return vendors.filter(v => v.custom_category === customId);
    }
  };

  const selectedCatDef = allCategories.find(c => c.key === selectedCategory);
  const categoryVendors = selectedCategory ? getVendorsForKey(selectedCategory) : [];

  // For the dialog defaults
  const defaultCategory = selectedCategory?.startsWith('builtin:') ? selectedCategory.replace('builtin:', '') : 'other';
  const defaultCustomCategory = selectedCategory?.startsWith('custom:') ? selectedCategory.replace('custom:', '') : '';

  // ---- Category Grid ----
  if (!selectedCategory) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {(() => {
          const catStatuses = allCategories.map(cat => getCategoryStatus(getVendorsForKey(cat.key)));
          const booked = catStatuses.filter(st => st === 'booked').length;
          const working = catStatuses.filter(st => st === 'evaluating' || st === 'started').length;
          const open = catStatuses.filter(st => st === 'none').length;
          return (
            <>
              <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">ספקים</h1>
                  <p className="text-gray-500 mt-1 text-sm">
                    <span className="text-emerald-600 font-medium">{booked} נסגרו</span> · {working} בתהליך · {open} עוד פתוחים
                  </p>
                </div>
                <button onClick={() => setAddCatOpen(true)} className="self-start sm:self-auto inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-rose-200 bg-white text-sm text-gray-700 hover:bg-rose-50">
                  <FolderPlus className="w-4 h-4" /> קטגוריה חדשה
                </button>
              </header>
              <p className="text-sm text-gray-500">בחרו קטגוריה כדי להוסיף ספקים, להשוות הצעות ולסמן מי נסגר.</p>
            </>
          );
        })()}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {allCategories.map((cat) => {
            const catVendors = getVendorsForKey(cat.key);
            const status = getCategoryStatus(catVendors);
            const style = catStatusStyle[status];
            const CatIcon = cat.icon;
            const chosen = catVendors.find(v => v.status === 'contract_signed');
            return (
              <button key={cat.key} onClick={() => setSelectedCategory(cat.key)}
                className="bg-white border border-rose-100 rounded-2xl p-4 text-right hover:shadow-md hover:border-rose-200 transition-all flex items-center gap-3">
                <span className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${style.iconBg}`}>
                  <CatIcon className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-gray-900 text-sm">{cat.label}</span>
                  <span className="block text-xs text-gray-500 truncate mt-0.5">
                    {chosen ? `${chosen.name}${chosen.price ? ` · ₪${chosen.price.toLocaleString()}` : ''}` :
                     catVendors.length ? `${catVendors.length} ספקים בבדיקה` : 'הוספת ספק'}
                  </span>
                </span>
                <span className={`text-[11px] rounded-full px-2 py-0.5 whitespace-nowrap ${style.pill}`}>{style.label}</span>
              </button>
            );
          })}
        </div>

        <AddCategoryDialog open={addCatOpen} onClose={() => setAddCatOpen(false)}
          onSaved={() => { setAddCatOpen(false); refresh(); }} />
      </div>
    );
  }

  // ---- Category Detail ----
  const CatIcon = selectedCatDef?.icon || Package;
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedCategory(null)} className="inline-flex items-center gap-1 h-9 px-3 rounded-xl text-sm text-gray-600 hover:bg-rose-50">
            <ArrowLeft className="w-4 h-4 rotate-180" /> כל הספקים
          </button>
          <span className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><CatIcon className="w-5 h-5" strokeWidth={1.8} /></span>
          <h1 className="text-2xl font-bold text-gray-900">{selectedCatDef?.label}</h1>
        </div>
        <button onClick={() => { setEditing(null); setDialogOpen(true); }}
          className="self-start sm:self-auto inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium shadow-sm">
          <Plus className="w-4 h-4" /> הוספת ספק
        </button>
      </header>

      <main>
        {isLoading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-gray-200 border-t-gray-400 rounded-full animate-spin" /></div>
        ) : categoryVendors.length === 0 ? (
          <div className="text-center py-20">
            <CatIcon className={`w-16 h-16 mx-auto mb-4 ${selectedCatDef?.color || 'text-gray-300'}`} strokeWidth={1.2} />
            <p className="text-gray-500 mb-4 text-sm">אין ספקים בקטגוריה זו עדיין</p>
            <Button onClick={() => setDialogOpen(true)} className="bg-rose-600 hover:bg-rose-700 text-white">
              <Plus className="w-4 h-4 ml-1" /> הוסף ספק ראשון
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...categoryVendors]
              .sort((a, b) => {
                const pa = STATUS_PRIORITY[a.status] ?? 99;
                const pb = STATUS_PRIORITY[b.status] ?? 99;
                if (pa !== pb) return pa - pb;
                return (a.priority || 99) - (b.priority || 99);
              })
              .map(v => (
              <div key={v.id} onClick={() => setViewingVendor(v)}
                className={`rounded-xl border p-4 shadow-sm hover:shadow-md transition-all cursor-pointer ${
                  v.status === 'contract_signed' ? 'bg-emerald-50 border-emerald-200 hover:border-emerald-300' :
                  v.status === 'not_available' ? 'bg-gray-50 border-gray-200 hover:border-gray-300' :
                  ['negotiating','quote_received'].includes(v.status) ? 'bg-amber-50/60 border-amber-200 hover:border-amber-300' :
                  ['contacted','checking_availability'].includes(v.status) ? 'bg-stone-50 border-gray-200 hover:border-gray-300' :
                  'bg-white border-rose-100 hover:border-rose-200'
                }`}>
                <div className="flex items-start justify-between mb-1 gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {v.priority > 0 && priorityLabel[v.priority] && (
                      <span className="text-xs font-semibold text-gray-500">{priorityLabel[v.priority]}</span>
                    )}
                    {v.include_in_budget && (
                      <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
                        <CheckCircle2 className="w-3 h-3" /> בתקציב
                      </span>
                    )}
                  </div>
                  <Badge className={`${vendorStatusColor[v.status] || 'bg-gray-100 text-gray-500'} border-0 text-xs flex-shrink-0`}>
                    {vendorStatusLabel[v.status] || v.status}
                  </Badge>
                </div>
                <h3 className="font-semibold text-gray-800 mb-1">{v.name}</h3>
                {v.price != null && (
                  <p className="text-sm font-semibold text-gray-700 mb-1">
                    ₪{v.price.toLocaleString()}
                    {v.price_type === 'per_person' ? ' לאורח' : v.price_type === 'hourly' ? ' לשעה' : ''}
                  </p>
                )}
                {v.description && <p className="text-xs text-gray-500 mb-2 line-clamp-2">{v.description}</p>}
                {(v.contact_name || v.contact_phone) && (
                  <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
                    <Phone className="w-3 h-3" />
                    {v.contact_name}{v.contact_phone && ` • ${v.contact_phone}`}
                  </div>
                )}
                {v.file_urls?.length > 0 && (
                  <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
                    <FileText className="w-3 h-3" />
                    {v.file_urls.length} קבצים מצורפים
                  </div>
                )}
                <div className="flex gap-1 mt-3 pt-2 border-t border-gray-50" onClick={e => e.stopPropagation()}>
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(v); setDialogOpen(true); }}
                    className="h-7 px-2 text-xs text-gray-500 hover:bg-gray-50">
                    <Pencil className="w-3 h-3 ml-1" /> עריכה
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(v)}
                    className="h-7 px-2 text-xs text-red-400 hover:bg-red-50">
                    <Trash2 className="w-3 h-3 ml-1" /> מחיקה
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <AddEditVendorDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        vendor={editing}
        defaultCategory={defaultCategory}
        defaultCustomCategory={defaultCustomCategory}
        categoryVendors={categoryVendors}
        onSaved={() => { setDialogOpen(false); refresh(); }}
      />

      <VendorDetailModal
        vendor={viewingVendor}
        open={!!viewingVendor}
        onClose={() => setViewingVendor(null)}
        defaultCategory={defaultCategory}
        defaultCustomCategory={defaultCustomCategory}
        categoryVendors={categoryVendors}
        onSaved={() => { setViewingVendor(null); refresh(); }}
      />
    </div>
  );
}