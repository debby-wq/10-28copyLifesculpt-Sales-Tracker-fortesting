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
 * Converts a Date object or ISO string to "YYYY-MM-DD" format for input fields.
 * Preserves the local date without timezone conversion.
 * 
 * @param date - Date object or ISO date string
 * @returns Date string in "YYYY-MM-DD" format
 */
export function dateToInputString(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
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
