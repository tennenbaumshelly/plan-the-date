import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { base44 } from '@/api/base44Client';
import { Paperclip, X, Upload, FileText } from 'lucide-react';
import { reportError } from '@/lib/reportError';

const BUILTIN_CATEGORIES = [
  { value: 'venue', label: 'אולם' }, { value: 'catering', label: 'קייטרינג' },
  { value: 'photography', label: 'צלם/ת' }, { value: 'video', label: 'וידאוגרף' },
  { value: 'dj', label: 'DJ' }, { value: 'hair', label: 'תסרוקת' },
  { value: 'makeup', label: 'איפור' }, { value: 'dress', label: 'שמלה / חליפה' },
  { value: 'decor', label: 'עיצוב' }, { value: 'flowers', label: 'פרחים' },
  { value: 'transport', label: 'הסעות' }, { value: 'other', label: 'אחר' },
];

const NEGOTIATION_STATUSES = [
  { value: 'not_contacted', label: 'לא נוצר קשר' },
  { value: 'contacted', label: 'נוצר קשר' },
  { value: 'checking_availability', label: 'בדיקת זמינות' },
  { value: 'quote_received', label: 'הצעת מחיר התקבלה' },
  { value: 'negotiating', label: 'משא ומתן' },
  { value: 'contract_signed', label: 'חוזה נחתם' },
  { value: 'not_available', label: 'לא זמין' },
];

const defaultForm = {
  name: '', category: 'other', custom_category: '',
  price: '', price_type: 'fixed',
  description: '', included: '', notes: '', priority: '',
  status: 'not_contacted', contact_name: '', contact_phone: '',
  payment_status: 'not_booked', contract_signed: false,
  deposit_required: false, deposit_amount: '', deposit_paid: false,
  deposit_paid_date: '', final_payment_paid: false, final_payment_paid_date: '',
  include_in_budget: false, file_urls: [],
};

export default function AddEditVendorDialog({ open, onClose, vendor, defaultCategory, defaultCustomCategory, categoryVendors, onSaved }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data: customCategories = [] } = useQuery({
    queryKey: ['vendorCategories'],
    queryFn: () => base44.entities.VendorCategory.list(),
  });

  useEffect(() => {
    if (vendor) {
      setForm({
        name: vendor.name || '', category: vendor.category || defaultCategory || 'other',
        custom_category: vendor.custom_category || defaultCustomCategory || '',
        price: vendor.price ?? '', price_type: vendor.price_type || 'fixed',
        description: vendor.description || '', included: vendor.included || '',
        notes: vendor.notes || '', priority: vendor.priority ?? '',
        status: vendor.status || 'not_contacted', contact_name: vendor.contact_name || '',
        contact_phone: vendor.contact_phone || '', payment_status: vendor.payment_status || 'not_booked',
        contract_signed: vendor.contract_signed || false, deposit_required: vendor.deposit_required || false,
        deposit_amount: vendor.deposit_amount ?? '', deposit_paid: vendor.deposit_paid || false,
        deposit_paid_date: vendor.deposit_paid_date || '', final_payment_paid: vendor.final_payment_paid || false,
        final_payment_paid_date: vendor.final_payment_paid_date || '',
        include_in_budget: vendor.include_in_budget || false,
        file_urls: vendor.file_urls || [],
      });
    } else {
      setForm({
        ...defaultForm,
        category: defaultCategory || 'other',
        custom_category: defaultCustomCategory || '',
      });
    }
  }, [vendor, open, defaultCategory, defaultCustomCategory]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const derivePaymentStatus = (f) => {
    if (!f.contract_signed) return 'not_booked';
    if (f.final_payment_paid) return 'fully_paid';
    if (!f.deposit_required) return 'booked_deposit_pending';
    if (f.deposit_paid) return 'booked_deposit_paid';
    return 'booked_deposit_pending';
  };

  const handleBool = (key, val) => {
    const newForm = { ...form, [key]: val };
    newForm.payment_status = derivePaymentStatus(newForm);
    setForm(newForm);
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);
    for (const file of files) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setForm(f => ({ ...f, file_urls: [...(f.file_urls || []), { url: file_url, name: file.name }] }));
    }
    setUploading(false);
  };

  const removeFile = (idx) => {
    setForm(f => ({ ...f, file_urls: f.file_urls.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
    const data = {
      ...form,
      price: form.price !== '' ? Number(form.price) : null,
      priority: form.priority !== '' ? Number(form.priority) : null,
      deposit_amount: form.deposit_amount !== '' ? Number(form.deposit_amount) : null,
      payment_status: derivePaymentStatus(form),
    };

    if (data.priority && data.priority > 0 && categoryVendors) {
      const conflicts = categoryVendors.filter(v => v.priority === data.priority && v.id !== vendor?.id);
      await Promise.all(conflicts.map(v => base44.entities.Vendor.update(v.id, { priority: null })));
    }

    if (vendor) await base44.entities.Vendor.update(vendor.id, data);
    else await base44.entities.Vendor.create(data);

    setLoading(false);
    onSaved();
    } catch (err) {
      reportError(err);
    } finally {
      setLoading(false);
    }
  };

  const remainingBalance = form.price !== '' && !form.final_payment_paid
    ? (Number(form.price) - (form.deposit_paid && form.deposit_amount !== '' ? Number(form.deposit_amount) : 0))
    : null;

  // Build combined category list for the select
  const allCategoryOptions = [
    ...BUILTIN_CATEGORIES,
    ...customCategories.map(c => ({ value: `custom:${c.id}`, label: c.label })),
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{vendor ? 'עריכת ספק' : 'הוספת ספק'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">

          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>שם הספק *</Label>
              <Input className="mt-1" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
            <div>
              <Label>קטגוריה</Label>
              <Select value={form.custom_category ? `custom:${form.custom_category}` : form.category}
                onValueChange={v => {
                  if (v.startsWith('custom:')) {
                    set('custom_category', v.replace('custom:', ''));
                    set('category', 'other');
                  } else {
                    set('category', v);
                    set('custom_category', '');
                  }
                }}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {allCategoryOptions.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>סטטוס משא ומתן</Label>
              <Select value={form.status} onValueChange={v => set('status', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{NEGOTIATION_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>מחיר כולל (₪)</Label>
              <Input className="mt-1" type="number" min="0" value={form.price} onChange={e => set('price', e.target.value)} />
            </div>
            <div>
              <Label>סוג תמחור</Label>
              <Select value={form.price_type} onValueChange={v => set('price_type', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">קבוע</SelectItem>
                  <SelectItem value="per_person">לאורח</SelectItem>
                  <SelectItem value="hourly">לשעה</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>דירוג</Label>
              <Select value={String(form.priority)} onValueChange={v => set('priority', v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="ללא דירוג" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>ללא</SelectItem>
                  <SelectItem value="1">1 – בחירה ראשונה</SelectItem>
                  <SelectItem value="2">2 – אופציה חלופית</SelectItem>
                  <SelectItem value="3">3 – אלטרנטיבה</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>שם איש קשר</Label>
              <Input className="mt-1" value={form.contact_name} onChange={e => set('contact_name', e.target.value)} />
            </div>
            <div>
              <Label>טלפון</Label>
              <Input className="mt-1" value={form.contact_phone} onChange={e => set('contact_phone', e.target.value)} dir="ltr" />
            </div>
          </div>

          {/* Include in Budget toggle */}
          <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-xl p-4">
            <div>
              <div className="text-sm font-semibold text-gray-700">כלול בחישוב תקציב</div>
              <div className="text-xs text-gray-500 mt-0.5">רק ספקים מסומנים ישפיעו על התקציב</div>
            </div>
            <Switch checked={form.include_in_budget} onCheckedChange={v => set('include_in_budget', v)} />
          </div>

          {/* Contract & Payment */}
          <div className="border border-emerald-100 bg-emerald-50/40 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">חוזה ותשלום</h3>

            <div className="flex items-center justify-between">
              <Label className="text-sm">חוזה נחתם</Label>
              <Switch checked={form.contract_signed} onCheckedChange={v => handleBool('contract_signed', v)} />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-sm">נדרשת מקדמה</Label>
              <Switch checked={form.deposit_required} onCheckedChange={v => handleBool('deposit_required', v)} />
            </div>

            {form.deposit_required && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <Label className="text-xs">סכום מקדמה (₪)</Label>
                  <Input className="mt-1 h-8 text-sm" type="number" min="0" value={form.deposit_amount} onChange={e => set('deposit_amount', e.target.value)} />
                </div>
                <div className="flex items-center justify-between col-span-2">
                  <Label className="text-sm">מקדמה שולמה</Label>
                  <Switch checked={form.deposit_paid} onCheckedChange={v => handleBool('deposit_paid', v)} />
                </div>
                {form.deposit_paid && (
                  <div>
                    <Label className="text-xs">תאריך תשלום מקדמה</Label>
                    <Input className="mt-1 h-8 text-sm" type="date" value={form.deposit_paid_date} onChange={e => set('deposit_paid_date', e.target.value)} />
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between">
              <Label className="text-sm">תשלום סופי שולם</Label>
              <Switch checked={form.final_payment_paid} onCheckedChange={v => handleBool('final_payment_paid', v)} />
            </div>
            {form.final_payment_paid && (
              <div>
                <Label className="text-xs">תאריך תשלום סופי</Label>
                <Input className="mt-1 h-8 text-sm" type="date" value={form.final_payment_paid_date} onChange={e => set('final_payment_paid_date', e.target.value)} />
              </div>
            )}

            {form.price !== '' && Number(form.price) > 0 && (
              <div className="bg-white rounded-lg p-3 border border-emerald-200 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">מחיר כולל</span>
                  <span className="font-semibold">₪{Number(form.price).toLocaleString()}</span>
                </div>
                {form.deposit_paid && form.deposit_amount !== '' && (
                  <div className="flex justify-between text-emerald-600">
                    <span>שולמה מקדמה</span>
                    <span>−₪{Number(form.deposit_amount).toLocaleString()}</span>
                  </div>
                )}
                {!form.final_payment_paid && remainingBalance !== null && (
                  <div className="flex justify-between font-semibold text-amber-600 border-t border-gray-100 mt-1 pt-1">
                    <span>יתרה לתשלום</span>
                    <span>₪{remainingBalance.toLocaleString()}</span>
                  </div>
                )}
                {form.final_payment_paid && (
                  <div className="flex justify-between font-semibold text-emerald-600 border-t border-gray-100 mt-1 pt-1">
                    <span>שולם במלואו</span>
                    <span>✓</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <Label>תיאור</Label>
            <Textarea className="mt-1 h-16" value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          <div>
            <Label>מה כלול</Label>
            <Textarea className="mt-1 h-14" value={form.included} onChange={e => set('included', e.target.value)} />
          </div>
          <div>
            <Label>הערות</Label>
            <Textarea className="mt-1 h-14" value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>

          {/* File Attachments */}
          <div>
            <Label>קבצים מצורפים</Label>
            <div className="mt-2 space-y-2">
              {(form.file_urls || []).map((file, i) => (
                <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
                  <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <a href={file.url} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline flex-1 truncate">{file.name || 'קובץ'}</a>
                  <button type="button" onClick={() => removeFile(i)}
                    className="text-gray-400 hover:text-red-500 transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <label className={`flex items-center gap-2 px-3 py-2 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition-all ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                <Upload className="w-4 h-4 text-gray-400" />
                <span className="text-xs text-gray-500">{uploading ? 'מעלה...' : 'צרף קבצים (חוזה, הצעת מחיר, תמונה...)'}</span>
                <input type="file" multiple className="hidden" onChange={handleFileUpload} disabled={uploading} />
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>ביטול</Button>
            <Button type="submit" disabled={loading} className="bg-blue-500 hover:bg-blue-600 text-white">
              {loading ? 'שומר...' : vendor ? 'עדכן' : 'הוסף'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}