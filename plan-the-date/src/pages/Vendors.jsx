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
  none: { bg: 'bg-white', border: 'border-gray-200', dot: 'bg-gray-300', label: 'לא התחיל', labelColor: 'text-gray-400' },
  started: { bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-400', label: 'בתהליך', labelColor: 'text-amber-600' },
  evaluating: { bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-400', label: 'במשא ומתן', labelColor: 'text-blue-600' },
  booked: { bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-400', label: 'נבחר', labelColor: 'text-emerald-600' },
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
      <div className="min-h-screen bg-stone-50/60">
        <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
            <h1 className="text-lg font-semibold text-gray-800">ספקים</h1>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setAddCatOpen(true)}
                className="border-gray-200 text-gray-500 hover:bg-gray-50">
                <FolderPlus className="w-4 h-4 ml-1" /> קטגוריה חדשה
              </Button>
              <Button variant="outline" size="sm" onClick={refresh} className="border-blue-200 text-blue-600 hover:bg-blue-50">
                <RefreshCw className="w-4 h-4 ml-1" /> רענון
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {/* HERO Summary — calculated per-category */}
          {(() => {
            const catStatuses = allCategories.map(cat => getCategoryStatus(getVendorsForKey(cat.key)));
            const booked = catStatuses.filter(s => s === 'booked').length;
            const negotiating = catStatuses.filter(s => s === 'evaluating').length;
            const started = catStatuses.filter(s => s === 'started').length;
            return (
              <div className="bg-gradient-to-r from-rose-50 via-pink-50 to-rose-50 rounded-2xl px-6 py-5 mb-6 shadow-sm border border-rose-100">
                <p className="text-xs font-medium text-rose-400 mb-3 uppercase tracking-wide">סיכום ספקים</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'חוזה נחתם', value: booked, color: 'text-emerald-600', dot: 'bg-emerald-400' },
                    { label: 'במשא ומתן', value: negotiating, color: 'text-amber-600', dot: 'bg-amber-400' },
                    { label: 'בתהליך', value: started, color: 'text-gray-500', dot: 'bg-gray-400' },
                    { label: 'סה״כ קטגוריות', value: allCategories.length, color: 'text-gray-800', dot: 'bg-gray-300' },
                  ].map(({ label, value, color, dot }) => (
                    <div key={label} className="text-center">
                      <div className={`text-3xl font-bold ${color}`}>{value}</div>
                      <div className="flex items-center justify-center gap-1.5 mt-1.5">
                        <div className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                        <span className={`text-xs font-medium ${color}`}>{label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {allCategories.map((cat) => {
              const catVendors = getVendorsForKey(cat.key);
              const status = getCategoryStatus(catVendors);
              const style = catStatusStyle[status];
              const CatIcon = cat.icon;
              return (
                <button key={cat.key} onClick={() => setSelectedCategory(cat.key)}
                  className={`${style.bg} border ${style.border} rounded-2xl p-5 text-center hover:shadow-lg transition-all group flex flex-col items-center`}>
                  <CatIcon className={`w-10 h-10 mb-3 transition-transform group-hover:scale-110 ${cat.color || 'text-gray-400'}`} strokeWidth={1.5} />
                  <h3 className="font-semibold text-gray-800 text-sm mb-1.5">{cat.label}</h3>
                  <div className="flex items-center gap-1.5 justify-center">
                    <div className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                    <span className={`text-xs ${style.labelColor}`}>{style.label}</span>
                    {catVendors.length > 0 && (
                      <span className="text-xs text-gray-400">{catVendors.length}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </main>

        <AddCategoryDialog open={addCatOpen} onClose={() => setAddCatOpen(false)}
          onSaved={() => { setAddCatOpen(false); refresh(); }} />
      </div>
    );
  }

  // ---- Category Detail ----
  const CatIcon = selectedCatDef?.icon || Package;
  return (
    <div className="min-h-screen bg-stone-50/60">
      <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setSelectedCategory(null)} className="text-gray-500 gap-1">
              <ArrowLeft className="w-4 h-4" /> חזרה
            </Button>
            <CatIcon className={`w-6 h-6 ${selectedCatDef?.color || 'text-gray-400'}`} strokeWidth={1.5} />
            <h1 className="text-lg font-semibold text-gray-800">{selectedCatDef?.label}</h1>
          </div>
          <Button size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}
            className="bg-rose-500 hover:bg-rose-600 text-white">
            <Plus className="w-4 h-4 ml-1" /> הוסף ספק
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {isLoading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-gray-200 border-t-gray-400 rounded-full animate-spin" /></div>
        ) : categoryVendors.length === 0 ? (
          <div className="text-center py-20">
            <CatIcon className={`w-16 h-16 mx-auto mb-4 ${selectedCatDef?.color || 'text-gray-300'}`} strokeWidth={1.2} />
            <p className="text-gray-500 mb-4 text-sm">אין ספקים בקטגוריה זו עדיין</p>
            <Button onClick={() => setDialogOpen(true)} className="bg-rose-500 hover:bg-rose-600 text-white">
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
                  'bg-white border-gray-100 hover:border-gray-200'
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