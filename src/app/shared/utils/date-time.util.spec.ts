import {
  formatIst,
  formatIstDate,
  formatIstDateTime,
  formatRelativeTime,
  parseUtcTimestamp,
  timestampMs,
} from './date-time.util';

describe('date-time.util', () => {
  // Fixed "now": 2026-12-03 18:00:00 UTC = 2026-12-03 23:30 IST
  const NOW = Date.UTC(2026, 11, 3, 18, 0, 0);
  const minus = (ms: number) => new Date(NOW - ms).toISOString().replace('Z', '');
  const MIN = 60_000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  describe('parseUtcTimestamp', () => {
    it('reads API timestamps without a zone designator as UTC', () => {
      expect(parseUtcTimestamp('2026-12-03T17:55:18.968')!.toISOString()).toBe(
        '2026-12-03T17:55:18.968Z',
      );
    });

    it('does not double-convert values that already carry Z or an offset', () => {
      expect(parseUtcTimestamp('2026-12-03T17:55:18Z')!.toISOString()).toBe(
        '2026-12-03T17:55:18.000Z',
      );
      expect(parseUtcTimestamp('2026-12-03T23:25:18+05:30')!.toISOString()).toBe(
        '2026-12-03T17:55:18.000Z',
      );
    });

    it('handles .NET 7-digit fractions and minute-only times', () => {
      expect(parseUtcTimestamp('2026-12-03T17:55:18.9681234')!.toISOString()).toBe(
        '2026-12-03T17:55:18.968Z',
      );
      expect(parseUtcTimestamp('2026-12-03T17:55')!.toISOString()).toBe(
        '2026-12-03T17:55:00.000Z',
      );
    });

    it('returns null for empty, invalid and .NET default values', () => {
      expect(parseUtcTimestamp(null)).toBeNull();
      expect(parseUtcTimestamp('')).toBeNull();
      expect(parseUtcTimestamp('not a date')).toBeNull();
      expect(parseUtcTimestamp('0001-01-01T00:00:00')).toBeNull();
    });

    it('passes Date and epoch values through unchanged', () => {
      expect(parseUtcTimestamp(new Date(NOW))!.getTime()).toBe(NOW);
      expect(parseUtcTimestamp(NOW)!.getTime()).toBe(NOW);
    });
  });

  describe('formatRelativeTime', () => {
    const rel = (v: string) => formatRelativeTime(v, NOW);

    it('shows "Just now" under one minute (past or future)', () => {
      expect(rel(minus(0))).toBe('Just now');
      expect(rel(minus(59_000))).toBe('Just now');
      expect(rel(minus(-30_000))).toBe('Just now');
    });

    it('formats minutes, hours and days with correct plurals', () => {
      expect(rel(minus(1 * MIN))).toBe('1 minute ago');
      expect(rel(minus(5 * MIN))).toBe('5 minutes ago');
      expect(rel(minus(1 * HOUR))).toBe('1 hour ago');
      expect(rel(minus(2 * HOUR))).toBe('2 hours ago');
      expect(rel(minus(1 * DAY))).toBe('1 day ago');
      expect(rel(minus(2 * DAY))).toBe('2 days ago');
      expect(rel(minus(60 * DAY))).toBe('2 months ago');
      expect(rel(minus(400 * DAY))).toBe('1 year ago');
    });

    it('formats future timestamps', () => {
      expect(rel(minus(-5 * MIN))).toBe('in 5 minutes');
      expect(rel(minus(-2 * HOUR))).toBe('in 2 hours');
      expect(rel(minus(-1 * DAY))).toBe('in 1 day');
    });

    it('regression: an ad posted just now is not "5h ago" for the zone-less API value', () => {
      // API sends UTC without "Z"; previously parsed as local time.
      expect(rel('2026-12-03T17:59:40.123')).toBe('Just now');
    });

    it('returns "" for missing values', () => {
      expect(formatRelativeTime(null, NOW)).toBe('');
    });
  });

  describe('IST calendar formatting', () => {
    it('converts UTC to Asia/Kolkata (UTC+05:30)', () => {
      expect(formatIstDateTime('2026-12-03T17:55:00')).toBe('03 Dec 2026, 11:25 PM');
      expect(formatIst('2026-12-03T17:55:00', 'HH:mm')).toBe('23:25');
    });

    it('rolls over to the next IST calendar day around UTC midnight', () => {
      // 18:30 UTC on the 3rd is 00:00 IST on the 4th
      expect(formatIstDate('2026-12-03T18:30:00')).toBe('04 Dec 2026');
      expect(formatIstDate('2026-12-03T18:29:59')).toBe('03 Dec 2026');
      // 23:50 UTC on Dec 31 is already Jan 1 in India
      expect(formatIstDate('2026-12-31T23:50:00')).toBe('01 Jan 2027');
    });

    it('returns "" for missing values', () => {
      expect(formatIstDate(undefined)).toBe('');
    });
  });

  it('timestampMs gives sortable epoch values (0 when missing)', () => {
    expect(timestampMs('2026-12-03T17:55:18.968')).toBe(Date.UTC(2026, 11, 3, 17, 55, 18, 968));
    expect(timestampMs(null)).toBe(0);
  });
});
