/**
 * Date utility functions to handle dates without timezone offset issues.
 * 
 * Always treat dates from <input type="date"> as simple "YYYY-MM-DD" strings,
 * and when converting to Date objects, use local timezone to avoid the +1 day shift.
 */

/**
 * Converts a "YYYY-MM-DD" string to a Date object in local timezone.
 * This avoids the UTC conversion that causes the +1 day offset.
 * 
 * @param dateStr - Date string in "YYYY-MM-DD" format
 * @returns Date object in local timezone
 */
export function dateStringToLocal(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Converts a Date object or date string to "YYYY-MM-DD" format for input fields.
 * Preserves the local date without timezone conversion.
 * 
 * @param date - Date object or date string (YYYY-MM-DD or ISO format)
 * @returns Date string in "YYYY-MM-DD" format
 */
export function dateToInputString(date: Date | string): string {
  if (typeof date === 'string') {
    // If it's already in YYYY-MM-DD format, return as-is
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return date;
    }
    // If it's an ISO string, parse manually to avoid UTC conversion
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  }
  
  // For Date objects, extract local date components
  const d = date as Date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Gets today's date in "YYYY-MM-DD" format for input fields.
 * 
 * @returns Today's date string in "YYYY-MM-DD" format
 */
export function getTodayInputString(): string {
  const today = new Date();
  return dateToInputString(today);
}

/**
 * Safely converts any date value (Date object, ISO string, or YYYY-MM-DD string)
 * to a local Date object without timezone shifts.
 * 
 * This is crucial for dates from the API which come as ISO strings (e.g., "2025-10-26T05:00:00.000Z")
 * that would be parsed as UTC, causing a day shift when displayed in local timezone.
 * 
 * @param date - Date object, ISO string, or YYYY-MM-DD string
 * @returns Date object in local timezone representing the same calendar date
 */
export function normalizeDate(date: Date | string): Date {
  if (date instanceof Date) {
    return date;
  }
  
  // Extract just the date part from ISO strings or YYYY-MM-DD strings
  // This prevents UTC conversion issues
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = parseInt(match[1]);
    const month = parseInt(match[2]);
    const day = parseInt(match[3]);
    return new Date(year, month - 1, day);
  }
  
  // Fallback to Date constructor (shouldn't normally reach here)
  return new Date(date);
}
