import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Wallet, ChevronDown, ChevronUp } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { format, parseISO, startOfMonth } from "date-fns";

interface StaffSettings {
  payType: "hourly" | "salary";
  payRate: number; // hourly rate or biweekly salary
  baseCommission: number; // percentage
  tierCommission: number; // percentage
  threshold: number; // sales threshold in dollars
  insideSaleCommission: number; // fixed dollar amount per inside sale entry
  isInsideSales?: boolean; // inside sales staff only receive commission, no base pay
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

interface RefundEntry {
  id: string;
  invoice: string;
  customer: string;
  refundDate: Date | string;
  amountOwed: number | string;
  amountPaidBack: number | string;
  datePaid?: Date | string | null;
}

interface SalesEntry {
  netTotal: number | string;
  isInsideSale?: boolean;
  date: string | Date;
  location: string;
}

interface HoursEntry {
  id: string;
  date: Date | string;
  location: string;
  regularHours: string | number;
  ptoHours: string | number;
  wfhHours: string | number;
  eventHours: string | number;
  otherHours: string | number;
  customPayRate?: string | number | null;
}

interface PayrollSummaryProps {
  // Hours data
  regularHours: number;
  ptoHours: number;
  wfhHours: number;
  eventHours: number;
  otherHours: number;
  hoursEntries: HoursEntry[]; // For location breakdown
  
  // Sales data
  totalSales: number;
  salesEntries: SalesEntry[]; // For order-based commission calculation
  
  // Inside sales entries (for commission count)
  insideSalesEntries: InsideSaleEntry[];
  
  // Additional pay entries (for breakdown)
  additionalPayEntries: AdditionalPayEntry[];
  
  // Refunds
  refundBalance: number; // total owed - total paid back
  refundEntries: RefundEntry[]; // For detailed breakdown
  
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
  hoursEntries = [],
  totalSales,
  salesEntries = [],
  insideSalesEntries,
  additionalPayEntries,
  refundBalance,
  refundEntries = [],
  tips,
  settings,
  className,
}: PayrollSummaryProps) {
  // Calculate base pay
  const totalHours = regularHours + ptoHours + wfhHours + eventHours + otherHours;
  let basePay = 0;
  
  // Inside sales staff only receive commission, no base pay
  if (!settings.isInsideSales) {
    if (settings.payType === "hourly") {
      // Calculate base pay considering custom pay rates
      let payWithCustomRates = 0;
      let hoursWithCustomRates = 0;
      
      // Process hours entries with custom rates
      hoursEntries.forEach(entry => {
        if (entry.customPayRate) {
          const customRate = Number(entry.customPayRate);
          const entryHours = Number(entry.regularHours || 0) + Number(entry.ptoHours || 0) + 
                             Number(entry.wfhHours || 0) + Number(entry.eventHours || 0) + 
                             Number(entry.otherHours || 0);
          payWithCustomRates += entryHours * customRate;
          hoursWithCustomRates += entryHours;
        }
      });
      
      // Calculate pay for remaining hours at default rate
      const hoursAtDefaultRate = totalHours - hoursWithCustomRates;
      const payAtDefaultRate = hoursAtDefaultRate * settings.payRate;
      
      basePay = payWithCustomRates + payAtDefaultRate;
    } else {
      // Biweekly salary
      basePay = settings.payRate;
    }
  }
  
  // Group hours by location
  const hoursByLocation = hoursEntries.reduce((acc, entry) => {
    const location = entry.location;
    if (!acc[location]) {
      acc[location] = { regular: 0, pto: 0, wfh: 0, event: 0, other: 0, total: 0 };
    }
    acc[location].regular += Number(entry.regularHours || 0);
    acc[location].pto += Number(entry.ptoHours || 0);
    acc[location].wfh += Number(entry.wfhHours || 0);
    acc[location].event += Number(entry.eventHours || 0);
    acc[location].other += Number(entry.otherHours || 0);
    acc[location].total += Number(entry.regularHours || 0) + Number(entry.ptoHours || 0) + 
                           Number(entry.wfhHours || 0) + Number(entry.eventHours || 0) + 
                           Number(entry.otherHours || 0);
    return acc;
  }, {} as Record<string, { regular: number; pto: number; wfh: number; event: number; other: number; total: number }>);
  
  // Group sales by location
  const salesByLocation = salesEntries.reduce((acc, entry) => {
    const location = entry.location;
    const amount = Number(entry.netTotal || 0);
    if (!acc[location]) {
      acc[location] = { total: 0, count: 0 };
    }
    if (!entry.isInsideSale) {
      acc[location].total += amount;
      acc[location].count += 1;
    }
    return acc;
  }, {} as Record<string, { total: number; count: number }>);
  
  // Group sales entries by calendar month for commission calculation
  // Commission tiers reset monthly, so each month is calculated separately
  const monthlyGroups = new Map<string, SalesEntry[]>();
  
  (salesEntries || []).forEach(entry => {
    const entryDate = typeof entry.date === 'string' ? parseISO(entry.date) : entry.date;
    const monthKey = format(startOfMonth(entryDate), 'yyyy-MM');
    
    if (!monthlyGroups.has(monthKey)) {
      monthlyGroups.set(monthKey, []);
    }
    monthlyGroups.get(monthKey)!.push(entry);
  });

  // Calculate commission per month, then sum up
  let regularSalesCommission = 0;
  let insideSalesCommissionFromEntries = 0;
  let insideSalesCount = 0;
  let insideSalesTotalAmount = 0;
  const monthlyCommissionBreakdown: { month: string; regularCommission: number; insideCommission: number }[] = [];
  
  Array.from(monthlyGroups.entries())
    .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
    .forEach(([monthKey, monthEntries]) => {
      let runningTotal = 0;
      let monthRegularCommission = 0;
      let monthInsideCommission = 0;
      
      monthEntries.forEach(entry => {
        const saleAmount = Number(entry.netTotal || 0);
        
        if (entry.isInsideSale) {
          // Inside sale: fixed commission, but counts towards running total
          monthInsideCommission += settings.insideSaleCommission;
          insideSalesCommissionFromEntries += settings.insideSaleCommission;
          insideSalesCount++;
          insideSalesTotalAmount += saleAmount;
          runningTotal += saleAmount;
        } else {
          // Regular sale: tiered commission based on running total for THIS MONTH
          const previousTotal = runningTotal;
          runningTotal += saleAmount;
          
          let entryCommission = 0;
          // Determine commission for this entry based on threshold
          if (previousTotal >= settings.threshold) {
            // Already past threshold - full tier rate
            entryCommission = saleAmount * (settings.tierCommission / 100);
          } else if (runningTotal > settings.threshold) {
            // This sale crosses the threshold - split calculation
            const amountBeforeThreshold = settings.threshold - previousTotal;
            const amountAfterThreshold = saleAmount - amountBeforeThreshold;
            entryCommission = amountBeforeThreshold * (settings.baseCommission / 100);
            entryCommission += amountAfterThreshold * (settings.tierCommission / 100);
          } else {
            // Before threshold - base rate
            entryCommission = saleAmount * (settings.baseCommission / 100);
          }
          
          monthRegularCommission += entryCommission;
          regularSalesCommission += entryCommission;
        }
      });
      
      const monthDate = parseISO(monthKey + '-01');
      const monthLabel = format(monthDate, 'MMM yyyy');
      monthlyCommissionBreakdown.push({
        month: monthLabel,
        regularCommission: monthRegularCommission,
        insideCommission: monthInsideCommission
      });
    });
  
  // Calculate commission from old inside sales entries (for backwards compatibility)
  const oldInsideSalesCommission = insideSalesEntries.reduce((sum, entry) => sum + Number(entry.commission || 0), 0);
  const oldInsideSalesCount = insideSalesEntries.length;
  const oldInsideSalesTotalAmount = insideSalesEntries.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  
  // Total inside sales commission (new + old)
  const insideSalesCommission = insideSalesCommissionFromEntries + oldInsideSalesCommission;
  const totalInsideSalesCount = insideSalesCount + oldInsideSalesCount;
  const totalInsideSalesAmount = insideSalesTotalAmount + oldInsideSalesTotalAmount;
  
  // Total sales commission
  const salesCommission = regularSalesCommission;
  
  // Calculate additional pay total and breakdown by category
  const additionalPay = additionalPayEntries.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  const additionalPayByCategory = additionalPayEntries.reduce((acc, entry) => {
    acc[entry.category] = (acc[entry.category] || 0) + Number(entry.amount || 0);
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
                {settings.isInsideSales ? (
                  <div className="italic">
                    Inside Sales Staff - Commission Only
                  </div>
                ) : settings.payType === "hourly" ? (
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
                    
                    {/* Hours by Location */}
                    {Object.keys(hoursByLocation).length > 1 && (
                      <div className="pt-2 mt-2 border-t space-y-1">
                        <div className="font-medium mb-1">Hours by Location:</div>
                        {Object.entries(hoursByLocation)
                          .sort(([a], [b]) => a.localeCompare(b))
                          .map(([location, hours]) => (
                            <div key={location} className="flex justify-between">
                              <span>{location}:</span>
                              <span>{hours.total.toFixed(1)} hrs</span>
                            </div>
                          ))}
                      </div>
                    )}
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
                <span className="text-sm font-medium">Regular Sales Commission</span>
                <span className="font-mono font-semibold" data-testid="text-sales-commission">
                  ${salesCommission.toFixed(2)}
                </span>
              </div>
              {monthlyCommissionBreakdown.length > 0 && (
                <div className="text-xs text-muted-foreground space-y-1">
                  {monthlyCommissionBreakdown.map((breakdown, idx) => (
                    breakdown.regularCommission > 0 && (
                      <div key={breakdown.month} className="flex justify-between">
                        <span>{breakdown.month}:</span>
                        <span>${breakdown.regularCommission.toFixed(2)}</span>
                      </div>
                    )
                  ))}
                  
                  {/* Sales by Location */}
                  {Object.keys(salesByLocation).length > 1 && (
                    <div className="pt-2 mt-2 border-t space-y-1">
                      <div className="font-medium mb-1">Sales by Location:</div>
                      {Object.entries(salesByLocation)
                        .sort(([a], [b]) => a.localeCompare(b))
                        .map(([location, data]) => (
                          <div key={location} className="flex justify-between">
                            <span>{location}:</span>
                            <span>${data.total.toLocaleString()} ({data.count} sale{data.count !== 1 ? 's' : ''})</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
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
                  <div className="text-xs text-muted-foreground space-y-1">
                    {monthlyCommissionBreakdown.map((breakdown, idx) => (
                      breakdown.insideCommission > 0 && (
                        <div key={breakdown.month} className="flex justify-between">
                          <span>{breakdown.month}:</span>
                          <span>${breakdown.insideCommission.toFixed(2)}</span>
                        </div>
                      )
                    ))}
                    {oldInsideSalesCount > 0 && (
                      <div className="flex justify-between">
                        <span>Legacy entries:</span>
                        <span>${oldInsideSalesCommission.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 border-t">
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
              <>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-destructive">Refunds (deducted)</span>
                    <span className="font-mono font-semibold text-destructive" data-testid="text-refunds">
                      -${refundBalance.toFixed(2)}
                    </span>
                  </div>
                  {refundEntries.length > 0 && (
                    <div className="text-xs text-muted-foreground space-y-1">
                      {refundEntries.map((refund) => {
                        const owed = Number(refund.amountOwed || 0);
                        const paidBack = Number(refund.amountPaidBack || 0);
                        const balance = owed - paidBack;
                        const refundDateStr = typeof refund.refundDate === 'string' 
                          ? format(parseISO(refund.refundDate), 'MM/dd/yy')
                          : format(refund.refundDate, 'MM/dd/yy');
                        const paidDateStr = refund.datePaid
                          ? (typeof refund.datePaid === 'string' 
                            ? format(parseISO(refund.datePaid), 'MM/dd/yy')
                            : format(refund.datePaid, 'MM/dd/yy'))
                          : null;
                        
                        return (
                          <div key={refund.id} className="flex justify-between text-xs">
                            <span className="flex-1">
                              {refund.invoice} - {refund.customer}
                              <span className="text-muted-foreground ml-2">
                                ({refundDateStr}{paidDateStr && `, Paid: ${paidDateStr}`})
                              </span>
                              {paidBack > 0 && (
                                <span className="text-muted-foreground ml-2">
                                  [${owed.toFixed(2)} - ${paidBack.toFixed(2)} paid back]
                                </span>
                              )}
                            </span>
                            <span className="text-destructive ml-2">
                              -${balance.toFixed(2)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <Separator />
              </>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
