import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { CheckCircle2, XCircle, Image, Send, AlertCircle, ChevronRight, ChevronLeft, Users } from 'lucide-react';
import RsvpPreview from './RsvpPreview';
import { useAuth } from '@/lib/AuthContext';

// ─── Templates ───────────────────────────────────────────────────────────────
export const DEFAULT_TEMPLATES = {
  save_the_date:   `שלום [invite_name]! 💍\nשמרו את התאריך!\n[couple_names] מתחתנים ב-[event_date]\nמקום: [event_location]\nנשמח לראותכם! 🎉`,
  rsvp_invitation: `[invite_name], נשמח מאוד לחגוג איתכם בחתונה שלנו 💍\nנשמח לאישור הגעתכם!`,
  reminder:        `שלום [invite_name]! 🌸\nתזכורת – החתונה של [couple_names] מתקרבת!\n📅 [event_date]\n📍 [event_location]\nמחכים לכם! ❤️`,
  wedding_update:  `שלום [invite_name]!\nעדכון חשוב לגבי החתונה של [couple_names].\n📅 [event_date]\n📍 [event_location]\nלפרטים נוספים צרו קשר.`,
  thank_you:       `שלום [invite_name]! 💕\nתודה רבה שהיית איתנו ביום המיוחד שלנו!\nזה אומר לנו הכל ❤️\n[couple_names]`,
  custom:          ``,
};
// Keep backward compat export
export const RSVP_OPENER_TEMPLATE = DEFAULT_TEMPLATES.rsvp_invitation;

const SEGMENTS = [
  { value: 'all',         label: 'כל האורחים',       activeClass: 'border-blue-400 bg-blue-50' },
  { value: 'confirmed',   label: 'אישרו הגעה',        activeClass: 'border-green-400 bg-green-50' },
  { value: 'declined',    label: 'סירבו',              activeClass: 'border-red-400 bg-red-50' },
  { value: 'no_response', label: 'לא הגיבו עדיין',    activeClass: 'border-amber-400 bg-amber-50' },
];

const MSG_TYPES = [
  { value: 'save_the_date',   icon: '💌', label: 'Save The Date' },
  { value: 'rsvp_invitation', icon: '📩', label: 'הזמנה לאישור הגעה' },
  { value: 'reminder',        icon: '🔔', label: 'תזכורת' },
  { value: 'wedding_update',  icon: '📢', label: 'עדכון' },
  { value: 'thank_you',       icon: '💕', label: 'תודה' },
  { value: 'custom',          icon: '✍️', label: 'הודעה חופשית' },
];

const VARS = ['[invite_name]', '[event_date]', '[event_location]', '[couple_names]'];

const STEP_LABELS = ['בחירת קהל יעד', 'סוג הודעה', 'עריכת הודעה', 'תצוגה מקדימה'];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function filterBySegment(guests, segment) {
  if (segment === 'confirmed')   return guests.filter(g => g.status === 'confirmed');
  if (segment === 'declined')    return guests.filter(g => g.status === 'declined');
  if (segment === 'no_response') return guests.filter(g => !g.status || g.status === 'not_sent' || g.status === 'pending');
  return guests;
}

function replaceVars(template, guest, settings) {
  const date    = settings.wedding_date ? new Date(settings.wedding_date).toLocaleDateString('he-IL') : '[תאריך]';
  const location = settings.venue || settings.location || '[מיקום]';
  const couple  = [settings.bride_name, settings.groom_name].filter(Boolean).join(' ו') || '[שמות הזוג]';
  return template
    .replace(/\[invite_name\]/g,    guest.invite_name || guest.name || '[שם]')
    .replace(/\[event_date\]/g,     date)
    .replace(/\[event_location\]/g, location)
    .replace(/\[couple_names\]/g,   couple);
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function SendMessageWizard({ open, onClose, onSent }) {
  const { user } = useAuth();
  const [step, setStep]         = useState(1);
  const [segment, setSegment]   = useState('all');
  const [msgType, setMsgType]   = useState('rsvp_invitation');
  const [msgText, setMsgText]   = useState(DEFAULT_TEMPLATES.rsvp_invitation);
  const [imageUrl, setImageUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [sending, setSending]   = useState(false);
  const [testSending, setTestSending] = useState(false);
  const [result, setResult]     = useState(null);

  const { data: guests = [] } = useQuery({
    queryKey: ['guests', user?.email],
    queryFn: () => base44.entities.Guests.filter({ created_by: user.email }, { sort: '-created_date', limit: 1000 }).then(r => r.items),
    enabled: !!user,
  });
  const { data: settingsList = [] } = useQuery({
    queryKey: ['wedding-settings', user?.email],
    queryFn: () => base44.entities.WeddingSettings.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const { data: savedTemplates = [] } = useQuery({
    queryKey: ['message-templates', user?.email],
    queryFn: () => base44.entities.MessageTemplate.filter({ created_by: user.email }),
    enabled: !!user,
  });
  const settings = settingsList[0] || {};

  const getTemplate = (type) => {
    const saved = savedTemplates.find(t => t.message_type === type);
    return saved?.template_text ?? DEFAULT_TEMPLATES[type] ?? '';
  };

  // Reset on open
  useEffect(() => {
    if (open) { setStep(1); setResult(null); setImageUrl(null); setSegment('all'); setMsgType('rsvp_invitation'); }
  }, [open]);

  // Load template when type changes (after saved templates loaded)
  useEffect(() => { setMsgText(getTemplate(msgType)); }, [msgType, savedTemplates]);

  const segmentGuests = filterBySegment(guests, segment);
  const withPhone     = segmentGuests.filter(g => g.phone);
  const withoutPhone  = segmentGuests.filter(g => !g.phone);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setImageUrl(file_url);
    setUploading(false);
  };

  const doSend = async (testMode = false) => {
    if (testMode) {
      if (!testPhone.trim()) return;
      setTestSending(true);
      try {
        if (msgType === 'rsvp_invitation') {
          // RSVP test: use sendInvitation with testPhone for interactive + image support
          await base44.functions.invoke('sendInvitation', {
            testPhone: testPhone.trim(),
            customText: msgText,
            image_url: imageUrl || null,
          });
        } else {
          await base44.functions.invoke('sendCampaign', {
            campaign_id: null,
            guests: [{ id: 'test', phone: testPhone.trim(), invite_name: 'אורח בדיקה', name: 'Test' }],
            message_template: msgText,
            message_type: msgType,
            image_url: imageUrl,
            wedding_settings: settings,
          });
        }
      } catch (e) {
        console.error('Test send failed:', e);
        const msg = e?.response?.data?.error || e?.data?.error || e?.message || String(e);
        setResult({ sent: 0, failed: 1, error: msg });
        return;
      } finally {
        setTestSending(false);
      }
      return;
    }

    setSending(true);
    try {
      // RSVP invitations: use the dedicated bulk function (approved template + production sender)
      if (msgType === 'rsvp_invitation') {
        const res = await base44.functions.invoke('sendAllInvitations', {});
        const data = res.data || {};
        setResult({ sent: data.sent || 0, failed: data.failed || 0 });
        onSent?.();
        return;
      }

      const campaign = await base44.entities.MessageCampaigns.create({
        message_type: msgType,
        message_template: msgText,
        image_url: imageUrl || null,
        audience_segment: segment,
        recipients_count: withPhone.length,
        sent_count: 0,
        failed_count: 0,
      });

      const res = await base44.functions.invoke('sendCampaign', {
        campaign_id: campaign.id,
        guests: withPhone.map(g => ({ id: g.id, phone: g.phone, invite_name: g.invite_name, name: g.name })),
        message_template: msgText,
        message_type: msgType,
        image_url: imageUrl,
        wedding_settings: settings,
      });

      setResult(res.data);
      onSent?.();
    } catch (e) {
      console.error('Send failed:', e);
      const msg = e?.response?.data?.error || e?.data?.error || e?.message || String(e);
      setResult({ sent: 0, failed: 1, error: msg });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-3">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-all
                ${s < step ? 'bg-green-500 text-white' : s === step ? 'bg-rose-500 text-white' : 'bg-gray-100 text-gray-400'}`}>
                {s < step ? '✓' : s}
              </div>
            ))}
            <span className="text-sm text-gray-500 mr-1">{STEP_LABELS[step - 1]}</span>
          </div>
          <DialogTitle className="text-lg">שליחת הודעה</DialogTitle>
        </DialogHeader>

        {/* ── Result Screen ── */}
        {result ? (
          <div className="text-center py-10">
            {result.failed === 0 ? (
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            ) : (
              <XCircle className="w-16 h-16 text-amber-400 mx-auto mb-4" />
            )}
            <h3 className="text-xl font-bold text-gray-800 mb-2">{result.error ? 'השליחה נכשלה' : 'ההודעות נשלחו!'}</h3>
            {result.error ? (
              <p className="text-red-500 text-sm mt-2 px-4 break-words">{result.error}</p>
            ) : (
              <>
                <p className="text-green-600 font-medium">✓ נשלח בהצלחה: {result.sent}</p>
                {result.failed > 0 && <p className="text-red-500 mt-1">✗ נכשל: {result.failed}</p>}
              </>
            )}
            <Button onClick={onClose} className="mt-6 bg-rose-500 hover:bg-rose-600">סגור</Button>
          </div>
        ) : (
          <>
            {/* ── Step 1: Audience ── */}
            {step === 1 && (
              <div className="space-y-3">
                <p className="text-sm text-gray-500 mb-1">מי יקבל את ההודעה?</p>
                {SEGMENTS.map(seg => {
                  const filtered  = filterBySegment(guests, seg.value);
                  const withP     = filtered.filter(g => g.phone).length;
                  const withoutP  = filtered.filter(g => !g.phone).length;
                  return (
                    <button key={seg.value} onClick={() => setSegment(seg.value)}
                      className={`w-full text-right p-4 rounded-xl border-2 transition-all
                        ${segment === seg.value ? seg.activeClass : 'border-gray-100 hover:border-gray-200 bg-white'}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-800">{seg.label}</span>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-bold text-gray-700">{withP} אורחים</span>
                          {withoutP > 0 && <span className="text-gray-400">({withoutP} ללא טלפון)</span>}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {withoutPhone.length > 0 && (
                  <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-lg text-sm text-amber-700 border border-amber-100">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {withoutPhone.length} אורחים ללא מספר טלפון לא יקבלו הודעה
                  </div>
                )}
                <div className="flex justify-end pt-2">
                  <Button onClick={() => setStep(2)} disabled={withPhone.length === 0}
                    className="bg-rose-500 hover:bg-rose-600">
                    המשך ({withPhone.length} אורחים) <ChevronLeft className="w-4 h-4 mr-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── Step 2: Message Type ── */}
            {step === 2 && (
              <div className="space-y-3">
                <p className="text-sm text-gray-500 mb-1">בחר סוג הודעה</p>
                <div className="grid grid-cols-2 gap-3">
                  {MSG_TYPES.map(mt => (
                    <button key={mt.value} onClick={() => setMsgType(mt.value)}
                      className={`p-4 rounded-xl border-2 text-right transition-all
                        ${msgType === mt.value ? 'border-rose-400 bg-rose-50' : 'border-gray-100 hover:border-gray-200 bg-white'}`}>
                      <div className="text-2xl mb-1">{mt.icon}</div>
                      <div className="font-medium text-sm text-gray-800">{mt.label}</div>
                    </button>
                  ))}
                </div>
                <div className="flex justify-between pt-2">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    <ChevronRight className="w-4 h-4 ml-1" /> חזור
                  </Button>
                  <Button onClick={() => setStep(3)} className="bg-rose-500 hover:bg-rose-600">
                    המשך <ChevronLeft className="w-4 h-4 mr-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── Step 3: Editor ── */}
             {step === 3 && (
               <div className="space-y-4">
                 <div>
                   {msgType === 'rsvp_invitation' ? (
                     <>
                       <p className="text-sm text-gray-500 mb-2">ערוך את הודעת ה-RSVP</p>
                       <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 mb-2 text-xs text-blue-700">
                         ✏️ ניתן לערוך את גוף ההודעה. כפתורי התשובה (מגיע.ה / לא מגיע.ה) קבועים ויישלחו אוטומטית.
                       </div>
                       <div className="flex flex-wrap gap-1 mb-2">
                         {['[invite_name]'].map(v => (
                           <button key={v} onClick={() => setMsgText(prev => prev + v)}
                             className="px-2 py-1 text-xs bg-blue-50 text-blue-600 rounded border border-blue-200 hover:bg-blue-100 font-mono transition-colors">
                             {v}
                           </button>
                         ))}
                       </div>
                       <Textarea value={msgText} onChange={e => setMsgText(e.target.value)}
                         className="min-h-[120px] font-medium text-sm leading-relaxed" dir="rtl"
                         placeholder="כתוב הודעה..." />
                       <div className="mt-2 border border-gray-200 rounded-lg p-3 bg-gray-50">
                         <p className="text-xs text-gray-400 mb-2">תצוגה מקדימה של הכפתורים:</p>
                         <div className="flex gap-2">
                           <div className="flex-1 text-center bg-blue-50 border border-blue-300 text-blue-700 rounded-lg py-1.5 text-sm font-medium">מגיע.ה ✅</div>
                           <div className="flex-1 text-center bg-gray-100 border border-gray-300 text-gray-600 rounded-lg py-1.5 text-sm font-medium">לא מגיע.ה ❌</div>
                         </div>
                       </div>
                     </>
                   ) : (
                     <>
                       <p className="text-sm text-gray-500 mb-2">ערוך את ההודעה</p>
                       <div className="flex flex-wrap gap-1 mb-2">
                         {VARS.map(v => (
                           <button key={v} onClick={() => setMsgText(prev => prev + v)}
                             className="px-2 py-1 text-xs bg-blue-50 text-blue-600 rounded border border-blue-200 hover:bg-blue-100 font-mono transition-colors">
                             {v}
                           </button>
                         ))}
                       </div>
                       <Textarea value={msgText} onChange={e => setMsgText(e.target.value)}
                          className="min-h-[160px] font-medium text-sm leading-relaxed" dir="rtl"
                          placeholder="כתוב הודעה..." />
                      </>
                    )}
                 </div>

                <div>
                  <p className="text-sm text-gray-500 mb-2">תמונה (אופציונלי)</p>
                  {imageUrl ? (
                    <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-200">
                      <img src={imageUrl} className="w-14 h-14 object-cover rounded-lg" alt="uploaded" />
                      <span className="text-sm text-green-700 flex-1">תמונה הועלתה ✓</span>
                      <Button variant="ghost" size="sm" onClick={() => setImageUrl(null)} className="text-red-400 hover:text-red-600">הסר</Button>
                    </div>
                  ) : (
                    <label className={`flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-rose-300 hover:bg-rose-50 transition-all ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                      <Image className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-500">{uploading ? 'מעלה...' : 'לחץ להעלאת תמונה (JPG / PNG)'}</span>
                      <input type="file" accept="image/jpeg,image/png" className="hidden" onChange={handleUpload} disabled={uploading} />
                    </label>
                  )}
                </div>

                <div className="flex justify-between pt-2">
                  <Button variant="outline" onClick={() => setStep(2)}>
                    <ChevronRight className="w-4 h-4 ml-1" /> חזור
                  </Button>
                  <Button onClick={() => setStep(4)} disabled={!msgText.trim()} className="bg-rose-500 hover:bg-rose-600">
                    תצוגה מקדימה <ChevronLeft className="w-4 h-4 mr-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── Step 4: Preview & Send ── */}
            {step === 4 && (
              <div className="space-y-4">
                {/* Message preview */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <p className="text-xs text-gray-400 mb-2">
                    תצוגה מקדימה עבור: <span className="font-medium">{withPhone[0]?.invite_name || withPhone[0]?.name || 'אורח'}</span>
                  </p>
                  {msgType === 'rsvp_invitation' ? (
                    <RsvpPreview messageText={replaceVars(msgText, withPhone[0] || {}, settings)} imageUrl={imageUrl} />
                  ) : (
                    <>
                      <div className="bg-white rounded-lg p-3 border text-sm whitespace-pre-wrap text-gray-800 leading-relaxed" dir="rtl">
                        {withPhone[0] ? replaceVars(msgText, withPhone[0], settings) : msgText}
                      </div>
                      {imageUrl && <img src={imageUrl} className="mt-3 w-full max-h-36 object-cover rounded-lg" alt="preview" />}
                    </>
                  )}
                </div>

                {/* Recipients summary */}
                <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-xl text-sm text-blue-700 border border-blue-100">
                  <Users className="w-4 h-4 flex-shrink-0" />
                  <span><strong>{withPhone.length}</strong> אורחים יקבלו את ההודעה</span>
                  {withoutPhone.length > 0 && (
                    <span className="text-gray-400 mr-auto text-xs">{withoutPhone.length} ללא טלפון</span>
                  )}
                </div>

                {/* Test message */}
                <div className="border border-gray-100 rounded-xl p-4 space-y-2 bg-gray-50">
                  <p className="text-sm font-medium text-gray-600">שלח הודעת בדיקה</p>
                  <div className="flex gap-2">
                    <Input value={testPhone} onChange={e => setTestPhone(e.target.value)}
                      placeholder="050-0000000" dir="ltr" className="flex-1" />
                    <Button variant="outline" size="sm"
                      onClick={() => doSend(true)} disabled={testSending || !testPhone.trim()}>
                      {testSending ? 'שולח...' : 'שלח בדיקה'}
                    </Button>
                  </div>
                </div>

                <div className="flex justify-between pt-2">
                  <Button variant="outline" onClick={() => setStep(3)}>
                    <ChevronRight className="w-4 h-4 ml-1" /> חזור
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={onClose}>ביטול</Button>
                    <Button onClick={() => doSend(false)} disabled={sending} className="bg-rose-500 hover:bg-rose-600">
                      <Send className="w-4 h-4 ml-1" />
                      {sending ? 'שולח...' : `שלח ל-${withPhone.length} אורחים`}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}