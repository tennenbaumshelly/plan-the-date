import { useState, useEffect } from 'react';
import { X, ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ONBOARDING_STEPS } from './onboardingSteps';

function getElementRect(selector) {
  if (!selector) return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

export default function OnboardingWalkthrough({ onFinish }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);

  const current = ONBOARDING_STEPS[step];
  const isLast = step === ONBOARDING_STEPS.length - 1;

  useEffect(() => {
    const r = getElementRect(current.selector);
    setRect(r);
    if (r) {
      document.querySelector(current.selector)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [step, current.selector]);

  return (
    <div className="fixed inset-0 z-50" dir="rtl">
      {/* Dark overlay with cutout */}
      <div className="absolute inset-0 bg-black/60 pointer-events-none" />

      {/* Highlight box */}
      {rect && (
        <div
          className="absolute rounded-xl ring-4 ring-rose-400 ring-offset-2 pointer-events-none transition-all duration-300 z-10"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      )}

      {/* Step card */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[90vw] max-w-sm bg-white rounded-2xl shadow-2xl p-6 z-20">
        {/* Progress dots */}
        <div className="flex justify-center gap-1.5 mb-4">
          {ONBOARDING_STEPS.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-all ${i === step ? 'bg-rose-500 w-4' : 'bg-gray-200'}`}
            />
          ))}
        </div>

        <h3 className="text-base font-bold text-gray-900 mb-1">{current.title}</h3>
        <p className="text-sm text-gray-500 leading-relaxed mb-5">{current.description}</p>

        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onFinish} className="text-gray-400 text-xs">
            <X className="w-3.5 h-3.5 ml-1" /> דלג
          </Button>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="outline" size="sm" onClick={() => setStep(s => s - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
            )}
            <Button
              size="sm"
              className="bg-rose-500 hover:bg-rose-600 text-white"
              onClick={() => isLast ? onFinish() : setStep(s => s + 1)}
            >
              {isLast ? 'סיום 🎉' : 'הבא'}
              {!isLast && <ChevronRight className="w-4 h-4 mr-1" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}