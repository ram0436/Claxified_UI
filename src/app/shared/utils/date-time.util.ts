import { formatDate } from '@angular/common';

/**
 * Centralised date/time handling for Claxified.
 *
 * - The API stores and returns server timestamps (createdOn, modifiedOn,
 *   publishedAt, createdDate, ...) in UTC but serialises them WITHOUT a
 *   timezone designator, e.g. "2026-12-03T17:55:18.968". `new Date()` (and
 *   Angular's DatePipe) would read that as the browser's local time, which
 *   shifts every timestamp by the viewer's UTC offset ("5h ago" for an ad
 *   posted just now). `parseUtcTimestamp()` reads such values as UTC.
 * - Calendar dates / clock times are always displayed in Indian Standard Time
 *   (Asia/Kolkata), regardless of the machine's timezone.
 * - Relative times use one format everywhere: "Just now", "5 minutes ago",
 *   "in 2 hours", ...
 *
 * Only use these helpers for server-generated timestamps. User-entered
 * wall-clock values (event start times, offer validity dates) are not UTC
 * instants and keep their existing handling.
 */

export const IST_TIME_ZONE = 'Asia/Kolkata';
/**
 * Angular's formatDate() takes a UTC offset rather than an IANA zone name.
 * Asia/Kolkata has been a fixed UTC+05:30 with no daylight saving since 1945,
 * so the offset is exact for every timestamp the app handles.
 */
export const IST_UTC_OFFSET = '+0530';

/** Standard display formats (Angular DatePipe syntax). */
export const DATE_FORMAT = 'dd MMM yyyy'; // 03 Dec 2026
export const DATE_TIME_FORMAT = 'dd MMM yyyy, h:mm a'; // 03 Dec 2026, 11:25 PM
export const TIME_FORMAT = 'h:mm a'; // 11:25 PM

export type DateInput = string | number | Date | null | undefined;

/** ISO date-time with no "Z" and no "+hh:mm" / "-hh:mm" suffix. */
const ISO_WITHOUT_ZONE =
  /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)(\.\d+)?$/;

/**
 * Parses a server timestamp as a UTC instant.
 * - "2026-12-03T17:55:18.968"        -> treated as UTC
 * - "2026-12-03T17:55:18Z" / "+05:30" -> honoured as given (no double conversion)
 * - Date / epoch milliseconds         -> used as-is
 * Returns null for empty, invalid or .NET default (0001-01-01) values.
 */
export function parseUtcTimestamp(value: DateInput): Date | null {
  if (value === null || value === undefined || value === '') return null;

  let date: Date;
  if (value instanceof Date) {
    date = new Date(value.getTime());
  } else if (typeof value === 'number') {
    date = new Date(value);
  } else {
    const raw = String(value).trim();
    const m = raw.match(ISO_WITHOUT_ZONE);
    if (m) {
      // Normalise to millisecond precision (.NET can send 7 fractional digits,
      // which some browsers refuse to parse) and mark as UTC.
      const fraction = m[3] ? m[3].slice(0, 4).padEnd(4, '0') : '';
      const time = m[2].length === 5 ? `${m[2]}:00` : m[2];
      date = new Date(`${m[1]}T${time}${fraction}Z`);
    } else {
      date = new Date(raw);
    }
  }

  if (isNaN(date.getTime()) || date.getUTCFullYear() < 1900) return null;
  return date;
}

/** Formats a server timestamp as an IST calendar date / clock time. */
export function formatIst(value: DateInput, format: string = DATE_FORMAT): string {
  const date = parseUtcTimestamp(value);
  return date ? formatDate(date, format, 'en-US', IST_UTC_OFFSET) : '';
}

export function formatIstDate(value: DateInput): string {
  return formatIst(value, DATE_FORMAT);
}

export function formatIstDateTime(value: DateInput): string {
  return formatIst(value, DATE_TIME_FORMAT);
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

/**
 * The single relative-time format used across the app:
 *   < 1 minute  -> "Just now"
 *   minutes     -> "5 minutes ago" / "in 5 minutes"
 *   hours       -> "1 hour ago"    / "in 2 hours"
 *   days        -> "2 days ago"    / "in 3 days"
 *   months      -> "3 months ago"  (30+ days)
 *   years       -> "1 year ago"    (365+ days)
 * Elapsed time is computed between two absolute instants, so it is the same in
 * every timezone. `now` is injectable for tests.
 */
export function formatRelativeTime(value: DateInput, now: DateInput = Date.now()): string {
  const date = parseUtcTimestamp(value);
  const reference = parseUtcTimestamp(now);
  if (!date || !reference) return '';

  const diff = reference.getTime() - date.getTime();
  const abs = Math.abs(diff);
  if (abs < MINUTE) return 'Just now';

  let text: string;
  if (abs < HOUR) text = plural(Math.floor(abs / MINUTE), 'minute');
  else if (abs < DAY) text = plural(Math.floor(abs / HOUR), 'hour');
  else if (abs < 30 * DAY) text = plural(Math.floor(abs / DAY), 'day');
  else if (abs < 365 * DAY) text = plural(Math.floor(abs / (30 * DAY)), 'month');
  else text = plural(Math.floor(abs / (365 * DAY)), 'year');

  return diff > 0 ? `${text} ago` : `in ${text}`;
}

/** Epoch milliseconds of a server timestamp (0 when missing) - for sorting. */
export function timestampMs(value: DateInput): number {
  return parseUtcTimestamp(value)?.getTime() ?? 0;
}
