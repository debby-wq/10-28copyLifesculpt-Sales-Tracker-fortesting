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

  // Fetch all sales for this staff member in this month
  const sales = await storage.getSalesEntries(staffId, startDate, endDate);

  // Sort by date and time (oldest first) for order-based calculation
  const sortedSales = sales.sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return dateA - dateB;
  });

  // Get all staff settings history for this month to handle mid-month changes
  const { getPayrollSettingsForPeriod } = await import('./staffSettingsHistory');
  const settingsForPeriod = await getPayrollSettingsForPeriod(staffId, startDate, endDate);

  if (settingsForPeriod.length === 0) {
    // Fallback to current staff settings if no history found
    const staff = await storage.getStaff(staffId);
    if (!staff) {
      throw new Error(`Staff member ${staffId} not found`);
    }
    console.warn(`No historical settings found for staff ${staffId} on ${month}, using current settings`);
    
    const currentSettings = {
      payType: staff.payType as "hourly" | "salary",
      payRate: Number(staff.payRate),
      baseCommission: Number(staff.baseCommission),
      tierCommission: Number(staff.tierCommission),
      threshold: Number(staff.threshold),
      insideSaleCommission: Number(staff.insideSaleCommission),
      isInsideSales: staff.isInsideSales,
    };
    
    const result = calculateCommission(sortedSales, currentSettings);
    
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
    return;
  }

  // Calculate commission with mid-month settings changes support
  const result = calculateCommissionWithMidMonthChanges(sortedSales, settingsForPeriod);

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
 * Calculate commission with support for mid-month settings changes
 * Applies the correct settings to each sale based on its date
 * Handles mid-month changes in isInsideSales flag correctly
 */
function calculateCommissionWithMidMonthChanges(
  sales: SalesEntry[],
  settingsHistory: Array<StaffPayrollSettings & { effectiveDate: Date }>
): {
  totalSales: number;
  baseCommission: number;
  tierCommission: number;
  totalCommission: number;
  currentRate: number;
  thresholdReached: boolean;
} {
  // Sort settings by effective date (newest first)
  const sortedSettings = [...settingsHistory].sort((a, b) => 
    new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime()
  );

  // Function to get settings for a specific date
  const getSettingsForDate = (date: Date): StaffPayrollSettings => {
    for (const settings of sortedSettings) {
      if (date >= new Date(settings.effectiveDate)) {
        return settings;
      }
    }
    // Fallback to oldest settings
    return sortedSettings[sortedSettings.length - 1];
  };

  // Track totals and commissions
  let runningTotal = 0; // For tier threshold tracking (excludes inside sales staff sales)
  let totalSales = 0; // Total sales amount including all types
  let baseCommission = 0;
  let tierCommission = 0;
  let insideSalesCommission = 0;
  let fixedInsideSalesCommission = 0; // For staff marked as Inside Sales only
  let thresholdReached = false;
  let currentSettings = sortedSettings[0];

  for (const sale of sales) {
    const saleDate = new Date(sale.date);
    const settings = getSettingsForDate(saleDate);
    currentSettings = settings; // Track most recent settings
    
    const saleAmount = parseFloat(sale.netTotal);
    
    // Check if this staff was marked as Inside Sales only at the time of this sale
    const isInsideSalesStaff = settings.isInsideSales || false;
    
    if (isInsideSalesStaff) {
      // This staff member was marked as Inside Sales only at the time of this sale
      // All their sales use fixed commission, no base/tier calculation
      const insideSaleCommissionRate = typeof settings.insideSaleCommission === 'number' 
        ? settings.insideSaleCommission 
        : parseFloat(settings.insideSaleCommission || '30');
      
      totalSales += saleAmount; // Track total sales amount
      fixedInsideSalesCommission += insideSaleCommissionRate;
      // Inside sales staff sales don't contribute to running total for tier thresholds
    } else {
      // Regular staff member at the time of this sale
      // Use tiered calculation
      const baseRate = typeof settings.baseCommission === 'number' 
        ? settings.baseCommission 
        : parseFloat(settings.baseCommission);
      const tierRate = typeof settings.tierCommission === 'number'
        ? settings.tierCommission
        : parseFloat(settings.tierCommission);
      const threshold = typeof settings.threshold === 'number'
        ? settings.threshold
        : parseFloat(settings.threshold);

      if (sale.isInsideSale) {
        // This is an inside sale (different from Inside Sales staff)
        // Gets fixed commission but doesn't count toward tier threshold
        const saleCommission = typeof settings.insideSaleCommission === 'number'
          ? settings.insideSaleCommission
          : parseFloat(settings.insideSaleCommission || '30');
        totalSales += saleAmount; // Track total sales amount
        insideSalesCommission += saleCommission;
      } else {
        // Regular sale - use tiered calculation and count toward running total
        const previousTotal = runningTotal;
        runningTotal += saleAmount;
        totalSales += saleAmount; // Track total sales amount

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
  }

  // Total commission includes all types
  const totalCommission = baseCommission + tierCommission + insideSalesCommission + fixedInsideSalesCommission;
  
  // Calculate current rate based on most recent settings
  const finalBaseRate = typeof currentSettings.baseCommission === 'number'
    ? currentSettings.baseCommission
    : parseFloat(currentSettings.baseCommission);
  const finalTierRate = typeof currentSettings.tierCommission === 'number'
    ? currentSettings.tierCommission
    : parseFloat(currentSettings.tierCommission);
  const currentRate = thresholdReached ? finalTierRate : finalBaseRate;

  return {
    totalSales: totalSales,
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
