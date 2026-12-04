import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Heart, Menu, X, HelpCircle } from 'lucide-react';
import FeedbackButton from '@/components/feedback/FeedbackButton';
import AssistantChat from '@/components/assistant/AssistantChat';
import { cn } from '@/lib/utils';
import WeddingIcon from '@/components/icons/WeddingIcons';
import { base44 } from '@/api/base44Client';
import OnboardingWalkthrough from '@/components/onboarding/OnboardingWalkthrough';
import HelpMode from '@/components/onboarding/HelpMode';
import { HelpModeProvider, useHelpMode } from '@/lib/HelpModeContext';

const navItems = [
  { path: '/Dashboard',       label: 'לוח בקרה',    iconType: 'dashboard',  tour: 'nav-dashboard' },
  { path: '/GuestManagement', label: 'ניהול אורחים', iconType: 'guests',     tour: 'nav-guests' },
  { path: '/Budget',          label: 'תקציב',        iconType: 'budget',     tour: 'nav-budget' },
  { path: '/Vendors',         label: 'ספקים',        iconType: 'vendors',    tour: 'nav-vendors' },
  { path: '/Tasks',           label: 'משימות',       iconType: 'tasks',      tour: 'nav-tasks' },
  { path: '/Calendar',        label: 'לוח שנה',      iconType: 'calendar',   tour: 'nav-calendar' },
  { path: '/Messaging',       label: 'הודעות',        iconType: 'messaging',  tour: 'nav-messaging' },
  { path: '/Seating',         label: 'הושבה',         iconType: 'guests',     tour: 'nav-seating' },
  { path: '/Events',          label: 'אירועים',        iconType: 'settings',   tour: 'nav-events' },
  { path: '/Setup',           label: 'הגדרות',       iconType: 'settings',   tour: 'nav-setup' },
];

function NavLinks({ onNavigate }) {
  const { pathname } = useLocation();
  return (
    <nav className="flex-1 p-3 space-y-1">
      {navItems.map(({ path, label, iconType, tour }) => {
        const active = pathname === path;
        return (
          <Link
            key={path}
            to={path}
            onClick={onNavigate}
            data-tour={tour}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all',
              active
                ? 'bg-rose-50 text-rose-700 font-semibold shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            )}
          >
            <WeddingIcon type={iconType} size={32} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { isHelpMode, setHelpMode } = useHelpMode();

  // Check if user needs onboarding
  useEffect(() => {
    base44.auth.me().then(user => {
      if (user && !user.has_seen_onboarding) {
        setShowOnboarding(true);
      }
    }).catch(() => {});
  }, []);

  const finishOnboarding = async () => {
    setShowOnboarding(false);
    try {
      await base44.auth.updateMe({ has_seen_onboarding: true });
    } catch (e) {
      console.warn('Failed to save onboarding state', e);
    }
  };

  const restartOnboarding = async () => {
    try {
      await base44.auth.updateMe({ has_seen_onboarding: false });
    } catch (e) {}
    setShowOnboarding(true);
  };

  return (
    <div className="min-h-screen bg-stone-50/60" dir="rtl">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-white border-l border-rose-100/60 fixed right-0 top-0 h-full z-20 shadow-sm">
        <div className="p-5 border-b border-rose-100/60">
          <div className="flex items-center gap-2.5">
            <div className="bg-rose-500 w-9 h-9 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
              <Heart className="w-4 h-4 text-white fill-white" />
            </div>
            <div>
              <div className="font-bold text-gray-800 text-sm leading-tight">PlanTheDate</div>
              <div className="text-xs text-gray-400">Wedding Planner</div>
            </div>
          </div>
        </div>
        <NavLinks />
        <div className="p-4 border-t border-rose-100/60 space-y-2">
          <button
            onClick={() => setHelpMode(true)}
            className={`w-full flex items-center justify-center gap-1.5 text-xs transition-colors py-1 ${isHelpMode ? 'text-rose-500 font-semibold' : 'text-gray-400 hover:text-rose-500'}`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {isHelpMode ? 'מצב הדרכה פעיל' : 'מדריך למשתמש'}
          </button>
          <button
            onClick={restartOnboarding}
            className="w-full text-xs text-gray-300 hover:text-gray-500 transition-colors"
          >
            הפעל מחדש את ההדרכה
          </button>
          <FeedbackButton />
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 bg-white border-b border-rose-100 z-20 flex items-center justify-between px-4 h-14 shadow-sm">
        <button onClick={() => setMobileOpen(true)} className="p-1 rounded-lg hover:bg-gray-100">
          <Menu className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex items-center gap-2">
          <div className="bg-rose-500 w-7 h-7 rounded-lg flex items-center justify-center">
            <Heart className="w-3.5 h-3.5 text-white fill-white" />
          </div>
          <span className="font-bold text-gray-800 text-sm">PlanTheDate</span>
        </div>
        <button onClick={() => setHelpMode(true)} className="p-1 rounded-lg hover:bg-gray-100">
          <HelpCircle className="w-5 h-5 text-gray-500" />
        </button>
      </header>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-30">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute top-0 right-0 h-full w-60 bg-white flex flex-col shadow-2xl">
            <div className="p-5 border-b border-rose-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-rose-500 w-9 h-9 rounded-xl flex items-center justify-center">
                  <Heart className="w-4 h-4 text-white fill-white" />
                </div>
                <span className="font-bold text-gray-800">PlanTheDate</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="md:mr-56 pt-14 md:pt-0 min-h-screen">
        <Outlet />
      </main>

      {/* Onboarding Walkthrough */}
      {showOnboarding && <OnboardingWalkthrough onFinish={finishOnboarding} />}
      <AssistantChat />

      {/* Help Mode (always mounted, manages its own visibility) */}
      <HelpMode />
    </div>
  );
}

// Wrap with context provider
export default function LayoutWithHelp() {
  return (
    <HelpModeProvider>
      <Layout />
    </HelpModeProvider>
  );
}