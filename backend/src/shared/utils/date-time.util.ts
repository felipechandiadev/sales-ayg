import { DateTime, Settings } from 'luxon';
import { Logger } from '@nestjs/common';

const logger = new Logger('DateTimeUtil');

/**
 * DateTimeUtil
 * 
 * Utility module for consistent date/time handling across the backend.
 * Uses Luxon with Santiago, Chile timezone (America/Santiago).
 * 
 * All timestamps are stored as UTC in the database, but this utility
 * ensures consistent handling when displaying, filtering, or computing dates.
 * 
 * Uses timezone: America/Santiago (Chile)
 * 
 * @example
 * // Get current time in Santiago
 * const now = DateTimeUtil.now();
 * logger.log(now.toString()); // 2026-03-27T23:30:45.123-03:00
 * 
 * @example
 * // Create a date in Santiago timezone
 * const date = DateTimeUtil.fromISO('2026-03-27T12:00:00Z');
 * logger.log(date.toLocaleString()); // 3/27/2026, 9:00 AM
 * 
 * @example
 * // Get ISO string for database storage (always UTC)
 * const iso = DateTimeUtil.now().toISO(); // 2026-03-27T23:30:45.123Z
 * 
 * @example
 * // Format date for display
 * const formatted = DateTimeUtil.now().toFormat('dd/MM/yyyy HH:mm');
 */
export class DateTimeUtil {
  /**
   * Default timezone for Santiago, Chile
   * Used by all methods in this utility
   */
  static readonly TIMEZONE = 'America/Santiago';

  /**
   * Initialize DateTime settings (call once at app startup)
   * Sets default zone to Santiago for consistency
   */
  static initialize(): void {
    Settings.defaultZone = this.TIMEZONE;
  }

  /**
   * Get current timestamp in Santiago timezone
   * @returns DateTime in Santiago timezone
   * 
   * @example
   * const now = DateTimeUtil.now();
   * // Returns current time in America/Santiago timezone
   */
  static now(): DateTime {
    return DateTime.now().setZone(this.TIMEZONE);
  }

  /**
   * Get ISO string for current time (UTC for database storage)
   * @returns ISO 8601 string in UTC
   * 
   * @example
   * const isoString = DateTimeUtil.nowISO();
   * // Returns: "2026-03-27T23:30:45.123Z"
   */
  static nowISO(): string {
    return this.now().toISO() || '';
  }

  /**
   * Get ISO string for current time with milliseconds
   * Use this when you need exact timestamps for events/logs
   * @returns ISO string with milliseconds
   */
  static nowISOWithMs(): string {
    return this.now().toISO({ includeOffset: true, suppressMilliseconds: false }) || '';
  }

  /**
   * Create DateTime from ISO string
   * Always interprets in UTC, then converts to Santiago timezone for display
   * @param isoString - ISO 8601 string (typically from database)
   * @returns DateTime in Santiago timezone
   * 
   * @example
   * const dt = DateTimeUtil.fromISO('2026-03-27T12:00:00Z');
   * // Returns 09:00 in Santiago (UTC-3)
   */
  static fromISO(isoString: string | Date): DateTime {
    if (isoString instanceof Date) {
      return DateTime.fromJSDate(isoString).setZone(this.TIMEZONE);
    }
    return DateTime.fromISO(isoString).setZone(this.TIMEZONE);
  }

  /**
   * Create DateTime from JavaScript Date object
   * @param jsDate - JavaScript Date object
   * @returns DateTime in Santiago timezone
   */
  static fromJSDate(jsDate: Date): DateTime {
    return DateTime.fromJSDate(jsDate).setZone(this.TIMEZONE);
  }

  /**
   * Create DateTime from components (year, month, day, etc.)
   * @param options - Object with year, month, day, hour, minute, second
   * @returns DateTime in Santiago timezone
   * 
   * @example
   * const dt = DateTimeUtil.fromObject({ year: 2026, month: 3, day: 27, hour: 14, minute: 30 });
   */
  static fromObject(options: {
    year?: number;
    month?: number;
    day?: number;
    hour?: number;
    minute?: number;
    second?: number;
  }): DateTime {
    return DateTime.fromObject(options).setZone(this.TIMEZONE);
  }

  /**
   * Parse a date string with custom format
   * @param text - Date string to parse
   * @param format - Luxon format string (e.g., 'dd/MM/yyyy')
   * @returns DateTime in Santiago timezone
   * 
   * @example
   * const dt = DateTimeUtil.fromFormat('27/03/2026', 'dd/MM/yyyy');
   */
  static fromFormat(text: string, format: string): DateTime {
    return DateTime.fromFormat(text, format).setZone(this.TIMEZONE);
  }

  /**
   * Get start of day (00:00:00) in Santiago timezone
   * Useful for daily statistics queries
   * @param dateObj - Date to get start of day for (optional, defaults to today)
   * @returns DateTime at start of day (00:00:00)
   * 
   * @example
   * const startOfToday = DateTimeUtil.startOfDay();
   * // Returns 2026-03-27T00:00:00.000-03:00
   */
  static startOfDay(dateObj?: DateTime | Date | string): DateTime {
    let dt: DateTime;
    if (dateObj instanceof DateTime) {
      dt = dateObj;
    } else if (dateObj instanceof Date) {
      dt = this.fromJSDate(dateObj);
    } else if (typeof dateObj === 'string') {
      dt = this.fromISO(dateObj);
    } else {
      dt = this.now();
    }
    return dt.startOf('day');
  }

  /**
   * Get end of day (23:59:59) in Santiago timezone
   * Useful for daily statistics queries
   * @param dateObj - Date to get end of day for (optional, defaults to today)
   * @returns DateTime at end of day (23:59:59)
   */
  static endOfDay(dateObj?: DateTime | Date | string): DateTime {
    let dt: DateTime;
    if (dateObj instanceof DateTime) {
      dt = dateObj;
    } else if (dateObj instanceof Date) {
      dt = this.fromJSDate(dateObj);
    } else if (typeof dateObj === 'string') {
      dt = this.fromISO(dateObj);
    } else {
      dt = this.now();
    }
    return dt.endOf('day');
  }

  /**
   * Format DateTime for display
   * @param dateObj - DateTime, Date, or ISO string to format
   * @param format - Luxon format string (default: 'dd/MM/yyyy HH:mm')
   * @returns Formatted string
   * 
   * @example
   * DateTimeUtil.format('2026-03-27T23:30:00Z', 'dd/MM/yyyy HH:mm');
   * // Returns: "27/03/2026 20:30" (in Santiago time)
   * 
   * @example
   * DateTimeUtil.format(new Date(), 'EEEE, dd MMMM yyyy');
   * // Returns: "Friday, 28 March 2026"
   */
  static format(
    dateObj: DateTime | Date | string,
    format: string = 'dd/MM/yyyy HH:mm'
  ): string {
    let dt: DateTime;
    if (dateObj instanceof DateTime) {
      dt = dateObj;
    } else if (dateObj instanceof Date) {
      dt = this.fromJSDate(dateObj);
    } else if (typeof dateObj === 'string') {
      dt = this.fromISO(dateObj);
    } else {
      return '';
    }
    return dt.toFormat(format);
  }

  /**
   * Compare two dates
   * Returns -1 if date1 < date2, 0 if equal, 1 if date1 > date2
   * @param date1 - First date to compare
   * @param date2 - Second date to compare
   * @returns Comparison result: -1 | 0 | 1
   */
  static compare(date1: DateTime | Date | string, date2: DateTime | Date | string): -1 | 0 | 1 {
    const dt1 = this.ensureDateTime(date1);
    const dt2 = this.ensureDateTime(date2);

    if (dt1 < dt2) return -1;
    if (dt1 > dt2) return 1;
    return 0;
  }

  /**
   * Check if date1 is before date2
   */
  static isBefore(date1: DateTime | Date | string, date2: DateTime | Date | string): boolean {
    const dt1 = this.ensureDateTime(date1);
    const dt2 = this.ensureDateTime(date2);
    return dt1 < dt2;
  }

  /**
   * Check if date1 is after date2
   */
  static isAfter(date1: DateTime | Date | string, date2: DateTime | Date | string): boolean {
    const dt1 = this.ensureDateTime(date1);
    const dt2 = this.ensureDateTime(date2);
    return dt1 > dt2;
  }

  /**
   * Check if date1 equals date2
   */
  static isEqual(date1: DateTime | Date | string, date2: DateTime | Date | string): boolean {
    const dt1 = this.ensureDateTime(date1);
    const dt2 = this.ensureDateTime(date2);
    return dt1.equals(dt2);
  }

  /**
   * Add duration to a date
   * @param dateObj - Base date
   * @param duration - Luxon Duration object
   * @returns New DateTime with duration added
   * 
   * @example
   * const nextWeek = DateTimeUtil.plus(DateTimeUtil.now(), { weeks: 1 });
   * const tomorrow = DateTimeUtil.plus(DateTimeUtil.now(), { days: 1 });
   */
  static plus(
    dateObj: DateTime | Date | string,
    duration: {
      years?: number;
      months?: number;
      weeks?: number;
      days?: number;
      hours?: number;
      minutes?: number;
      seconds?: number;
    }
  ): DateTime {
    const dt = this.ensureDateTime(dateObj);
    return dt.plus(duration);
  }

  /**
   * Subtract duration from a date
   */
  static minus(
    dateObj: DateTime | Date | string,
    duration: {
      years?: number;
      months?: number;
      weeks?: number;
      days?: number;
      hours?: number;
      minutes?: number;
      seconds?: number;
    }
  ): DateTime {
    const dt = this.ensureDateTime(dateObj);
    return dt.minus(duration);
  }

  /**
   * Get days between two dates
   * @returns Number of complete days between dates
   */
  static daysBetween(date1: DateTime | Date | string, date2: DateTime | Date | string): number {
    const dt1 = this.ensureDateTime(date1);
    const dt2 = this.ensureDateTime(date2);
    return Math.floor(dt2.diff(dt1, 'days').days);
  }

  /**
   * Get milliseconds between two dates
   */
  static milliSecondsBetween(date1: DateTime | Date | string, date2: DateTime | Date | string): number {
    const dt1 = this.ensureDateTime(date1);
    const dt2 = this.ensureDateTime(date2);
    return dt2.diff(dt1, 'milliseconds').milliseconds;
  }

  /**
   * Get day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday
   * @param dateObj - Date to get day of week for
   * @returns Day of week (0-6)
   */
  static getDayOfWeek(dateObj: DateTime | Date | string): number {
    const dt = this.ensureDateTime(dateObj);
    // Luxon uses 1=Monday, so convert to JavaScript standard
    return dt.weekday === 7 ? 0 : dt.weekday;
  }

  /**
   * Get day name (e.g., "Monday")
   */
  static getDayName(dateObj: DateTime | Date | string): string {
    const dt = this.ensureDateTime(dateObj);
    return dt.toFormat('EEEE');
  }

  /**
   * Get month name (e.g., "March")
   */
  static getMonthName(dateObj: DateTime | Date | string): string {
    const dt = this.ensureDateTime(dateObj);
    return dt.toFormat('MMMM');
  }

  /**
   * Get age in years from birthdate
   */
  static getAge(birthDate: DateTime | Date | string): number {
    const birth = this.ensureDateTime(birthDate);
    const diff = this.now().diff(birth, 'years');
    return Math.floor(diff.years);
  }

  // ============= PRIVATE HELPERS =============

  /**
   * Internal helper to ensure input is DateTime
   */
  private static ensureDateTime(dateObj: DateTime | Date | string): DateTime {
    if (dateObj instanceof DateTime) {
      return dateObj;
    } else if (dateObj instanceof Date) {
      return this.fromJSDate(dateObj);
    } else {
      return this.fromISO(dateObj);
    }
  }
}

/**
 * Timestamp Utility - for quick timestamp operations
 * All timestamps use Santiago timezone
 */
export class TimestampUtil {
  /**
   * Get current timestamp as ISO string (UTC)
   * Use this for database timestamps
   * @returns ISO 8601 string in UTC (e.g., "2026-03-27T23:30:45.123Z")
   */
  static now(): string {
    return DateTimeUtil.nowISO();
  }

  /**
   * Get current timestamp for response DTOs
   * Returns ISO string that can be directly serialized
   * @returns ISO string suitable for JSON responses
   */
  static nowForResponse(): string {
    return DateTimeUtil.nowISO();
  }

  /**
   * Get current timestamp with full precision
   * For event logging or audit trails
   * @returns ISO string with milliseconds precision
   */
  static nowForLogs(): string {
    return DateTimeUtil.nowISOWithMs();
  }

  /**
   * Parse and format timestamp for display
   * @param timestamp - ISO timestamp string
   * @returns Formatted date string for UI (dd/MM/yyyy HH:mm)
   */
  static toDisplay(timestamp: string): string {
    return DateTimeUtil.format(timestamp, 'dd/MM/yyyy HH:mm');
  }

  /**
   * Parse and format timestamp with full date and time
   */
  static toDisplayLong(timestamp: string): string {
    return DateTimeUtil.format(timestamp, 'EEEE, dd MMMM yyyy HH:mm:ss');
  }
}
