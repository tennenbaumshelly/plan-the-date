import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWedding } from '@/lib/WeddingContext';
import { format } from 'date-fns';

export default function WeddingSelector() {
  const { accessibleWeddings, selectWedding } = useWedding();

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-50 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-rose-500 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg">
              <Heart className="w-7 h-7 text-white fill-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-1">בחר/י חתונה</h1>
          <p className="text-gray-500 text-sm">יש לך גישה ליותר מחתונה אחת. בחר/י את החתונה שברצונך לנהל.</p>
        </div>

        <div className="space-y-3">
          {accessibleWeddings.map(w => (
            <button
              key={w.id}
              onClick={() => selectWedding(w)}
              className="w-full bg-white border border-rose-100 rounded-2xl p-5 text-right hover:border-rose-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-center gap-4">
                {w.couple_photo_url ? (
                  <img src={w.couple_photo_url} alt="" className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center flex-shrink-0">
                    <Heart className="w-5 h-5 text-rose-300 fill-rose-200" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-800 text-base">
                    {w.bride_name && w.groom_name
                      ? `${w.bride_name} & ${w.groom_name}`
                      : w.bride_name || w.groom_name || 'חתונה ללא שם'}
                  </div>
                  {w.wedding_date && (
                    <div className="text-sm text-gray-500 mt-0.5">
                      {format(new Date(w.wedding_date), 'dd/MM/yyyy')}
                      {w.venue && ` · ${w.venue}`}
                    </div>
                  )}
                  {!w.wedding_date && w.venue && (
                    <div className="text-sm text-gray-500 mt-0.5">{w.venue}</div>
                  )}
                </div>
                <span className="text-rose-400 group-hover:translate-x-[-4px] transition-transform text-lg">←</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}