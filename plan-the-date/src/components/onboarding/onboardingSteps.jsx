// Onboarding steps configuration.
// Each step targets a CSS selector on the page.
// Add new steps here — the walkthrough reads this array dynamically.

export const ONBOARDING_STEPS = [
  {
    id: 'dashboard',
    title: '👋 ברוכים הבאים ל-PlanTheDate!',
    description: 'זהו לוח הבקרה שלך — כאן תמצאו סקירה מהירה של כל מצב התכנון: אורחים, תקציב, ספקים ומשימות.',
    selector: null, // center modal, no highlight
  },
  {
    id: 'guests',
    title: '👥 ניהול אורחים',
    description: 'כאן תוכלו להוסיף אורחים, לעקוב אחרי אישורי הגעה ולשלוח הזמנות WhatsApp.',
    selector: '[data-tour="nav-guests"]',
  },
  {
    id: 'messaging',
    title: '💬 שליחת הזמנות',
    description: 'שלחו הזמנות RSVP, תזכורות ועדכונים לאורחים דרך WhatsApp ישירות מהמערכת.',
    selector: '[data-tour="nav-messaging"]',
  },
  {
    id: 'budget',
    title: '💰 תקציב וספקים',
    description: 'עקבו אחרי ההוצאות, הספקים והתשלומים כדי שלא תחרגו מהתקציב.',
    selector: '[data-tour="nav-budget"]',
  },
  {
    id: 'setup',
    title: '⚙️ הגדרות החתונה',
    description: 'הזינו את פרטי האירוע (תאריך, מקום, שמות) כדי שהמערכת תוכל להתאים את ההזמנות אוטומטית.',
    selector: '[data-tour="nav-setup"]',
  },
];

// Help mode tooltips per page (keyed by pathname)
export const HELP_TOOLTIPS = {
  '/Dashboard': [
    { selector: '[data-tour="stats-cards"]', title: 'סטטיסטיקות', description: 'מבט-על על מצב האורחים והתקציב.' },
    { selector: '[data-tour="quick-actions"]', title: 'פעולות מהירות', description: 'קיצורי דרך לפעולות הנפוצות ביותר.' },
  ],
  '/GuestManagement': [
    { selector: '[data-tour="add-guest-btn"]', title: 'הוספת אורחים', description: 'הוסיפו אורח יחיד או ייבאו קבוצה בבת אחת.' },
    { selector: '[data-tour="guest-table"]', title: 'טבלת האורחים', description: 'לחצו על שורה כדי לערוך פרטים ישירות.' },
  ],
  '/Messaging': [
    { selector: '[data-tour="send-wizard-btn"]', title: 'שליחת הזמנה', description: 'פתחו את האשף לשליחת הזמנות RSVP.' },
    { selector: '[data-tour="monitor-btn"]', title: 'מוניטור', description: 'מעקב בזמן אמת אחרי שליחת ההודעות.' },
  ],
};