import { useNavigate } from 'react-router-dom';
import WeddingIcon from '@/components/icons/WeddingIcons';

const actions = [
  { label: 'הוסף אורח',   iconType: 'addGuest',   path: '/GuestManagement',
    helpTitle: 'הוספת אורח', helpDesc: 'עברו לדף ניהול האורחים להוספת אורח חדש לרשימת המוזמנים.' },
  { label: 'ניהול הזמנות', iconType: 'invitation',  path: '/Messaging',
    helpTitle: 'ניהול הזמנות', helpDesc: 'שלחו הזמנות RSVP ותזכורות לאורחים דרך WhatsApp.' },
  { label: 'הוסף ספק',   iconType: 'addVendor',   path: '/Vendors',
    helpTitle: 'הוספת ספק', helpDesc: 'עברו לדף הספקים להוספת ספק חדש ולניהול החוזים.' },
  { label: 'הוסף הוצאה', iconType: 'addExpense',  path: '/Budget',
    helpTitle: 'הוספת הוצאה', helpDesc: 'עברו לדף התקציב להוספת פריט הוצאה ולמעקב אחרי התשלומים.' },
  { label: 'הוסף משימה', iconType: 'addTask',     path: '/Tasks',
    helpTitle: 'הוספת משימה', helpDesc: 'עברו לדף המשימות להוספת משימה חדשה ולמעקב אחרי ההתקדמות.' },
];

export default function QuickActions() {
  const navigate = useNavigate();
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-600 mb-3">פעולות מהירות</h3>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
        {actions.map(({ label, iconType, path, helpTitle, helpDesc }) => (
          <button key={label} onClick={() => navigate(path)}
            data-help-title={helpTitle}
            data-help-description={helpDesc}
            className="bg-white border border-gray-100 rounded-2xl p-4 flex flex-col items-center gap-2.5 transition-all hover:shadow-md hover:border-rose-200">
            <WeddingIcon type={iconType} size={40} />
            <span className="text-xs font-medium text-gray-600 text-center leading-tight">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}