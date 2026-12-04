import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { Upload, Loader2, X, ImageIcon, Copy, ExternalLink, Check } from 'lucide-react';

export default function EventDialog({ open, onClose, onSaved, event }) {
  const isEdit = !!event;
  const [form, setForm] = useState({
    event_name: '', event_date: '', event_location: '', host_names: '',
    twilio_template_sid: '', whatsapp_sender: '', invitation_image_url: '',
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (open) {
      setForm({
        event_name: event?.event_name || '',
        event_date: event?.event_date || '',
        event_location: event?.event_location || '',
        host_names: event?.host_names || '',
        twilio_template_sid: event?.twilio_template_sid || '',
        whatsapp_sender: event?.whatsapp_sender || '',
        invitation_image_url: event?.invitation_image_url || '',
      });
    }
  }, [open, event]);

  const set = (k, v) => setForm(s => ({ ...s, [k]: v }));

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      set('invitation_image_url', file_url);
    } catch (e) {
      alert('העלאת התמונה נכשלה: ' + (e?.message || e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleCopyUrl = async () => {
    if (!form.invitation_image_url) return;
    try {
      await navigator.clipboard.writeText(form.invitation_image_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // fallback: ignore — user can still select the read-only field manually
    }
  };

  const handleSave = async () => {
    if (!form.event_name.trim()) { alert('שם האירוע הוא שדה חובה'); return; }
    setSaving(true);
    try {
      const payload = { ...form };
      if (isEdit) {
        await base44.entities.Events.update(event.id, payload);
      } else {
        const created = await base44.entities.Events.create(payload);
        // Claim owner membership for the creator (non-destructive; idempotent).
        try {
          await base44.functions.invoke('manageEventMembers', { action: 'addOwner', event_id: created.id });
        } catch (e) {
          console.warn('addOwner failed:', e?.message || e);
        }
      }
      onSaved?.();
      onClose?.();
    } catch (e) {
      alert('שמירת האירוע נכשלה: ' + (e?.message || e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'עריכת אירוע' : 'אירוע חדש'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 max-h-[62vh] overflow-y-auto py-2">
          <div className="space-y-1.5">
            <Label htmlFor="event_name">שם האירוע *</Label>
            <Input id="event_name" value={form.event_name} onChange={(e) => set('event_name', e.target.value)} placeholder="חתונה של רותם ודניאל" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="event_date">תאריך</Label>
              <Input id="event_date" type="date" value={form.event_date} onChange={(e) => set('event_date', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="host_names">מארחים</Label>
              <Input id="host_names" value={form.host_names} onChange={(e) => set('host_names', e.target.value)} placeholder="רותם ודניאל" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event_location">מיקום</Label>
            <Input id="event_location" value={form.event_location} onChange={(e) => set('event_location', e.target.value)} placeholder="אולמות השרון, תל אביב" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="twilio_template_sid">Twilio Template SID</Label>
            <Input id="twilio_template_sid" value={form.twilio_template_sid} onChange={(e) => set('twilio_template_sid', e.target.value)} placeholder="HX..." />
            <p className="text-xs text-gray-400">SID של תבנית WhatsApp מאושרת לאירוע זה. המשתנים: 1=שם, 2=אירוע, 3=תאריך, 4=מיקום.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="whatsapp_sender">שולח WhatsApp</Label>
            <Input id="whatsapp_sender" value={form.whatsapp_sender} onChange={(e) => set('whatsapp_sender', e.target.value)} placeholder="whatsapp:+12182928923" />
            <p className="text-xs text-gray-400">מספר השולח הפרודקשן של האירוע. אם ריק, ייעשה שימוש בברירת המחדל.</p>
          </div>

          <div className="space-y-1.5">
            <Label>תמונת הזמנה</Label>
            <p className="text-xs text-gray-400">התמונה תאוחסן ככתובת ציבורית ש-Twilio/Meta יכולים לגשת אליה ישירות.</p>
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload(e.target.files?.[0])}
              />
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? 'מעלה...' : 'העלה תמונה'}
              </Button>
              {form.invitation_image_url && (
                <Button type="button" variant="ghost" size="sm" className="text-rose-600" onClick={() => set('invitation_image_url', '')}>
                  <X className="w-3.5 h-3.5" /> הסר
                </Button>
              )}
            </div>
            {form.invitation_image_url ? (
              <div className="relative rounded-xl overflow-hidden border border-rose-100/60">
                <img src={form.invitation_image_url} alt="תצוגה מקדימה" className="w-full h-44 object-cover" />
                <div className="px-3 py-1.5 text-xs text-gray-500 bg-gray-50 truncate">{form.invitation_image_url}</div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-24 rounded-xl border border-dashed border-gray-200 text-gray-300">
                <ImageIcon className="w-8 h-8" />
              </div>
            )}

            {form.invitation_image_url && (
              <div className="space-y-1.5">
                <Label>כתובת תמונה ציבורית / Public image URL</Label>
                <Input readOnly value={form.invitation_image_url} className="text-xs font-mono" />
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handleCopyUrl}>
                    {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'הועתק' : 'העתק קישור'}
                  </Button>
                  <a href={form.invitation_image_url} target="_blank" rel="noopener noreferrer">
                    <Button type="button" variant="ghost" size="sm">
                      <ExternalLink className="w-3.5 h-3.5" /> פתח תמונה
                    </Button>
                  </a>
                </div>
                <p className="text-xs text-gray-400">הדבק כתובת זו בשדה Media URL של תבנית ה-WhatsApp ב-Twilio לאישור Meta.</p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>ביטול</Button>
          <Button onClick={handleSave} disabled={saving || uploading}>
            {saving ? 'שומר...' : 'שמור'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}