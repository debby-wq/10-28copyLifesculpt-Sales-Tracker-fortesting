import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { format, parseISO, startOfMonth, isSameMonth } from "date-fns";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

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

  const [isOpen, setIsOpen] = useState(true);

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

  // Calculate total commission for display
  const totalCommission = monthlyData.reduce((sum, data) => sum + data.totalCommission, 0);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Commission Tracker
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total Commission - Always Visible */}
        <div className="pb-4 border-b">
          <div className="flex justify-between items-center">
            <span className="font-semibold">Total Commission</span>
            <span className="text-2xl font-bold font-mono text-primary" data-testid="text-total-commission">
              ${totalCommission.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Collapsible Details */}
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between" data-testid="button-toggle-commission-details">
              <span className="text-sm font-medium">
                {isOpen ? "Hide Details" : "Show Details"}
              </span>
              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CollapsibleTrigger>
          
          <CollapsibleContent className="space-y-6 pt-4">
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
                    ${totalCommission.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
