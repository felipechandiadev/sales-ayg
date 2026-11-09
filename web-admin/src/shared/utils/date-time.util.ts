import { DateTime } from 'luxon';

/**
 * Date/Time utilities for frontend
 * Uses Santiago, Chile timezone (America/Santiago)
 */

export class DateTimeUtil {
  private static readonly TIMEZONE = 'America/Santiago';

  /**
   * Get current date/time in Santiago timezone
   */
  static now(): DateTime {
    return DateTime.now().setZone(this.TIMEZONE);
  }

  /**
   * Get current ISO string in UTC (for API calls)
   */
  static nowISO(): string {
    return this.now().toUTC().toISO()!;
  }

  /**
   * Format a date for display in Santiago timezone
   */
  static format(date: Date | string | DateTime, format: string = 'dd/MM/yyyy HH:mm'): string {
    const dt = this.toDateTime(date);
    return dt.toFormat(format);
  }

  /**
   * Format date for display (short date)
   */
  static toDisplay(date: Date | string | DateTime): string {
    return this.format(date, 'dd/MM/yyyy');
  }

  /**
   * Format date and time for display
   */
  static toDisplayLong(date: Date | string | DateTime): string {
    return this.format(date, 'dd/MM/yyyy HH:mm:ss');
  }

  /**
   * Convert various date inputs to DateTime in Santiago timezone
   */
  static toDateTime(date: Date | string | DateTime): DateTime {
    if (date instanceof DateTime) {
      return date.setZone(this.TIMEZONE);
    }

    if (date instanceof Date) {
      return DateTime.fromJSDate(date).setZone(this.TIMEZONE);
    }

    if (typeof date === 'string') {
      // Assume ISO string from backend (UTC)
      return DateTime.fromISO(date, { zone: 'utc' }).setZone(this.TIMEZONE);
    }

    throw new Error('Invalid date input');
  }

  /**
   * Get day name in Spanish
   */
  static getDayName(date: Date | string | DateTime): string {
    const dt = this.toDateTime(date);
    const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    return days[dt.weekday % 7];
  }

  /**
   * Get month name in Spanish
   */
  static getMonthName(date: Date | string | DateTime): string {
    const dt = this.toDateTime(date);
    const months = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    return months[dt.month - 1];
  }

  /**
   * Check if date is before another
   */
  static isBefore(date1: Date | string | DateTime, date2: Date | string | DateTime): boolean {
    const dt1 = this.toDateTime(date1);
    const dt2 = this.toDateTime(date2);
    return dt1 < dt2;
  }

  /**
   * Check if date is after another
   */
  static isAfter(date1: Date | string | DateTime, date2: Date | string | DateTime): boolean {
    const dt1 = this.toDateTime(date1);
    const dt2 = this.toDateTime(date2);
    return dt1 > dt2;
  }

  /**
   * Check if dates are equal
   */
  static isEqual(date1: Date | string | DateTime, date2: Date | string | DateTime): boolean {
    const dt1 = this.toDateTime(date1);
    const dt2 = this.toDateTime(date2);
    return dt1.equals(dt2);
  }

  /**
   * Get days between two dates
   */
  static daysBetween(date1: Date | string | DateTime, date2: Date | string | DateTime): number {
    const dt1 = this.toDateTime(date1);
    const dt2 = this.toDateTime(date2);
    return Math.floor(dt2.diff(dt1, 'days').days);
  }

  /**
   * Add duration to date
   */
  static plus(date: Date | string | DateTime, duration: { years?: number; months?: number; days?: number; hours?: number; minutes?: number }): DateTime {
    const dt = this.toDateTime(date);
    return dt.plus(duration);
  }

  /**
   * Subtract duration from date
   */
  static minus(date: Date | string | DateTime, duration: { years?: number; months?: number; days?: number; hours?: number; minutes?: number }): DateTime {
    const dt = this.toDateTime(date);
    return dt.minus(duration);
  }

  /**
   * Get start of day
   */
  static startOfDay(date?: Date | string | DateTime): DateTime {
    const dt = date ? this.toDateTime(date) : this.now();
    return dt.startOf('day');
  }

  /**
   * Get end of day
   */
  static endOfDay(date?: Date | string | DateTime): DateTime {
    const dt = date ? this.toDateTime(date) : this.now();
    return dt.endOf('day');
  }

  /**
   * Get age from birth date
   */
  static getAge(birthDate: Date | string | DateTime): number {
    const birth = this.toDateTime(birthDate);
    const now = this.now();
    return Math.floor(now.diff(birth, 'years').years);
  }
}

/**
 * Quick timestamp utilities
 */
export class TimestampUtil {
  /**
   * Get current timestamp (ISO string, UTC)
   */
  static now(): string {
    return DateTimeUtil.nowISO();
  }

  /**
   * Format timestamp for display
   */
  static toDisplay(timestamp: string): string {
    return DateTimeUtil.toDisplay(timestamp);
  }

  /**
   * Format timestamp for long display
   */
  static toDisplayLong(timestamp: string): string {
    return DateTimeUtil.toDisplayLong(timestamp);
  }
}