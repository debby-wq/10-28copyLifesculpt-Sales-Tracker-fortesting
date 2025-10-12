import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PayrollCompletionControlProps {
  staffName: string;
  isComplete: boolean;
  isAdmin: boolean;
  onToggleComplete: (complete: boolean) => void;
  className?: string;
}

export function PayrollCompletionControl({
  staffName,
  isComplete,
  isAdmin,
  onToggleComplete,
  className,
}: PayrollCompletionControlProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Payroll Status
          </div>
          {isComplete && (
            <Badge variant="default" className="bg-chart-2" data-testid="badge-payroll-complete">
              Completed
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isAdmin ? (
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="payroll-complete"
                checked={isComplete}
                onCheckedChange={(checked) => onToggleComplete(checked as boolean)}
                data-testid="checkbox-payroll-complete"
              />
              <Label
                htmlFor="payroll-complete"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Mark payroll complete for {staffName}
              </Label>
            </div>
            
            <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
              <p className="flex items-center gap-1">
                <Lock className="h-3 w-3" />
                When marked complete:
              </p>
              <ul className="list-disc list-inside ml-4 space-y-0.5">
                <li>Staff members cannot edit their entries</li>
                <li>Only admins can make changes</li>
                <li>Payroll is locked for this period</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {isComplete ? (
              <div className="text-sm text-muted-foreground">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-4 w-4 text-chart-2" />
                  <span className="font-medium">Payroll has been completed</span>
                </div>
                <p className="text-xs flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  Entries are locked. Contact admin for changes.
                </p>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                Payroll is still being processed for this period.
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
