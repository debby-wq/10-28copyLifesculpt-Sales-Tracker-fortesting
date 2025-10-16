import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { TrendingUp, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface MonthlySummary {
  id: string;
  staffId: string;
  month: string; // YYYY-MM format
  totalSales: string;
  baseCommission: string;
  tierCommission: string;
  totalCommission: string;
  currentRate: string;
  thresholdReached: boolean;
  lastUpdated: string;
}

interface CommissionDisplayProps {
  staffId: string;
  months: string[]; // Array of YYYY-MM formatted month strings
  threshold: number;
  className?: string;
}

export function CommissionDisplay({ 
  staffId,
  months = [], // Default to empty array
  threshold,
  className
}: CommissionDisplayProps) {
  const [isOpen, setIsOpen] = useState(true);

  // Fetch pre-calculated monthly summaries from API
  const { data: summaries = [], isLoading } = useQuery<MonthlySummary[]>({
    queryKey: ['/api/monthly-summaries', staffId, months.join(',')],
    queryFn: async () => {
      if (!staffId || months.length === 0) return [];
      const monthsParam = months.join(',');
      const response = await fetch(`/api/monthly-summaries?staffId=${staffId}&months=${monthsParam}`);
      if (!response.ok) throw new Error('Failed to fetch monthly summaries');
      return response.json();
    },
    enabled: !!staffId && months.length > 0,
  });

  // Sort summaries by month
  const sortedSummaries = [...summaries].sort((a, b) => a.month.localeCompare(b.month));

  // Calculate total commission
  const totalCommission = sortedSummaries.reduce(
    (sum, summary) => sum + parseFloat(summary.totalCommission || '0'), 
    0
  );

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Commission Tracker
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // If no summaries, show empty state
  if (sortedSummaries.length === 0) {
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
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CardHeader className="space-y-0 pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Commission Tracker
            </CardTitle>
            <CollapsibleTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 w-8 p-0"
                data-testid="button-toggle-commission"
              >
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
          </div>
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">Total Commission</p>
            <p className="text-2xl font-bold" data-testid="text-total-commission">
              ${totalCommission.toFixed(2)}
            </p>
          </div>
        </CardHeader>

        <CollapsibleContent>
          <CardContent className="space-y-6">
            {sortedSummaries.map((summary) => {
              const monthDate = parseISO(summary.month + '-01');
              const monthLabel = format(monthDate, 'MMMM yyyy');
              const runningTotal = parseFloat(summary.totalSales || '0');
              const commission = parseFloat(summary.totalCommission || '0');
              const progressPercentage = (runningTotal / threshold) * 100;
              const remainingToThreshold = threshold - runningTotal;
              const currentRate = parseFloat(summary.currentRate || '0');

              return (
                <div 
                  key={summary.month} 
                  className="space-y-3"
                  data-testid={`commission-month-${summary.month}`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold">{monthLabel}</h4>
                    <div className="text-sm">
                      <span className="text-muted-foreground">Commission: </span>
                      <span className="font-semibold" data-testid={`text-commission-${summary.month}`}>
                        ${commission.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Running Total</span>
                      <span data-testid={`text-running-total-${summary.month}`}>
                        ${runningTotal.toFixed(2)} / ${threshold.toFixed(0)}
                      </span>
                    </div>
                    <Progress 
                      value={Math.min(progressPercentage, 100)} 
                      className="h-2"
                      data-testid={`progress-${summary.month}`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="text-muted-foreground">Current Rate: </span>
                      <span className="font-medium" data-testid={`text-rate-${summary.month}`}>
                        {currentRate}%
                      </span>
                    </div>
                    {remainingToThreshold > 0 ? (
                      <div className="text-muted-foreground">
                        ${remainingToThreshold.toFixed(2)} to tier
                      </div>
                    ) : (
                      <div className="text-green-600 dark:text-green-400 font-medium">
                        Tier Reached! 🎉
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
