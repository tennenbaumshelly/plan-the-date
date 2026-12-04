import { toast } from '@/components/ui/use-toast';

const FRIENDLY = [
  [/Failed to fetch|NetworkError|timed out/i, 'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.'],
  [/row-level security|permission denied|403/i, 'אין הרשאה לפעולה הזו.'],
  [/Authentication required|401|JWT/i, 'פג תוקף ההתחברות. התחברו מחדש.'],
];

/** Show a readable error toast instead of leaving a button spinning forever. */
export function reportError(err, title = 'הפעולה נכשלה') {
  console.error(err);
  const raw = err?.response?.data?.error || err?.message || String(err);
  const friendly = FRIENDLY.find(([re]) => re.test(raw))?.[1];
  toast({ title, description: friendly || raw, variant: 'destructive' });
}
