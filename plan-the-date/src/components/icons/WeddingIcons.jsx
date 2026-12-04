import {
  Users, DollarSign, Store, CheckSquare, LayoutDashboard, Settings,
  Heart, Mail, Bell, Calendar, Camera, Music, Flower2, Car,
  Utensils, Scissors, Sparkles, ShoppingBag, Video, Package,
  Building2, Send, UserPlus, Plus, ClipboardList, MessageSquare
} from 'lucide-react';

const ICON_CONFIG = {
  dashboard:   { icon: LayoutDashboard, bg: 'bg-rose-100',    color: 'text-rose-600' },
  guests:      { icon: Users,           bg: 'bg-blue-100',    color: 'text-blue-600' },
  guestList:   { icon: ClipboardList,   bg: 'bg-sky-100',     color: 'text-sky-600' },
  budget:      { icon: DollarSign,      bg: 'bg-emerald-100', color: 'text-emerald-600' },
  vendors:     { icon: Store,           bg: 'bg-violet-100',  color: 'text-violet-600' },
  tasks:       { icon: CheckSquare,     bg: 'bg-purple-100',  color: 'text-purple-600' },
  settings:    { icon: Settings,        bg: 'bg-gray-200',    color: 'text-gray-700' },
  invitation:  { icon: Mail,            bg: 'bg-amber-100',   color: 'text-amber-600' },
  reminder:    { icon: Bell,            bg: 'bg-orange-100',  color: 'text-orange-600' },
  calendar:    { icon: Calendar,        bg: 'bg-teal-100',    color: 'text-teal-600' },
  heart:       { icon: Heart,           bg: 'bg-rose-100',    color: 'text-rose-600' },
  venue:       { icon: Building2,       bg: 'bg-rose-100',    color: 'text-rose-600' },
  catering:    { icon: Utensils,        bg: 'bg-orange-100',  color: 'text-orange-600' },
  photography: { icon: Camera,          bg: 'bg-violet-100',  color: 'text-violet-600' },
  music:       { icon: Music,           bg: 'bg-pink-100',    color: 'text-pink-600' },
  flowers:     { icon: Flower2,         bg: 'bg-emerald-100', color: 'text-emerald-600' },
  transport:   { icon: Car,             bg: 'bg-slate-200',   color: 'text-slate-700' },
  hair:        { icon: Scissors,        bg: 'bg-teal-100',    color: 'text-teal-600' },
  makeup:      { icon: Sparkles,        bg: 'bg-fuchsia-100', color: 'text-fuchsia-600' },
  dress:       { icon: ShoppingBag,     bg: 'bg-rose-100',    color: 'text-rose-600' },
  video:       { icon: Video,           bg: 'bg-blue-100',    color: 'text-blue-600' },
  other:       { icon: Package,         bg: 'bg-gray-200',    color: 'text-gray-600' },
  addGuest:    { icon: UserPlus,        bg: 'bg-rose-100',    color: 'text-rose-600' },
  addVendor:   { icon: Store,           bg: 'bg-teal-100',    color: 'text-teal-600' },
  addTask:     { icon: CheckSquare,     bg: 'bg-purple-100',  color: 'text-purple-600' },
  addExpense:  { icon: DollarSign,      bg: 'bg-emerald-100', color: 'text-emerald-600' },
  send:        { icon: Send,            bg: 'bg-blue-100',    color: 'text-blue-600' },
  messaging:   { icon: MessageSquare,   bg: 'bg-rose-100',    color: 'text-rose-600' },
  add:         { icon: Plus,            bg: 'bg-gray-200',    color: 'text-gray-600' },
};

export function WeddingIcon({ type, size = 40, className = '' }) {
  const config = ICON_CONFIG[type];
  if (!config) return null;
  const Icon = config.icon;
  const iconSize = Math.round(size * 0.44);
  return (
    <div
      className={`rounded-full ${config.bg} flex items-center justify-center flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <Icon style={{ width: iconSize, height: iconSize }} className={config.color} strokeWidth={2} />
    </div>
  );
}

export default WeddingIcon;