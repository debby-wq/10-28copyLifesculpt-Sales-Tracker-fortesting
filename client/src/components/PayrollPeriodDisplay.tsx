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
import { dateStringToLocal } from "@/lib/dateUtils";

export function getCurrentPayrollPeriod() {
  // Each pay period: Saturday - Friday (14 days)
  // Paydate: Following Friday (7 days after period ends)
  // First period: 9/27 - 10/10 (paydate 10/17)
  // Second period: 10/11 - 10/24 (paydate 10/31)
  const firstPeriodStart = new Date(2025, 8, 27); // Sept 27, 2025 (Saturday)
  
  const today = new Date();
  const daysSinceFirstStart = Math.floor((today.getTime() - firstPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
  
  // All periods are 14 days each (Saturday to Friday)
  const periodsSinceFirst = Math.floor(daysSinceFirstStart / 14);
  
  const currentPeriodStart = addDays(firstPeriodStart, periodsSinceFirst * 14);
  const currentPeriodEnd = addDays(currentPeriodStart, 13); // 14-day period
  
  // Paydate is 7 days after period end (following Friday)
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
      start: dateStringToLocal(period.startDate),
      end: dateStringToLocal(period.endDate),
    })
  );

  // Use current period if none selected
  const displayPeriod = selectedPeriodId 
    ? periods?.find(p => p.id === selectedPeriodId)
    : currentPeriodInDb;

  // Determine the status of the selected/displayed period
  let triggerColorClass = '';
  if (displayPeriod) {
    const isCurrentPeriod = displayPeriod.id === currentPeriodInDb?.id;
    const endDate = new Date(displayPeriod.endDate);
    
    if (isCurrentPeriod) {
      triggerColorClass = 'text-green-600 dark:text-green-400 font-medium';
    } else if (endDate < today) {
      triggerColorClass = 'text-red-600 dark:text-red-400';
    } else {
      triggerColorClass = 'text-yellow-600 dark:text-yellow-500';
    }
  }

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
          <SelectTrigger className={`h-8 w-[280px] ${triggerColorClass}`} data-testid="select-payroll-period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periods.map((period) => {
              const isCurrentPeriod = period.id === currentPeriodInDb?.id;
              const startDate = dateStringToLocal(period.startDate);
              const endDate = dateStringToLocal(period.endDate);
              const payDate = dateStringToLocal(period.payDate);
              
              // Determine period status
              let periodStatus: 'current' | 'past' | 'future';
              if (isCurrentPeriod) {
                periodStatus = 'current';
              } else if (endDate < today) {
                periodStatus = 'past';
              } else {
                periodStatus = 'future';
              }
              
              // Color classes based on status
              const colorClasses = {
                current: 'text-green-600 dark:text-green-400 font-medium',
                past: 'text-red-600 dark:text-red-400',
                future: 'text-yellow-600 dark:text-yellow-500',
              };
              
              return (
                <SelectItem 
                  key={period.id} 
                  value={period.id}
                  className={colorClasses[periodStatus]}
                >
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
