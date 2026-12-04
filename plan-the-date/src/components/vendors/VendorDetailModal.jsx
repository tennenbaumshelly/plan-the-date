import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pencil, Phone, FileText, CheckCircle2, XCircle } from 'lucide-react';
import AddEditVendorDialog from './AddEditVendorDialog';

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

function InfoRow({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-500 flex-shrink-0">{label}</span>
      <span className="text-sm text-gray-800 font-medium text-left">{value}</span>
    </div>
  );
}

export default function VendorDetailModal({ vendor, open, onClose, onSaved, defaultCategory, defaultCustomCategory, categoryVendors }) {
  const [editOpen, setEditOpen] = useState(false);

  if (!vendor) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={v => !v && onClose()}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <DialogTitle className="text-xl">{vendor.name}</DialogTitle>
                <Badge className={`${vendorStatusColor[vendor.status] || 'bg-gray-100 text-gray-500'} border-0 text-xs mt-1`}>
                  {vendorStatusLabel[vendor.status] || vendor.status}
                </Badge>
              </div>
              <Button size="icon" variant="ghost" onClick={() => setEditOpen(true)}
                className="h-8 w-8 text-gray-400 hover:text-blue-600 hover:bg-blue-50 flex-shrink-0">
                <Pencil className="w-4 h-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="space-y-1 pt-1">
            {/* Price */}
            {vendor.price != null && (
              <div className="bg-blue-50 rounded-xl px-4 py-3 mb-3 text-center">
                <div className="text-2xl font-bold text-blue-700">
                  ₪{vendor.price.toLocaleString()}
                  <span className="text-sm font-normal text-blue-500 mr-1">
                    {vendor.price_type === 'per_person' ? ' לאורח' : vendor.price_type === 'hourly' ? ' לשעה' : ''}
                  </span>
                </div>
              </div>
            )}

            {/* Contact */}
            {(vendor.contact_name || vendor.contact_phone) && (
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 mb-2">
                <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span className="text-sm text-gray-700">
                  {vendor.contact_name}{vendor.contact_phone && ` • ${vendor.contact_phone}`}
                </span>
              </div>
            )}

            <InfoRow label="תיאור" value={vendor.description} />
            <InfoRow label="מה כלול" value={vendor.included} />
            <InfoRow label="הערות" value={vendor.notes} />

            {/* Budget & Payment */}
            <div className="bg-emerald-50 rounded-xl px-4 py-3 mt-2 space-y-1.5">
              <div className="text-xs font-semibold text-gray-600 mb-1">חוזה ותשלום</div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">כלול בתקציב</span>
                {vendor.include_in_budget
                  ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  : <XCircle className="w-4 h-4 text-gray-300" />}
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">חוזה נחתם</span>
                {vendor.contract_signed
                  ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  : <XCircle className="w-4 h-4 text-gray-300" />}
              </div>
              {vendor.deposit_required && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">מקדמה שולמה</span>
                  {vendor.deposit_paid
                    ? <span className="text-emerald-600 font-semibold">₪{(vendor.deposit_amount || 0).toLocaleString()}</span>
                    : <span className="text-amber-500">טרם שולמה</span>}
                </div>
              )}
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">תשלום סופי</span>
                {vendor.final_payment_paid
                  ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  : <XCircle className="w-4 h-4 text-gray-300" />}
              </div>
            </div>

            {/* Files */}
            {vendor.file_urls?.length > 0 && (
              <div className="pt-1">
                <div className="text-xs font-semibold text-gray-500 mb-1.5">קבצים מצורפים</div>
                <div className="space-y-1">
                  {vendor.file_urls.map((f, i) => (
                    <a key={i} href={f.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg hover:bg-blue-50 transition-colors">
                      <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
                      <span className="text-xs text-blue-600 hover:underline truncate">{f.name || 'קובץ'}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={onClose} className="flex-1">סגור</Button>
            <Button onClick={() => setEditOpen(true)} className="flex-1 bg-blue-500 hover:bg-blue-600 text-white">
              <Pencil className="w-4 h-4 ml-1" /> עריכה
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AddEditVendorDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        vendor={vendor}
        defaultCategory={defaultCategory}
        defaultCustomCategory={defaultCustomCategory}
        categoryVendors={categoryVendors}
        onSaved={() => { setEditOpen(false); onClose(); onSaved(); }}
      />
    </>
  );
}