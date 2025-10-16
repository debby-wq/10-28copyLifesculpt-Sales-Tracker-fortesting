import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp } from "lucide-react";
import { format, parseISO, startOfMonth, isSameMonth } from "date-fns";

interface SalesEntry {
  netTotal: number | string;
  date: string | Date;
  isInsideSale?: boolean;
}

interface CommissionDisplayProps {
  salesEntries: SalesEntry[];
  baseRate: number;
  tierRate: number;
  threshold: number;
  className?: string;
}

interface MonthlyData {
  month: Date;
  monthLabel: string;
  entries: SalesEntry[];
  runningTotal: number;
  totalCommission: number;
  progressPercentage: number;
  remainingToThreshold: number;
  currentRate: number;
}

export function CommissionDisplay({ 
  salesEntries = [], 
  baseRate,
  tierRate,
  threshold,
  className
}: CommissionDisplayProps) {
  // Group sales entries by calendar month
  const monthlyGroups = new Map<string, SalesEntry[]>();
  
  salesEntries.forEach(entry => {
    const entryDate = typeof entry.date === 'string' ? parseISO(entry.date) : entry.date;
    const monthKey = format(startOfMonth(entryDate), 'yyyy-MM');
    
    if (!monthlyGroups.has(monthKey)) {
      monthlyGroups.set(monthKey, []);
    }
    monthlyGroups.get(monthKey)!.push(entry);
  });

  // Calculate commission for each month
  const monthlyData: MonthlyData[] = Array.from(monthlyGroups.entries())
    .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
    .map(([monthKey, entries]) => {
      let runningTotal = 0;
      let totalCommission = 0;
      
      entries.forEach(entry => {
        const saleAmount = Number(entry.netTotal || 0);
        const previousTotal = runningTotal;
        runningTotal += saleAmount;
        
        // Determine commission for this entry based on threshold
        if (previousTotal >= threshold) {
          // Already past threshold - full tier rate
          totalCommission += saleAmount * (tierRate / 100);
        } else if (runningTotal > threshold) {
          // This sale crosses the threshold - split calculation
          const amountBeforeThreshold = threshold - previousTotal;
          const amountAfterThreshold = saleAmount - amountBeforeThreshold;
          totalCommission += amountBeforeThreshold * (baseRate / 100);
          totalCommission += amountAfterThreshold * (tierRate / 100);
        } else {
          // Before threshold - base rate
          totalCommission += saleAmount * (baseRate / 100);
        }
      });
      
      const monthDate = parseISO(monthKey + '-01');
      const monthLabel = format(monthDate, 'MMMM yyyy');
      const progressPercentage = (runningTotal / threshold) * 100;
      const remainingToThreshold = threshold - runningTotal;
      const currentRate = runningTotal >= threshold ? tierRate : baseRate;
      
      return {
        month: monthDate,
        monthLabel,
        entries,
        runningTotal,
        totalCommission,
        progressPercentage,
        remainingToThreshold,
        currentRate
      };
    });

  // If no sales, show empty state
  if (monthlyData.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Commission Tracker
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground text-center py-4">
            No sales entries for this period
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Commission Tracker
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {monthlyData.map((monthData, index) => (
          <div key={monthData.monthLabel} className={index > 0 ? "pt-6 border-t" : ""}>
            <div className="text-sm font-semibold mb-4" data-testid={`text-month-label-${index}`}>
              {monthData.monthLabel}
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Monthly Sales Progress</span>
                  <span className="font-mono font-medium" data-testid={`text-monthly-sales-${index}`}>
                    ${monthData.runningTotal.toLocaleString()} / ${threshold.toLocaleString()}
                  </span>
                </div>
                <Progress value={Math.min(monthData.progressPercentage, 100)} className="h-2" />
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Current Rate</span>
                  <span className="text-lg font-semibold font-mono" data-testid={`text-commission-rate-${index}`}>
                    {monthData.currentRate}%
                  </span>
                </div>
                
                {monthData.runningTotal < threshold && (
                  <div className="text-sm text-muted-foreground">
                    ${monthData.remainingToThreshold.toLocaleString()} until {tierRate}% commission rate
                  </div>
                )}
                
                {monthData.runningTotal >= threshold && (
                  <div className="text-sm font-medium">
                    ✓ {tierRate}% commission rate unlocked!
                  </div>
                )}
              </div>

              <div className="pt-2 border-t">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Estimated Commission</span>
                  <span className="text-xl font-semibold font-mono" data-testid={`text-commission-amount-${index}`}>
                    ${monthData.totalCommission.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
        
        {monthlyData.length > 1 && (
          <div className="pt-4 border-t">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold">Total Period Commission</span>
              <span className="text-2xl font-semibold font-mono" data-testid="text-total-period-commission">
                ${monthlyData.reduce((sum, data) => sum + data.totalCommission, 0).toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
