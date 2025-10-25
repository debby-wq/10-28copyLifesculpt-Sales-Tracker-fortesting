import { db } from '../db';
import { staff, staffSettingsHistory, type StaffSettingsHistory } from '../../shared/schema';
import { eq, and, lte, desc } from 'drizzle-orm';
import { format } from 'date-fns';

/**
 * Get staff settings that were effective on a specific date
 * This function looks up the most recent settings history record
 * with an effective date on or before the specified date
 * 
 * @param staffId - The staff member's ID
 * @param effectiveDate - The date for which to retrieve settings (can be string or Date)
 * @returns The settings that were in effect on that date, or null if no history found
 */
export async function getSettingsForDate(
  staffId: string,
  effectiveDate: Date | string
): Promise<StaffSettingsHistory | null> {
  const dateToQuery = typeof effectiveDate === 'string' ? new Date(effectiveDate) : effectiveDate;
  const dateString = format(dateToQuery, 'yyyy-MM-dd');
  
  // Find the most recent settings record with effectiveDate <= specified date
  const settings = await db
    .select()
    .from(staffSettingsHistory)
    .where(
      and(
        eq(staffSettingsHistory.staffId, staffId),
        lte(staffSettingsHistory.effectiveDate, dateString)
      )
    )
    .orderBy(desc(staffSettingsHistory.effectiveDate))
    .limit(1);
  
  return settings[0] || null;
}

/**
 * Get staff settings for a date range (e.g., a payroll period)
 * This handles the case where settings might have changed during the period
 * 
 * @param staffId - The staff member's ID  
 * @param startDate - The start of the period
 * @param endDate - The end of the period
 * @returns Object with settings for start date and flag indicating if settings changed during period
 */
export async function getSettingsForPeriod(
  staffId: string,
  startDate: Date | string,
  endDate: Date | string
): Promise<{
  settings: StaffSettingsHistory | null;
  settingsChangedDuringPeriod: boolean;
  allPeriodSettings?: StaffSettingsHistory[];
}> {
  const startDateObj = typeof startDate === 'string' ? new Date(startDate) : startDate;
  const endDateObj = typeof endDate === 'string' ? new Date(endDate) : endDate;
  
  const startDateString = format(startDateObj, 'yyyy-MM-dd');
  const endDateString = format(endDateObj, 'yyyy-MM-dd');
  
  // Get the settings that were in effect at the start of the period
  const settingsAtStart = await getSettingsForDate(staffId, startDateString);
  
  // Check if any settings changed during the period
  // Get all settings that were effective at any point during the period
  const settingsDuringPeriod = await db
    .select()
    .from(staffSettingsHistory)
    .where(
      and(
        eq(staffSettingsHistory.staffId, staffId),
        lte(staffSettingsHistory.effectiveDate, endDateString)
      )
    )
    .orderBy(desc(staffSettingsHistory.effectiveDate));
  
  const settingsChangedDuringPeriod = settingsDuringPeriod.length > 1;
  
  return {
    settings: settingsAtStart,
    settingsChangedDuringPeriod,
    allPeriodSettings: settingsChangedDuringPeriod ? settingsDuringPeriod : undefined,
  };
}

/**
 * Interface for staff settings used in payroll calculations
 * This matches the interface expected by PayrollSummary and other components
 */
export interface StaffPayrollSettings {
  payType: "hourly" | "salary";
  payRate: number;
  baseCommission: number;
  tierCommission: number;
  threshold: number;
  insideSaleCommission: number;
  isInsideSales?: boolean;
}

/**
 * Convert a StaffSettingsHistory record to the format expected by payroll components
 */
export function convertToPayrollSettings(settings: StaffSettingsHistory): StaffPayrollSettings {
  return {
    payType: settings.payType as "hourly" | "salary",
    payRate: Number(settings.payRate),
    baseCommission: Number(settings.baseCommission),
    tierCommission: Number(settings.tierCommission),
    threshold: Number(settings.threshold),
    insideSaleCommission: Number(settings.insideSaleCommission),
    isInsideSales: settings.isInsideSales,
  };
}

/**
 * Get staff settings in the format needed for payroll calculations
 */
export async function getPayrollSettingsForDate(
  staffId: string,
  effectiveDate: Date | string
): Promise<StaffPayrollSettings | null> {
  const settings = await getSettingsForDate(staffId, effectiveDate);
  return settings ? convertToPayrollSettings(settings) : null;
}

/**
 * Get all staff settings that were effective during a period
 * Returns an array of settings with their effective dates
 * Used for commission calculations that span multiple settings changes
 * 
 * Returns:
 * 1. The most recent settings effective at or before the period start (if different from settings during period)
 * 2. All settings that have effective dates within the period
 */
export async function getPayrollSettingsForPeriod(
  staffId: string,
  startDate: Date | string,
  endDate: Date | string
): Promise<Array<StaffPayrollSettings & { effectiveDate: string }>> {
  const startDateObj = typeof startDate === 'string' ? new Date(startDate) : startDate;
  const endDateObj = typeof endDate === 'string' ? new Date(endDate) : endDate;
  
  const startDateString = format(startDateObj, 'yyyy-MM-dd');
  const endDateString = format(endDateObj, 'yyyy-MM-dd');
  
  // Get all settings with effective dates within the period or the most recent before the period
  const allSettings = await db
    .select()
    .from(staffSettingsHistory)
    .where(
      and(
        eq(staffSettingsHistory.staffId, staffId),
        lte(staffSettingsHistory.effectiveDate, endDateString)
      )
    )
    .orderBy(desc(staffSettingsHistory.effectiveDate));
  
  if (allSettings.length === 0) {
    return [];
  }
  
  const result: Array<StaffPayrollSettings & { effectiveDate: string }> = [];
  
  // Include all settings with effective dates >= startDate (within the period)
  const settingsInPeriod = allSettings.filter(s => s.effectiveDate >= startDateString);
  
  // If the first setting in period is not at the start, include the most recent pre-period setting
  if (settingsInPeriod.length === 0 || settingsInPeriod[settingsInPeriod.length - 1].effectiveDate > startDateString) {
    // Find the most recent setting before the period start
    const prePeriodSetting = allSettings.find(s => s.effectiveDate < startDateString);
    if (prePeriodSetting) {
      result.push({
        ...convertToPayrollSettings(prePeriodSetting),
        effectiveDate: prePeriodSetting.effectiveDate,
      });
    }
  }
  
  // Add all settings from within the period
  result.push(...settingsInPeriod.map(settings => ({
    ...convertToPayrollSettings(settings),
    effectiveDate: settings.effectiveDate,
  })));
  
  // Sort by effective date (earliest first) for commission calculation
  return result.sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));
}
