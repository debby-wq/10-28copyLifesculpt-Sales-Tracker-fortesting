import { Calendar } from "lucide-react";
import { format, addDays } from "date-fns";

function getCurrentPayrollPeriod() {
  const startDate = new Date(2025, 9, 17); // Oct 17, 2025
  const today = new Date();
  const daysSinceStart = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const periodsSinceStart = Math.floor(daysSinceStart / 14);
  
  const currentPeriodStart = addDays(startDate, periodsSinceStart * 14);
  const currentPeriodEnd = addDays(currentPeriodStart, 13);
  
  return {
    start: currentPeriodStart,
    end: currentPeriodEnd,
  };
}

export function PayrollPeriodDisplay() {
  const period = getCurrentPayrollPeriod();
  
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="payroll-period">
      <Calendar className="h-4 w-4" />
      <span>
        Pay Period: <span className="font-medium text-foreground font-mono">
          {format(period.start, 'MMM d')} - {format(period.end, 'MMM d, yyyy')}
        </span>
      </span>
    </div>
  );
}
