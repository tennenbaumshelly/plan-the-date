import { useState, useRef } from 'react';
import { differenceInDays, format } from 'date-fns';
import { Heart, MapPin, Calendar, Camera, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';

export default function WeddingHero({ settings, onRefresh }) {
  const { bride_name, groom_name, wedding_date, venue, location, couple_photo_url, id: settingsId } = settings || {};
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const hasSetup = bride_name || groom_name || wedding_date;
  const title = bride_name && groom_name ? `${bride_name} & ${groom_name}` : bride_name || groom_name || 'החתונה שלנו';

  let daysLeft = null;
  if (wedding_date) daysLeft = differenceInDays(new Date(wedding_date), new Date());

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !settingsId) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    await base44.entities.WeddingSettings.update(settingsId, { couple_photo_url: file_url });
    setUploading(false);
    if (onRefresh) onRefresh();
  };

  if (!hasSetup) {
    return (
      <div className="bg-gradient-to-r from-rose-100 via-pink-50 to-rose-100 rounded-2xl p-10 text-center border border-rose-200">
        <Heart className="w-12 h-12 text-rose-400 fill-rose-300 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-700 mb-2">ברוכים הבאים ל-PlanTheDate</h2>
        <p className="text-gray-500 text-sm mb-5">הגדר את פרטי החתונה שלך כדי להתחיל לתכנן</p>
        <Button asChild className="bg-rose-500 hover:bg-rose-600 text-white">
          <Link to="/Setup">צור תכנית חתונה →</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="relative bg-gradient-to-r from-rose-50 via-pink-50 to-rose-50 rounded-2xl overflow-hidden border border-rose-100 shadow-sm">
      <Heart className="absolute -bottom-8 -left-8 w-48 h-48 text-rose-200/40 fill-rose-200/30" />
      <Heart className="absolute top-0 right-0 w-24 h-24 text-rose-200/30 fill-rose-200/20" />

      <div className="relative flex flex-wrap md:flex-nowrap items-center gap-6 p-6 md:p-8">
        {/* Photo */}
        <div className="flex-shrink-0">
          <div className="relative group w-24 h-24 md:w-32 md:h-32">
            {couple_photo_url ? (
              <img src={couple_photo_url} alt="תמונת הזוג"
                className="w-full h-full rounded-2xl object-cover shadow-md border-2 border-rose-200/60" />
            ) : (
              <div className="w-full h-full rounded-2xl bg-rose-100/60 flex items-center justify-center border-2 border-dashed border-rose-200">
                <Heart className="w-10 h-10 text-rose-300 fill-rose-200" />
              </div>
            )}
            <button onClick={() => fileRef.current?.click()}
              className="absolute inset-0 rounded-2xl bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              {uploading ? <Loader2 className="w-6 h-6 text-white animate-spin" /> : <Camera className="w-6 h-6 text-white" />}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoUpload} />
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-rose-400 text-xs font-medium uppercase tracking-wider mb-1">Wedding of</p>
          <h1 className="text-2xl md:text-3xl font-bold mb-2 truncate text-gray-800">{title}</h1>
          {wedding_date && (
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Calendar className="w-4 h-4 flex-shrink-0 text-rose-400" />
              {format(new Date(wedding_date), 'MMMM d, yyyy')}
            </div>
          )}
          {(venue || location) && (
            <div className="flex items-center gap-2 text-gray-400 text-xs">
              <MapPin className="w-3 h-3 flex-shrink-0 text-rose-300" />
              {[venue, location].filter(Boolean).join(' • ')}
            </div>
          )}
          <Button asChild size="sm" className="mt-3 bg-white/80 hover:bg-white text-gray-600 border border-rose-200 h-7 text-xs shadow-sm">
            <Link to="/Setup">ערוך פרטים</Link>
          </Button>
        </div>

        {/* Countdown */}
        {daysLeft !== null && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl px-5 py-4 text-center flex-shrink-0 border border-rose-100 shadow-sm">
            {daysLeft > 0 ? (
              <>
                <div className="text-4xl font-bold text-gray-800">{daysLeft}</div>
                <div className="text-gray-400 text-xs mt-1">ימים עד החתונה</div>
              </>
            ) : daysLeft === 0 ? (
              <><div className="text-3xl">🎉</div><div className="text-gray-400 text-xs">יום החתונה!</div></>
            ) : (
              <><div className="text-3xl font-bold text-gray-800">{Math.abs(daysLeft)}</div><div className="text-gray-400 text-xs">ימים עברו</div></>
            )}
          </div>
        )}
      </div>
    </div>
  );
}