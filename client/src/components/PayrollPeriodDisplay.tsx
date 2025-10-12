import { Calendar } from "lucide-react";
import { format, addDays, isWithinInterval } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import type { PayrollPeriod } from "@shared/schema";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

interface PayrollPeriodSelectorProps {
  selectedPeriodId: string | null;
  onPeriodChange: (periodId: string | null) => void;
}

export function PayrollPeriodSelector({ selectedPeriodId, onPeriodChange }: PayrollPeriodSelectorProps) {
  const { data: periods, isLoading } = useQuery<PayrollPeriod[]>({
    queryKey: ["/api/payroll-periods"],
  });

  const currentPeriod = getCurrentPayrollPeriod();
  const today = new Date();

  // Find which period is current based on today's date
  const currentPeriodInDb = periods?.find(period => 
    isWithinInterval(today, {
      start: new Date(period.startDate),
      end: new Date(period.endDate),
    })
  );

  // Use current period if none selected
  const displayPeriod = selectedPeriodId 
    ? periods?.find(p => p.id === selectedPeriodId)
    : currentPeriodInDb;

  if (isLoading || !periods) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="payroll-period">
        <Calendar className="h-4 w-4" />
        <span>Loading periods...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3" data-testid="payroll-period-selector">
      <Calendar className="h-4 w-4 text-muted-foreground" />
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Pay Period:</span>
        <Select 
          value={selectedPeriodId || currentPeriodInDb?.id || ""} 
          onValueChange={onPeriodChange}
        >
          <SelectTrigger className="h-8 w-[280px]" data-testid="select-payroll-period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periods.map((period) => {
              const isCurrentPeriod = period.id === currentPeriodInDb?.id;
              const startDate = new Date(period.startDate);
              const endDate = new Date(period.endDate);
              const payDate = new Date(period.payDate);
              
              return (
                <SelectItem key={period.id} value={period.id}>
                  {format(startDate, 'M/d')} - {format(endDate, 'M/d')} • Paydate: {format(payDate, 'M/d/yy')}
                  {isCurrentPeriod && ' (Current)'}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

// Legacy component for backward compatibility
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
