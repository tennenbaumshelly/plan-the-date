import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { MessageSquarePlus, X, Upload, Loader2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const TYPE_OPTIONS = [
  { value: 'bug',        label: '🐛 Bug Report' },
  { value: 'suggestion', label: '💡 Suggestion' },
  { value: 'question',   label: '❓ Question' },
];

export default function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('bug');
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const location = useLocation();

  const reset = () => { setOpen(false); setMessage(''); setType('bug'); setScreenshot(null); setDone(false); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setLoading(true);
    try {
      const user = await base44.auth.me();
      let screenshot_url = null;
      if (screenshot) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file: screenshot });
        screenshot_url = file_url;
      }
      await base44.entities.FeedbackReport.create({
        user_name: user?.full_name || '',
        user_email: user?.email || '',
        page: location.pathname,
        report_type: type,
        message,
        screenshot_url,
        status: 'new',
      });
      setDone(true);
      setTimeout(reset, 2000);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <>
      {/* Trigger button in sidebar footer — rendered via Layout */}
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-1.5 text-xs text-gray-400 hover:text-rose-500 transition-colors py-1"
      >
        <MessageSquarePlus className="w-3.5 h-3.5" />
        Report a problem / Suggest
      </button>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={reset} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" dir="rtl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-800 text-base">דיווח / הצעה</h2>
              <button onClick={reset} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {done ? (
              <div className="text-center py-6">
                <div className="text-4xl mb-2">✅</div>
                <p className="text-green-700 font-medium">תודה! הדיווח שלך נשלח בהצלחה.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1.5">סוג הדיווח</label>
                  <div className="flex gap-2 flex-wrap">
                    {TYPE_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setType(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs transition-colors border ${
                          type === opt.value
                            ? 'bg-rose-50 border-rose-300 text-rose-700 font-medium'
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-1.5">תיאור</label>
                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    rows={4}
                    required
                    placeholder="תאר את הבעיה או ההצעה..."
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-rose-400 resize-none placeholder-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-1.5">צרף צילום מסך (אופציונלי)</label>
                  <label className="flex items-center gap-2 cursor-pointer px-3 py-2 border border-dashed border-gray-300 rounded-xl hover:border-rose-400 transition-colors">
                    <Upload className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-500">{screenshot ? screenshot.name : 'בחר קובץ...'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => setScreenshot(e.target.files[0] || null)}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading || !message.trim()}
                  className="w-full bg-rose-500 hover:bg-rose-600 text-white font-medium py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? 'שולח...' : 'שלח דיווח'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}