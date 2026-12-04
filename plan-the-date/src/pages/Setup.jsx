import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Heart, Calendar, Users, DollarSign, MapPin, Camera, Loader2, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import ChangePasswordSection from '@/components/settings/ChangePasswordSection';
import LinkedEmailsSection from '@/components/settings/LinkedEmailsSection';
import PlanningTeamSection from '@/components/settings/PlanningTeamSection';
import { useWedding } from '@/lib/WeddingContext';

export default function Setup() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { activeWedding, isOwner, refreshWedding } = useWedding();
  const fileRef = useRef();
  const invitationFileRef = useRef();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    bride_name: '', groom_name: '', wedding_date: '',
    estimated_guests: '', budget_target: '', venue: '', location: '',
    average_gift_amount: '', couple_photo_url: '',
    invitation_image_url: '',
  });

  const { data: settings = [] } = useQuery({
    queryKey: ['weddingSettings', user?.email],
    queryFn: () => base44.entities.WeddingSettings.filter({ created_by: user.email }),
    enabled: !!user,
  });

  useEffect(() => {
    const s = settings[0];
    if (s) setForm({
      bride_name: s.bride_name || '', groom_name: s.groom_name || '',
      wedding_date: s.wedding_date || '',
      estimated_guests: s.estimated_guests ?? '', budget_target: s.budget_target ?? '',
      venue: s.venue || '', location: s.location || '',
      average_gift_amount: s.average_gift_amount ?? '',
      couple_photo_url: s.couple_photo_url || '',
      invitation_image_url: s.invitation_image_url || '',
    });
  }, [settings]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    set('couple_photo_url', file_url);
    setUploading(false);
  };

  const handleInvitationUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    set('invitation_image_url', file_url);
    setUploading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = {
      bride_name: form.bride_name || null, groom_name: form.groom_name || null,
      wedding_date: form.wedding_date || null, venue: form.venue || null,
      location: form.location || null,
      estimated_guests: form.estimated_guests !== '' ? Number(form.estimated_guests) : null,
      budget_target: form.budget_target !== '' ? Number(form.budget_target) : null,
      average_gift_amount: form.average_gift_amount !== '' ? Number(form.average_gift_amount) : null,
      couple_photo_url: form.couple_photo_url || null,
      invitation_image_url: form.invitation_image_url || null,
    };
    const existing = settings[0];
    if (existing) await base44.entities.WeddingSettings.update(existing.id, data);
    else await base44.entities.WeddingSettings.create(data);
    // Propagate the invitation image to the linked Event (senders read from Events.invitation_image_url).
    const eventId = existing?.event_id;
    if (eventId && form.invitation_image_url) {
      try { await base44.entities.Events.update(eventId, { invitation_image_url: form.invitation_image_url }); }
      catch (e) { console.warn('Event image update failed:', e.message); }
    }
    queryClient.invalidateQueries({ queryKey: ['weddingSettings'] });
    await refreshWedding();
    setLoading(false);
    navigate('/Dashboard');
  };

  const isEdit = settings.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-rose-500 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg">
              <Heart className="w-7 h-7 text-white fill-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-1">PlanTheDate</h1>
          <p className="text-gray-500 text-sm">{isEdit ? 'עדכן פרטי החתונה' : 'ברוכים הבאים! בואו נתחיל לתכנן'}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-rose-100 p-8" dir="rtl">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Photo upload */}
            <div className="flex flex-col items-center">
              <div className="relative group w-24 h-24 mb-2">
                {form.couple_photo_url ? (
                  <img src={form.couple_photo_url} alt="תמונת הזוג" className="w-full h-full rounded-2xl object-cover shadow border-2 border-rose-100" />
                ) : (
                  <div className="w-full h-full rounded-2xl bg-rose-50 border-2 border-dashed border-rose-200 flex items-center justify-center">
                    <Heart className="w-8 h-8 text-rose-300 fill-rose-200" />
                  </div>
                )}
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="absolute inset-0 rounded-2xl bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploading ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </div>
              <p className="text-xs text-gray-400">לחץ להוספת תמונת הזוג</p>
            </div>

            {/* Invitation image upload */}
            <div className="flex flex-col items-center">
              <div className="relative group w-24 h-24 mb-2">
                {form.invitation_image_url ? (
                  <img src={form.invitation_image_url} alt="תמונת הזמנה" className="w-full h-full rounded-2xl object-cover shadow border-2 border-rose-100" />
                ) : (
                  <div className="w-full h-full rounded-2xl bg-rose-50 border-2 border-dashed border-rose-200 flex items-center justify-center">
                    <Camera className="w-8 h-8 text-rose-300" />
                  </div>
                )}
                <button type="button" onClick={() => invitationFileRef.current?.click()}
                  className="absolute inset-0 rounded-2xl bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploading ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
                </button>
                <input ref={invitationFileRef} type="file" accept="image/*" className="hidden" onChange={handleInvitationUpload} />
              </div>
              <p className="text-xs text-gray-400">תמונת ההזמנה (נשלחת בוואטסאפ)</p>
              {!form.invitation_image_url && (
                <p className="text-xs text-rose-500 mt-1">יש להעלות תמונת הזמנה לפני שליחת הודעה עם תמונה</p>
              )}
            </div>

            {/* Names */}
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Heart className="w-3.5 h-3.5 text-rose-400" /> הזוג המאושר
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-gray-600">👰 שם הכלה</Label>
                  <Input className="mt-1" placeholder="שם הכלה" value={form.bride_name} onChange={e => set('bride_name', e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-gray-600">🤵 שם החתן</Label>
                  <Input className="mt-1" placeholder="שם החתן" value={form.groom_name} onChange={e => set('groom_name', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Date */}
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-rose-400" /> תאריך החתונה
              </h2>
              <Input type="date" value={form.wedding_date} onChange={e => set('wedding_date', e.target.value)} />
            </div>

            {/* Venue */}
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-rose-400" /> מיקום (אופציונלי)
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-gray-600">שם האולם</Label>
                  <Input className="mt-1" placeholder="שם האולם" value={form.venue} onChange={e => set('venue', e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-gray-600">עיר / מיקום</Label>
                  <Input className="mt-1" placeholder="עיר" value={form.location} onChange={e => set('location', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Numbers */}
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-rose-400" /> תכנון ראשוני
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-gray-600">אורחים משוערים</Label>
                  <Input className="mt-1" type="number" min="0" placeholder="200" value={form.estimated_guests} onChange={e => set('estimated_guests', e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-gray-600 flex items-center gap-1"><DollarSign className="w-3 h-3" /> יעד תקציב (₪)</Label>
                  <Input className="mt-1" type="number" min="0" placeholder="100,000" value={form.budget_target} onChange={e => set('budget_target', e.target.value)} />
                </div>
              </div>
              <div className="mt-3">
                <Label className="text-xs text-gray-600">ממוצע מתנה לאורח (₪)</Label>
                <Input className="mt-1" type="number" min="0" placeholder="150" value={form.average_gift_amount} onChange={e => set('average_gift_amount', e.target.value)} />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full bg-rose-500 hover:bg-rose-600 text-white h-11 font-semibold rounded-xl">
              {loading ? 'שומר...' : isEdit ? 'שמור שינויים' : 'צור תכנית חתונה →'}
            </Button>
          </form>
        </div>

        {/* Account Settings — only shown in edit mode */}
        {isEdit && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-1" dir="rtl">
              <Settings className="w-4 h-4 text-rose-400" />
              <h2 className="text-sm font-semibold text-gray-600">הגדרות חשבון</h2>
            </div>
            <ChangePasswordSection />
            <LinkedEmailsSection user={user} />
            {activeWedding && isOwner && <PlanningTeamSection />}
          </div>
        )}
      </div>
    </div>
  );
}