import { Calendar } from "lucide-react";
import { format, addDays } from "date-fns";

function getCurrentPayrollPeriod() {
  // First pay period starts 9/26/2025 (Sept 26 - Oct 10, paydate Oct 17)
  const firstPeriodStart = new Date(2025, 8, 26); // Sept 26, 2025
  const today = new Date();
  const daysSinceStart = Math.floor((today.getTime() - firstPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
  const periodsSinceStart = Math.floor(daysSinceStart / 14);
  
  const currentPeriodStart = addDays(firstPeriodStart, periodsSinceStart * 14);
  const currentPeriodEnd = addDays(currentPeriodStart, 13);
  
  // Paydate is 7 days after period end (first paydate is 10/17/2025)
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
