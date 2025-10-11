import { Calendar } from "lucide-react";
import { format, addDays } from "date-fns";

export function getCurrentPayrollPeriod() {
  // First pay period: 9/26 - 10/10 (paydate 10/17) - 15 calendar days
  // Subsequent periods: every 14 days
  const firstPeriodStart = new Date(2025, 8, 26); // Sept 26, 2025
  const firstPeriodEnd = new Date(2025, 9, 10); // Oct 10, 2025
  
  const today = new Date();
  const daysSinceFirstStart = Math.floor((today.getTime() - firstPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
  
  let currentPeriodStart, currentPeriodEnd;
  
  // First period is special (15 calendar days: 9/26 - 10/10)
  if (daysSinceFirstStart < 15) {
    currentPeriodStart = firstPeriodStart;
    currentPeriodEnd = firstPeriodEnd;
  } else {
    // After first period, periods are 14 days each starting from 10/11
    const secondPeriodStart = new Date(2025, 9, 11); // Oct 11, 2025
    const daysSinceSecondStart = Math.floor((today.getTime() - secondPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
    const periodsSinceSecond = Math.floor(daysSinceSecondStart / 14);
    
    currentPeriodStart = addDays(secondPeriodStart, periodsSinceSecond * 14);
    currentPeriodEnd = addDays(currentPeriodStart, 13);
  }
  
  // Paydate is 7 days after period end (one week later)
  const payDate = addDays(currentPeriodEnd, 7);
  
  return {
    start: currentPeriodStart,
    end: currentPeriodEnd,
    payDate: payDate,
  };
}

export function PayrollPeriodDisplay() {
  const period = getCurrentPayrollPeriod();
  
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="payroll-period">
      <Calendar className="h-4 w-4" />
      <span>
        Pay Period: <span className="font-medium text-foreground font-mono">
          {format(period.start, 'M/d')} - {format(period.end, 'M/d')}
        </span>
        {' • '}
        <span className="text-muted-foreground">Paydate:</span>{' '}
        <span className="font-medium text-foreground font-mono">
          {format(period.payDate, 'M/d/yy')}
        </span>
      </span>
    </div>
  );
}
