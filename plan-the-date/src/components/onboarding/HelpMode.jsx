import { useEffect, useState, useRef, useCallback } from 'react';
import { X, HelpCircle } from 'lucide-react';
import { useHelpMode } from '@/lib/HelpModeContext';

// Popup shown near clicked element
function HelpPopup({ title, description, rect, onClose }) {
  const popupRef = useRef(null);

  if (!rect) return null;

  // Position: prefer below, fall back to above
  const spaceBelow = window.innerHeight - rect.bottom;
  const top = spaceBelow > 160 ? rect.bottom + 10 : rect.top - 130;
  const left = Math.max(10, Math.min(rect.left + rect.width / 2 - 130, window.innerWidth - 270));

  return (
    <div
      data-help-ui
      ref={popupRef}
      className="fixed z-[9999] w-64 bg-white border border-rose-100 rounded-2xl shadow-2xl p-4 text-right"
      style={{ top, left }}
      dir="rtl"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="bg-rose-50 rounded-lg p-1.5">
          <HelpCircle className="w-4 h-4 text-rose-500" />
        </div>
        <button onClick={onClose} className="text-gray-300 hover:text-gray-500 mt-0.5">
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="font-semibold text-sm text-gray-800 mb-1">{title}</p>
      <p className="text-xs text-gray-500 leading-relaxed">{description}</p>
      {/* Arrow */}
      <div
        className="absolute w-3 h-3 bg-white border-l border-t border-rose-100 rotate-45"
        style={{
          top: spaceBelow > 160 ? -7 : 'auto',
          bottom: spaceBelow > 160 ? 'auto' : -7,
          left: Math.min(rect.left + rect.width / 2 - left - 6, 230),
          transform: spaceBelow > 160 ? 'rotate(45deg)' : 'rotate(225deg)',
        }}
      />
    </div>
  );
}

// Highlight ring around an element
function HighlightRing({ rect }) {
  if (!rect) return null;
  return (
    <div
      className="fixed pointer-events-none z-[9998] rounded-xl transition-all duration-200"
      style={{
        top: rect.top - 4,
        left: rect.left - 4,
        width: rect.width + 8,
        height: rect.height + 8,
        boxShadow: '0 0 0 2px #f43f5e, 0 0 12px 2px rgba(244,63,94,0.25)',
      }}
    />
  );
}

export default function HelpMode() {
  const { isHelpMode, setHelpMode } = useHelpMode();
  const [popup, setPopup] = useState(null);
  const overlayRef = useRef(null);

  const openHelpForPoint = useCallback((x, y) => {
    // Temporarily hide overlay so elementFromPoint hits the real DOM
    if (overlayRef.current) overlayRef.current.style.pointerEvents = 'none';
    const underEl = document.elementFromPoint(x, y);
    if (overlayRef.current) overlayRef.current.style.pointerEvents = 'auto';

    if (!underEl) { setPopup(null); return; }
    const helpEl = underEl.closest('[data-help-title]');
    if (!helpEl) { setPopup(null); return; }

    const rect = helpEl.getBoundingClientRect();
    setPopup({
      title: helpEl.getAttribute('data-help-title'),
      description: helpEl.getAttribute('data-help-description') || '',
      rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height, bottom: rect.bottom },
    });
  }, []);

  // Block any clicks that escape the overlay (e.g. portals/modals), except HelpMode's own UI
  useEffect(() => {
    if (!isHelpMode) return;
    const handler = (e) => {
      // Allow clicks inside HelpMode's own banner/popup (they have data-help-ui attribute)
      if (e.target.closest('[data-help-ui]')) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };
    document.addEventListener('click', handler, true);
    document.addEventListener('mousedown', handler, true);
    return () => {
      document.removeEventListener('click', handler, true);
      document.removeEventListener('mousedown', handler, true);
    };
  }, [isHelpMode]);

  // Add highlight css class to all help-annotated elements
  useEffect(() => {
    const els = document.querySelectorAll('[data-help-title]');
    if (isHelpMode) {
      els.forEach(el => el.classList.add('help-mode-highlight'));
    } else {
      els.forEach(el => el.classList.remove('help-mode-highlight'));
      setPopup(null);
    }
    return () => els.forEach(el => el.classList.remove('help-mode-highlight'));
  }, [isHelpMode]);

  if (!isHelpMode) return null;

  return (
    <>
      {/* Full-page transparent overlay — absorbs all pointer events */}
      <div
        ref={overlayRef}
        className="fixed inset-0 z-[9990] cursor-help"
        style={{ background: 'transparent' }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          openHelpForPoint(e.clientX, e.clientY);
        }}
      />

      {/* Top banner */}
      <div data-help-ui className="fixed top-0 left-0 right-0 z-[9997] bg-rose-500 text-white flex items-center justify-between px-4 py-2 text-sm shadow-lg" dir="rtl">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4" />
          <span className="font-medium">מצב הדרכה פעיל</span>
          <span className="text-rose-200 hidden sm:inline">— לחצו על אלמנט כלשהו כדי לראות הסבר</span>
        </div>
        <button
          onClick={() => setHelpMode(false)}
          className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 rounded-lg px-3 py-1 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          <span>יציאה</span>
        </button>
      </div>

      {/* Highlight ring around hovered/clicked element */}
      {popup && <HighlightRing rect={popup.rect} />}

      {/* Help popup */}
      {popup && (
        <HelpPopup
          title={popup.title}
          description={popup.description}
          rect={popup.rect}
          onClose={() => setPopup(null)}
        />
      )}
    </>
  );
}