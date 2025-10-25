import { type IStorage } from '../storage';
import { type Staff, type SalesEntry } from '@shared/schema';
import { startOfMonth, endOfMonth, parseISO, format } from 'date-fns';
import { type StaffPayrollSettings } from './staffSettingsHistory';

/**
 * Recalculates and updates the monthly commission summary for a staff member
 * Uses order-based commission calculation to handle tier crossings correctly
 */
export async function updateMonthlySummary(
  storage: IStorage,
  staffId: string,
  month: string // Format: YYYY-MM
): Promise<void> {
  // Parse month and get date range
  const monthDate = parseISO(`${month}-01`);
  const startDate = startOfMonth(monthDate);
  const endDate = endOfMonth(monthDate);

  // Fetch historical staff settings for this month
  // Use settings that were in effect at the start of the month
  const { getPayrollSettingsForDate } = await import('./staffSettingsHistory');
  const historicalSettings = await getPayrollSettingsForDate(staffId, startDate);
  
  if (!historicalSettings) {
    // Fallback to current staff settings if no history found
    const staff = await storage.getStaff(staffId);
    if (!staff) {
      throw new Error(`Staff member ${staffId} not found`);
    }
    console.warn(`No historical settings found for staff ${staffId} on ${month}, using current settings`);
  }

  // Use historical settings if available, otherwise fall back to current settings
  const settingsToUse = historicalSettings || await storage.getStaff(staffId).then(staff => {
    if (!staff) throw new Error(`Staff member ${staffId} not found`);
    return {
      payType: staff.payType as "hourly" | "salary",
      payRate: Number(staff.payRate),
      baseCommission: Number(staff.baseCommission),
      tierCommission: Number(staff.tierCommission),
      threshold: Number(staff.threshold),
      insideSaleCommission: Number(staff.insideSaleCommission),
      isInsideSales: staff.isInsideSales,
    };
  });

  // Fetch all sales for this staff member in this month
  const sales = await storage.getSalesEntries(staffId, startDate, endDate);

  // Sort by date and time (oldest first) for order-based calculation
  const sortedSales = sales.sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return dateA - dateB;
  });

  // Calculate commission using order-based algorithm with historical settings
  const result = calculateCommission(sortedSales, settingsToUse);

  // Upsert the summary
  await storage.upsertMonthlySummary({
    staffId,
    month,
    totalSales: result.totalSales.toFixed(2),
    baseCommission: result.baseCommission.toFixed(2),
    tierCommission: result.tierCommission.toFixed(2),
    totalCommission: result.totalCommission.toFixed(2),
    currentRate: result.currentRate.toFixed(2),
    thresholdReached: result.thresholdReached,
  });
}

/**
 * Order-based commission calculation
 * Processes sales sequentially to determine when threshold is crossed
 * Accepts either Staff or StaffPayrollSettings to support historical settings
 */
function calculateCommission(
  sales: SalesEntry[],
  staff: Staff | StaffPayrollSettings
): {
  totalSales: number;
  baseCommission: number;
  tierCommission: number;
  totalCommission: number;
  currentRate: number;
  thresholdReached: boolean;
} {
  // Check if this staff member is marked as Inside Sales only
  const isInsideSalesStaff = staff.isInsideSales || false;
  
  if (isInsideSalesStaff) {
    // Inside Sales staff only use inside sales commission for ALL sales
    const insideSaleCommissionRate = typeof staff.insideSaleCommission === 'number' 
      ? staff.insideSaleCommission 
      : parseFloat(staff.insideSaleCommission || '30');
    let totalInsideSalesCommission = 0;
    let totalSalesAmount = 0;
    
    for (const sale of sales) {
      const saleAmount = parseFloat(sale.netTotal);
      totalSalesAmount += saleAmount;
      totalInsideSalesCommission += insideSaleCommissionRate;
    }
    
    return {
      totalSales: totalSalesAmount,
      baseCommission: 0, // No base commission for inside sales staff
      tierCommission: 0, // No tier commission for inside sales staff
      totalCommission: Number(totalInsideSalesCommission.toFixed(2)),
      currentRate: 0, // Not applicable for inside sales staff
      thresholdReached: false, // Not applicable for inside sales staff
    };
  }
  
  // Regular staff commission calculation (existing logic)
  const baseRate = typeof staff.baseCommission === 'number' 
    ? staff.baseCommission 
    : parseFloat(staff.baseCommission);
  const tierRate = typeof staff.tierCommission === 'number'
    ? staff.tierCommission
    : parseFloat(staff.tierCommission);
  const threshold = typeof staff.threshold === 'number'
    ? staff.threshold
    : parseFloat(staff.threshold);

  let runningTotal = 0;
  let baseCommission = 0;
  let tierCommission = 0;
  let insideSalesCommission = 0;
  let thresholdReached = false;

  for (const sale of sales) {
    const saleAmount = parseFloat(sale.netTotal);

    if (sale.isInsideSale) {
      // Inside sales get fixed commission and DO NOT count towards running total or tier threshold
      const saleCommission = typeof staff.insideSaleCommission === 'number'
        ? staff.insideSaleCommission
        : parseFloat(staff.insideSaleCommission || '30');
      insideSalesCommission += saleCommission;
    } else {
      // Regular sales use tiered calculation and count towards running total
      const previousTotal = runningTotal;
      runningTotal += saleAmount;

      // Determine commission for this sale
      let saleCommission = 0;

      if (previousTotal >= threshold) {
        // Already past threshold, use tier rate
        saleCommission = saleAmount * (tierRate / 100);
        tierCommission += saleCommission;
        thresholdReached = true;
      } else if (runningTotal <= threshold) {
        // Still below threshold, use base rate
        saleCommission = saleAmount * (baseRate / 100);
        baseCommission += saleCommission;
      } else {
        // This sale crosses the threshold
        const amountAtBase = threshold - previousTotal;
        const amountAtTier = runningTotal - threshold;
        
        const basePortionCommission = amountAtBase * (baseRate / 100);
        const tierPortionCommission = amountAtTier * (tierRate / 100);
        
        saleCommission = basePortionCommission + tierPortionCommission;
        baseCommission += basePortionCommission;
        tierCommission += tierPortionCommission;
        thresholdReached = true;
      }
    }
  }

  // Total commission includes base, tier, AND inside sales commissions
  const totalCommission = baseCommission + tierCommission + insideSalesCommission;
  const currentRate = thresholdReached ? tierRate : baseRate;

  return {
    totalSales: runningTotal,
    baseCommission: Number(baseCommission.toFixed(2)),
    tierCommission: Number(tierCommission.toFixed(2)),
    totalCommission: Number(totalCommission.toFixed(2)),
    currentRate,
    thresholdReached,
  };
}

/**
 * Updates monthly summaries for all months affected by a date range
 * Used when sales are added, updated, or deleted
 */
export async function updateAffectedMonthlySummaries(
  storage: IStorage,
  staffId: string,
  affectedDates: Date[]
): Promise<void> {
  // Get unique months from affected dates
  const months = new Set(affectedDates.map(date => format(date, 'yyyy-MM')));
  
  // Update each affected month
  const monthArray = Array.from(months);
  for (const month of monthArray) {
    await updateMonthlySummary(storage, staffId, month);
  }
}
