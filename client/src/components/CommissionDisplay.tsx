import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp } from "lucide-react";

interface CommissionDisplayProps {
  monthlySales: number;
  baseRate: number;
  tierRate: number;
  threshold: number;
  className?: string;
}

export function CommissionDisplay({ 
  monthlySales, 
  baseRate,
  tierRate,
  threshold,
  className
}: CommissionDisplayProps) {
  const progressPercentage = (monthlySales / threshold) * 100;
  const remainingToThreshold = threshold - monthlySales;
  const currentRate = monthlySales >= threshold ? tierRate : baseRate;
  const currentCommission = monthlySales * (currentRate / 100);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Commission Tracker
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted-foreground">Monthly Sales Progress</span>
            <span className="font-mono font-medium" data-testid="text-monthly-sales">
              ${monthlySales.toLocaleString()} / ${threshold.toLocaleString()}
            </span>
          </div>
          <Progress value={Math.min(progressPercentage, 100)} className="h-2" />
        </div>
        
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Current Rate</span>
            <span className="text-lg font-semibold font-mono" data-testid="text-commission-rate">
              {currentRate}%
            </span>
          </div>
          
          {monthlySales < threshold && (
            <div className="text-sm text-muted-foreground">
              ${remainingToThreshold.toLocaleString()} until {tierRate}% commission rate
            </div>
          )}
          
          {monthlySales >= threshold && (
            <div className="text-sm text-chart-2 font-medium">
              ✓ {tierRate}% commission rate unlocked!
            </div>
          )}
        </div>

        <div className="pt-4 border-t">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Estimated Commission</span>
            <span className="text-2xl font-semibold font-mono text-chart-2" data-testid="text-commission-amount">
              ${currentCommission.toFixed(2)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
