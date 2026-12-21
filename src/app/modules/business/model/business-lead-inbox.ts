import { timestampMs } from 'src/app/shared/utils/date-time.util';

/**
 * Received business leads, for the business owner's dashboard.
 *
 *   GET Business/business-enquiry/{businessId}
 *   GET Business/business-quote/{businessId}
 *
 * Swagger (swagger/v1/swagger.json) documents both as "200 Success" without
 * a response schema. The shapes below were observed from the live API
 * (2026-12-21); they are NOT the POST models:
 *
 *   enquiry: [{ id, offeringName, offeringType, userId, customerName,
 *               mobileNo, email, message, status, isRead, createdOn }]
 *            - no businessId and no offeringId; the backend joins the
 *              offering and returns its name and type ("Service", ...).
 *   quote:   [{ id, businessId, userId, customerName, mobileNo, email,
 *               requirementDetails, quantity, expectedBudget, requiredBy,
 *               status, businessResponse, respondedOn, isRead, createdOn }]
 *            - same fields as the BusinessQuoteRequest POST model.
 *
 * `businessId` / `offeringId` are still read when present, in case the
 * backend adds them.
 *
 * The readers are tolerant of how the list is delivered (a plain array, a
 * `{ data | result | items | value: [...] }` wrapper, text/plain JSON, or
 * PascalCase keys) because the envelope is not documented. Values that are
 * missing stay empty / null and are simply not shown: nothing is invented.
 * An offering name is read only if the response itself carries one.
 *
 * `status` is the BusinessEnquiryStatus / BusinessQuoteRequestStatus enum:
 * Swagger publishes only its numbers (1-6), not their meaning, so it is
 * kept as a number and shown as a code, never mapped to invented labels.
 */

export interface ReceivedEnquiry {
  id: number;
  businessId: number | null;
  /** BusinessOffering id, or null when the enquiry is about the business. */
  offeringId: number | null;
  /** Offering name as the API returns it (GET has it; POST does not). */
  offeringName: string;
  /** Offering type label as the API returns it, e.g. "Service"; '' if none. */
  offeringType: string;
  userId: number | null;
  customerName: string;
  /** As stored (normally 10 digits). */
  mobileNo: string;
  email: string;
  message: string;
  status: number | null;
  /** null when the response does not say. */
  isRead: boolean | null;
  /** ISO date-time string, or null. */
  createdOn: string | null;
}

export interface ReceivedQuote {
  id: number;
  businessId: number | null;
  userId: number | null;
  customerName: string;
  mobileNo: string;
  email: string;
  requirementDetails: string;
  quantity: number | null;
  expectedBudget: number | null;
  requiredBy: string | null;
  status: number | null;
  businessResponse: string;
  respondedOn: string | null;
  isRead: boolean | null;
  createdOn: string | null;
}

type Raw = Record<string, unknown>;

/** A property by its camelCase name, or the PascalCase variant. */
function pick(o: Raw, key: string): unknown {
  if (key in o) return o[key];
  const pascal = key.charAt(0).toUpperCase() + key.slice(1);
  return o[pascal];
}

function text(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value).trim();
  return s === 'null' || s === 'undefined' ? '' : s;
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function positiveId(value: unknown): number | null {
  const n = num(value);
  return n !== null && n > 0 ? n : null;
}

function bool(value: unknown): boolean | null {
  if (value === true || value === 'true' || value === 1) return true;
  if (value === false || value === 'false' || value === 0) return false;
  return null;
}

/**
 * A date-time string the browser can read, or null. "0001-01-01..." is
 * .NET's DateTime.MinValue (an unset date) and counts as missing.
 */
function date(value: unknown): string | null {
  const s = text(value);
  if (!s || s.startsWith('0001-01-01')) return null;
  return Number.isNaN(new Date(s).getTime()) ? null : s;
}

/** The records in a response body, however the list is wrapped. */
export function unwrapLeadList(body: unknown): Raw[] {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    const raw = body.trim();
    if (!raw) return [];
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (Array.isArray(parsed)) {
    return parsed.filter((r): r is Raw => !!r && typeof r === 'object');
  }
  if (parsed && typeof parsed === 'object') {
    const o = parsed as Raw;
    for (const key of ['data', 'result', 'items', 'value', 'records']) {
      const inner = pick(o, key);
      if (Array.isArray(inner)) return unwrapLeadList(inner);
    }
    // A single record.
    if (pick(o, 'id') !== undefined) return [o];
  }
  return [];
}

function offeringNameOf(o: Raw): string {
  const direct = text(pick(o, 'offeringName'));
  if (direct) return direct;
  for (const key of ['offering', 'businessOffering']) {
    const nested = pick(o, key);
    if (nested && typeof nested === 'object') {
      const name = text(pick(nested as Raw, 'name'));
      if (name) return name;
    }
  }
  return '';
}

/**
 * The API returns a label such as "Service". A bare number (an enum value
 * without a published name) is not shown.
 */
function offeringTypeOf(o: Raw): string {
  const value = text(pick(o, 'offeringType'));
  return value && !/^\d+$/.test(value) ? value : '';
}

export function toReceivedEnquiry(o: Raw): ReceivedEnquiry {
  return {
    id: num(pick(o, 'id')) ?? 0,
    businessId: positiveId(pick(o, 'businessId')),
    offeringId: positiveId(pick(o, 'offeringId')),
    offeringName: offeringNameOf(o),
    offeringType: offeringTypeOf(o),
    userId: positiveId(pick(o, 'userId')),
    customerName: text(pick(o, 'customerName')),
    mobileNo: text(pick(o, 'mobileNo')),
    email: text(pick(o, 'email')),
    message: text(pick(o, 'message')),
    status: num(pick(o, 'status')),
    isRead: bool(pick(o, 'isRead')),
    createdOn: date(pick(o, 'createdOn')),
  };
}

export function toReceivedQuote(o: Raw): ReceivedQuote {
  const quantity = num(pick(o, 'quantity'));
  const budget = num(pick(o, 'expectedBudget'));
  return {
    id: num(pick(o, 'id')) ?? 0,
    businessId: positiveId(pick(o, 'businessId')),
    userId: positiveId(pick(o, 'userId')),
    customerName: text(pick(o, 'customerName')),
    mobileNo: text(pick(o, 'mobileNo')),
    email: text(pick(o, 'email')),
    requirementDetails: text(pick(o, 'requirementDetails')),
    quantity: quantity !== null && quantity > 0 ? quantity : null,
    expectedBudget: budget !== null && budget > 0 ? budget : null,
    requiredBy: date(pick(o, 'requiredBy')),
    status: num(pick(o, 'status')),
    businessResponse: text(pick(o, 'businessResponse')),
    respondedOn: date(pick(o, 'respondedOn')),
    isRead: bool(pick(o, 'isRead')),
    createdOn: date(pick(o, 'createdOn')),
  };
}

/** Server timestamps are UTC (often without a "Z"); see timestampMs. */
function time(value: string | null): number {
  return value ? timestampMs(value) : 0;
}

/** Newest first; records without a date go last, then by id (newest first). */
function newestFirst<T extends { createdOn: string | null; id: number }>(
  a: T,
  b: T,
): number {
  return time(b.createdOn) - time(a.createdOn) || b.id - a.id;
}

/**
 * Keeps only records of the business that was asked for: a record naming a
 * different businessId is dropped (records without one are kept, the URL
 * already names the business). The server must still enforce ownership.
 */
function ofBusiness<T extends { businessId: number | null }>(
  businessId: number,
): (r: T) => boolean {
  return (r) => r.businessId === null || r.businessId === businessId;
}

export function readReceivedEnquiries(
  body: unknown,
  businessId: number,
): ReceivedEnquiry[] {
  return unwrapLeadList(body)
    .map(toReceivedEnquiry)
    .filter(ofBusiness<ReceivedEnquiry>(businessId))
    .sort(newestFirst);
}

export function readReceivedQuotes(
  body: unknown,
  businessId: number,
): ReceivedQuote[] {
  return unwrapLeadList(body)
    .map(toReceivedQuote)
    .filter(ofBusiness<ReceivedQuote>(businessId))
    .sort(newestFirst);
}

/** "+91 98765 43210" for a 10-digit number; anything else as stored. */
export function formatLeadMobile(value: string): string {
  const digits = (value || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return value || '';
}

/** tel: link for a stored mobile number, '' when it has no digits. */
export function leadTelHref(value: string): string {
  const digits = (value || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `tel:+91${digits}` : `tel:+${digits}`;
}

/** ₹ amount in Indian grouping, e.g. "₹25,000" or "₹1,250.50". */
export function formatLeadBudget(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '';
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
