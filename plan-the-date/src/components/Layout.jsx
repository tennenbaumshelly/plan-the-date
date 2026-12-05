import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Heart, Menu, X, HelpCircle, LayoutDashboard, CheckSquare, CalendarDays, Users, MessageCircle, Armchair, Wallet, Store, PartyPopper, Settings, Sparkles } from 'lucide-react';
import { useWedding } from '@/lib/WeddingContext';
import FeedbackButton from '@/components/feedback/FeedbackButton';
import AssistantChat from '@/components/assistant/AssistantChat';
import { cn } from '@/lib/utils';
import { base44 } from '@/api/base44Client';
import OnboardingWalkthrough from '@/components/onboarding/OnboardingWalkthrough';
import HelpMode from '@/components/onboarding/HelpMode';
import { HelpModeProvider, useHelpMode } from '@/lib/HelpModeContext';

const navGroups = [
  { title: 'תכנון', items: [
    { path: '/Dashboard', label: 'לוח בקרה',   icon: LayoutDashboard, tour: 'nav-dashboard' },
    { path: '/Assistant', label: 'העוזר החכם', icon: Sparkles,        tour: 'nav-assistant' },
    { path: '/Tasks',     label: 'משימות',      icon: CheckSquare,     tour: 'nav-tasks' },
    { path: '/Calendar',  label: 'לוח שנה',     icon: CalendarDays,    tour: 'nav-calendar' },
  ]},
  { title: 'אורחים', items: [
    { path: '/GuestManagement', label: 'רשימת אורחים',     icon: Users,          tour: 'nav-guests' },
    { path: '/Messaging',       label: 'הזמנות ואישורים',  icon: MessageCircle,  tour: 'nav-messaging' },
    { path: '/Seating',         label: 'הושבה',            icon: Armchair,       tour: 'nav-seating' },
  ]},
  { title: 'כסף', items: [
    { path: '/Budget',  label: 'תקציב', icon: Wallet, tour: 'nav-budget' },
    { path: '/Vendors', label: 'ספקים', icon: Store,  tour: 'nav-vendors' },
  ]},
];
const bottomItems = [
  { path: '/Events', label: 'אירועים נוספים',          icon: PartyPopper, tour: 'nav-events' },
  { path: '/Setup',  label: 'פרטי החתונה והגדרות',      icon: Settings,    tour: 'nav-setup' },
];

function NavItem({ item, active, onNavigate }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      onClick={onNavigate}
      data-tour={item.tour}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors',
        active
          ? 'bg-rose-100 text-rose-700 font-semibold'
          : 'text-gray-600 hover:bg-rose-50 hover:text-rose-700'
      )}
    >
      <Icon className={cn('w-[18px] h-[18px] flex-shrink-0', active ? 'text-rose-600' : 'text-gray-400')} strokeWidth={2} />
      <span>{item.label}</span>
    </Link>
  );
}

function NavLinks({ onNavigate }) {
  const { pathname } = useLocation();
  return (
    <nav className="flex-1 overflow-y-auto p-3 space-y-5">
      {navGroups.map(group => (
        <div key={group.title}>
          <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-gray-400">{group.title}</div>
          <div className="space-y-0.5">
            {group.items.map(item => (
              <NavItem key={item.path} item={item} active={pathname === item.path} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      ))}
      <div className="pt-3 border-t border-rose-100 space-y-0.5">
        {bottomItems.map(item => (
          <NavItem key={item.path} item={item} active={pathname === item.path} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  );
}

function Brand() {
  const { activeWedding } = useWedding();
  const names = [activeWedding?.bride_name, activeWedding?.groom_name].filter(Boolean).join(' ו');
  const date = activeWedding?.wedding_date ? new Date(activeWedding.wedding_date).toLocaleDateString('he-IL') : '';
  const subtitle = [names, date].filter(Boolean).join(' · ') || 'תכנון החתונה שלכם';
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="bg-gradient-to-br from-rose-500 to-pink-500 w-9 h-9 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
        <Heart className="w-4 h-4 text-white fill-white" />
      </div>
      <div className="min-w-0">
        <div className="font-bold text-gray-900 text-sm leading-tight">PlanTheDate</div>
        <div className="text-xs text-gray-500 truncate">{subtitle}</div>
      </div>
    </div>
  );
}

function Layout() {
  const { pathname } = useLocation();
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
    <div className="min-h-screen bg-rose-50/40" dir="rtl">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-white border-l border-rose-100/60 fixed right-0 top-0 h-full z-20 shadow-sm">
        <div className="p-5 border-b border-rose-100/60">
          <Brand />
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
          <aside className="absolute top-0 right-0 h-full w-64 bg-white flex flex-col shadow-2xl">
            <div className="p-5 border-b border-rose-100 flex items-center justify-between">
              <Brand />
              <button onClick={() => setMobileOpen(false)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="md:mr-60 pt-14 md:pt-0 min-h-screen">
        <Outlet />
      </main>

      {/* Onboarding Walkthrough */}
      {showOnboarding && <OnboardingWalkthrough onFinish={finishOnboarding} />}
      {pathname !== '/Assistant' && <AssistantChat />}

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