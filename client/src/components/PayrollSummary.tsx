import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Wallet, ChevronDown, ChevronUp } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface StaffSettings {
  payType: "hourly" | "salary";
  payRate: number; // hourly rate or biweekly salary
  baseCommission: number; // percentage
  tierCommission: number; // percentage
  threshold: number; // sales threshold in dollars
  insideSaleCommission: number; // fixed dollar amount per inside sale entry
}

interface AdditionalPayEntry {
  id: string;
  date: Date;
  amount: number;
  category: string;
  description?: string;
}

interface InsideSaleEntry {
  id: string;
  date: Date;
  amount: number;
  commission: number;
  description?: string;
}

interface SalesEntry {
  netTotal: number | string;
  isInsideSale?: boolean;
}

interface PayrollSummaryProps {
  // Hours data
  regularHours: number;
  ptoHours: number;
  wfhHours: number;
  eventHours: number;
  otherHours: number;
  
  // Sales data
  totalSales: number;
  salesEntries: SalesEntry[]; // For order-based commission calculation
  
  // Inside sales entries (for commission count)
  insideSalesEntries: InsideSaleEntry[];
  
  // Additional pay entries (for breakdown)
  additionalPayEntries: AdditionalPayEntry[];
  
  // Refunds
  refundBalance: number; // total owed - total paid back
  
  // Tips
  tips: number;
  
  // Staff settings
  settings: StaffSettings;
  
  className?: string;
}

export function PayrollSummary({
  regularHours,
  ptoHours,
  wfhHours,
  eventHours,
  otherHours,
  totalSales,
  salesEntries = [],
  insideSalesEntries,
  additionalPayEntries,
  refundBalance,
  tips,
  settings,
  className,
}: PayrollSummaryProps) {
  // Calculate base pay
  const totalHours = regularHours + ptoHours + wfhHours + eventHours + otherHours;
  let basePay = 0;
  
  if (settings.payType === "hourly") {
    basePay = totalHours * settings.payRate;
  } else {
    // Biweekly salary
    basePay = settings.payRate;
  }
  
  // Calculate sales commission by processing entries in order (order-based tiered commission)
  // Inside sales count towards running total but use fixed commission
  let runningTotal = 0;
  let regularSalesCommission = 0;
  let insideSalesCommissionFromEntries = 0;
  let insideSalesCount = 0;
  let insideSalesTotalAmount = 0;
  
  (salesEntries || []).forEach(entry => {
    const saleAmount = Number(entry.netTotal || 0);
    
    if (entry.isInsideSale) {
      // Inside sale: fixed commission, but counts towards running total
      insideSalesCommissionFromEntries += settings.insideSaleCommission;
      insideSalesCount++;
      insideSalesTotalAmount += saleAmount;
      runningTotal += saleAmount;
    } else {
      // Regular sale: tiered commission based on running total
      const previousTotal = runningTotal;
      runningTotal += saleAmount;
      
      // Determine commission for this entry based on threshold
      if (previousTotal >= settings.threshold) {
        // Already past threshold - full tier rate
        regularSalesCommission += saleAmount * (settings.tierCommission / 100);
      } else if (runningTotal > settings.threshold) {
        // This sale crosses the threshold - split calculation
        const amountBeforeThreshold = settings.threshold - previousTotal;
        const amountAfterThreshold = saleAmount - amountBeforeThreshold;
        regularSalesCommission += amountBeforeThreshold * (settings.baseCommission / 100);
        regularSalesCommission += amountAfterThreshold * (settings.tierCommission / 100);
      } else {
        // Before threshold - base rate
        regularSalesCommission += saleAmount * (settings.baseCommission / 100);
      }
    }
  });
  
  // Calculate commission from old inside sales entries (for backwards compatibility)
  const oldInsideSalesCommission = insideSalesEntries.reduce((sum, entry) => sum + entry.commission, 0);
  const oldInsideSalesCount = insideSalesEntries.length;
  const oldInsideSalesTotalAmount = insideSalesEntries.reduce((sum, entry) => sum + entry.amount, 0);
  
  // Total inside sales commission (new + old)
  const insideSalesCommission = insideSalesCommissionFromEntries + oldInsideSalesCommission;
  const totalInsideSalesCount = insideSalesCount + oldInsideSalesCount;
  const totalInsideSalesAmount = insideSalesTotalAmount + oldInsideSalesTotalAmount;
  
  // Total sales commission
  const salesCommission = regularSalesCommission;
  
  // Determine the display rate (what rate would apply to the next regular sale)
  const salesCommissionRate = runningTotal >= settings.threshold 
    ? settings.tierCommission 
    : settings.baseCommission;
  
  // Calculate additional pay total and breakdown by category
  const additionalPay = additionalPayEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const additionalPayByCategory = additionalPayEntries.reduce((acc, entry) => {
    acc[entry.category] = (acc[entry.category] || 0) + entry.amount;
    return acc;
  }, {} as Record<string, number>);
  
  // Calculate total pay
  const totalPay = basePay + salesCommission + insideSalesCommission + additionalPay + tips - refundBalance;
  
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Payroll Summary
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total Pay - Always Visible */}
        <div className="pb-4 border-b">
          <div className="flex justify-between items-center">
            <span className="font-semibold">Total Pay</span>
            <span className="text-2xl font-bold font-mono text-primary" data-testid="text-total-pay">
              ${totalPay.toFixed(2)}
            </span>
          </div>
        </div>
        
        {/* Collapsible Details */}
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between" data-testid="button-toggle-payroll-details">
              <span className="text-sm font-medium">
                {isOpen ? "Hide Details" : "Show Details"}
              </span>
              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CollapsibleTrigger>
          
          <CollapsibleContent className="space-y-4 pt-4">
            {/* Base Pay */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Base Pay</span>
                <span className="font-mono font-semibold" data-testid="text-base-pay">
                  ${basePay.toFixed(2)}
                </span>
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                {settings.payType === "hourly" ? (
                  <>
                    <div className="flex justify-between">
                      <span>Regular Hours: {regularHours}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>PTO Hours: {ptoHours}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>WFH Hours: {wfhHours}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Event Hours: {eventHours}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Other Hours: {otherHours}</span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Total Hours: {totalHours}</span>
                      <span>× ${settings.payRate}/hr</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span>Biweekly Salary</span>
                    <span>${settings.payRate.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>
            
            <Separator />
            
            {/* Sales Commission */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Sales Commission</span>
                <span className="font-mono font-semibold" data-testid="text-sales-commission">
                  ${salesCommission.toFixed(2)}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Total Sales: ${totalSales.toLocaleString()}</span>
                  <span>@ {salesCommissionRate}%</span>
                </div>
                {totalSales >= settings.threshold && (
                  <div className="font-medium mt-1">
                    ✓ Tier rate unlocked
                  </div>
                )}
              </div>
            </div>
            
            <Separator />
            
            {/* Inside Sales Commission */}
            {totalInsideSalesCount > 0 && (
              <>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Inside Sales Commission</span>
                    <span className="font-mono font-semibold" data-testid="text-inside-sales-commission">
                      ${insideSalesCommission.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>{totalInsideSalesCount} inside sale{totalInsideSalesCount !== 1 ? 's' : ''} (${totalInsideSalesAmount.toLocaleString()} total)</span>
                      <span>@ ${settings.insideSaleCommission.toFixed(2)} each</span>
                    </div>
                  </div>
                </div>
                <Separator />
              </>
            )}
            
            {/* Additional Pay */}
            {additionalPay > 0 && (
              <>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Additional Pay</span>
                    <span className="font-mono font-semibold" data-testid="text-additional-pay">
                      ${additionalPay.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    {Object.entries(additionalPayByCategory).map(([category, amount]) => (
                      <div key={category} className="flex justify-between">
                        <span>{category}:</span>
                        <span data-testid={`text-additional-pay-${category.toLowerCase().replace(/\s+/g, '-')}`}>
                          ${amount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}
            
            {/* Tips */}
            {tips > 0 && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Tips</span>
                  <span className="font-mono font-semibold" data-testid="text-tips">
                    ${tips.toFixed(2)}
                  </span>
                </div>
                <Separator />
              </>
            )}
            
            {/* Refunds */}
            {refundBalance > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-destructive">Refunds (deducted)</span>
                <span className="font-mono font-semibold text-destructive" data-testid="text-refunds">
                  -${refundBalance.toFixed(2)}
                </span>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
