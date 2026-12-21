import { CLAIM_MOBILE_PATTERN, messageFromBody } from './business-claim';

/**
 * Business Details: Enquiry and Request a Quote.
 *
 *   POST Business/create-business-enquiry       body: BusinessEnquiry
 *   POST Business/create-business-quote-request body: BusinessQuoteRequest
 *
 * Field types follow the API's Swagger contract (swagger/v1/swagger.json):
 * - `id`, `businessId`, `offeringId` are non-nullable int64.
 * - `userId` is a nullable int64: an anonymous visitor sends null.
 * - `status` is the BusinessEnquiryStatus / BusinessQuoteRequestStatus enum
 *   (values 1-6, names not published); a new record starts at the first
 *   value, 1.
 * - `isRead` is false for a new record: the business has not read it yet.
 * - Optional values (email, quantity, budget, required-by, business response,
 *   responded-on) are nullable and are left out of the body when empty, so
 *   the backend stores its own default (null). No NaN, '' or undefined is
 *   ever sent.
 */

/** Value for `id` when creating a record: the backend assigns the real id. */
export const NEW_RECORD_ID = 0;
/** First BusinessEnquiryStatus / BusinessQuoteRequestStatus value: a new request. */
export const LEAD_STATUS_NEW = 1;
/** `offeringId` when an enquiry is about the business, not one offering. */
export const NO_OFFERING_ID = 0;

export const LEAD_NAME_MIN_LENGTH = 2;
export const LEAD_NAME_MAX_LENGTH = 100;
export const LEAD_MESSAGE_MIN_LENGTH = 10;
export const LEAD_MESSAGE_MAX_LENGTH = 1000;
export const LEAD_EMAIL_MAX_LENGTH = 150;
/** Upper bounds keep values inside the API's int32 / double columns. */
export const LEAD_QUANTITY_MAX = 1_000_000;
export const LEAD_BUDGET_MAX = 1_000_000_000;

/** Business Login / Claim rule: a 10-digit mobile number without +91. */
export const LEAD_MOBILE_PATTERN = CLAIM_MOBILE_PATTERN;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface BusinessEnquiryPayload {
  id: number;
  businessId: number;
  offeringId: number;
  userId: number | null;
  customerName: string;
  mobileNo: string;
  email?: string;
  message: string;
  status: number;
  isRead: boolean;
  createdOn: string;
}

export interface BusinessQuoteRequestPayload {
  id: number;
  businessId: number;
  userId: number | null;
  customerName: string;
  mobileNo: string;
  email?: string;
  requirementDetails: string;
  quantity?: number;
  expectedBudget?: number;
  requiredBy?: string;
  status: number;
  businessResponse?: string;
  respondedOn?: string;
  isRead: boolean;
  createdOn: string;
}

export type BusinessLeadMode = 'enquiry' | 'quote';

/** Data passed to the Enquiry / Request a Quote dialog. */
export interface BusinessLeadDialogData {
  mode: BusinessLeadMode;
  businessId: number;
  businessName: string;
  /**
   * `BusinessEnquiry.offeringId`: the id of the item the enquiry is about -
   * the BusinessOffering id for a generic offering, the product id for a
   * product, the service id for a service (see resolveEnquiryOfferingId).
   * null / absent for an enquiry about the whole business.
   */
  offeringId?: number | null;
  /** Shown in the dialog and used to pre-fill the message. */
  offeringName?: string | null;
}

/** What the dialog closes with after the API confirmed the request. */
export interface BusinessLeadDialogResult {
  sent: true;
  mode: BusinessLeadMode;
  message: string;
}

/** The raw values of the form, as typed. */
export interface BusinessLeadFormValue {
  customerName: string;
  mobileNo: string;
  email: string;
  /** Enquiry message, or the quote's requirement details. */
  details: string;
  quantity: string | number | null;
  expectedBudget: string | number | null;
  /** yyyy-MM-dd from <input type="date">, or ''. */
  requiredBy: string;
}

export type BusinessLeadField = keyof BusinessLeadFormValue;
export type BusinessLeadErrors = Partial<Record<BusinessLeadField, string>>;

export function emptyLeadForm(): BusinessLeadFormValue {
  return {
    customerName: '',
    mobileNo: '',
    email: '',
    details: '',
    quantity: '',
    expectedBudget: '',
    requiredBy: '',
  };
}

// ---------------------------------------------------------------------------
// Normalising
// ---------------------------------------------------------------------------

export function normalizeLeadText(value: unknown): string {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

/** Keeps line breaks in multi-line text, trims the ends. */
export function normalizeLeadMessage(value: unknown): string {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Digits only: "+91 98765-43210" becomes "919876543210". */
export function normalizeLeadMobile(value: unknown): string {
  return String(value ?? '').replace(/\D/g, '');
}

/**
 * A positive number typed in an optional field, or null when it is empty or
 * invalid (NaN, 0, negative, too large, or not a whole number when required).
 */
export function parseOptionalPositive(
  value: unknown,
  options: { integer?: boolean; max: number },
): number | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim().replace(/,/g, '');
  if (!raw) return null;
  if (!/^\d+(\.\d+)?$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || n > options.max) return null;
  if (options.integer && !Number.isInteger(n)) return null;
  return n;
}

/** Local yyyy-MM-dd for today (used as the date picker's minimum). */
export function todayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** True for a real calendar date written as yyyy-MM-dd. */
export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return false;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
  );
}

/**
 * The API date-time for a picked calendar day. Sent without a time-zone
 * suffix (midnight of that day), as the app's other date fields are, so the
 * backend stores the day the user picked; converting local midnight to UTC
 * would move Indian dates to the previous day.
 */
export function toApiDate(isoDate: string): string {
  return `${isoDate}T00:00:00`;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export function validateLeadForm(
  mode: BusinessLeadMode,
  form: BusinessLeadFormValue,
  today: string = todayIsoDate(),
): BusinessLeadErrors {
  const errors: BusinessLeadErrors = {};

  const name = normalizeLeadText(form.customerName);
  if (!name) errors.customerName = 'Please enter your name.';
  else if (name.length < LEAD_NAME_MIN_LENGTH)
    errors.customerName = 'Name must be at least 2 characters.';
  else if (name.length > LEAD_NAME_MAX_LENGTH)
    errors.customerName = `Name must be at most ${LEAD_NAME_MAX_LENGTH} characters.`;

  const mobile = normalizeLeadMobile(form.mobileNo);
  if (!mobile) errors.mobileNo = 'Please enter your mobile number.';
  else if (!LEAD_MOBILE_PATTERN.test(mobile))
    errors.mobileNo = 'Enter a valid 10-digit mobile number.';

  const email = String(form.email ?? '').trim();
  if (email && (!EMAIL_PATTERN.test(email) || email.length > LEAD_EMAIL_MAX_LENGTH))
    errors.email = 'Enter a valid email address, or leave it empty.';

  const details = normalizeLeadMessage(form.details);
  const what = mode === 'quote' ? 'your requirement' : 'your message';
  if (!details) errors.details = `Please describe ${what}.`;
  else if (details.length < LEAD_MESSAGE_MIN_LENGTH)
    errors.details = `Please add a little more detail (at least ${LEAD_MESSAGE_MIN_LENGTH} characters).`;
  else if (details.length > LEAD_MESSAGE_MAX_LENGTH)
    errors.details = `Please keep it under ${LEAD_MESSAGE_MAX_LENGTH} characters.`;

  if (mode === 'quote') {
    const qty = String(form.quantity ?? '').trim();
    if (qty && parseOptionalPositive(qty, { integer: true, max: LEAD_QUANTITY_MAX }) === null)
      errors.quantity = 'Enter a whole number greater than 0, or leave it empty.';

    const budget = String(form.expectedBudget ?? '').trim();
    if (budget && parseOptionalPositive(budget, { max: LEAD_BUDGET_MAX }) === null)
      errors.expectedBudget = 'Enter an amount greater than 0, or leave it empty.';

    const by = String(form.requiredBy ?? '').trim();
    if (by && !isValidIsoDate(by)) errors.requiredBy = 'Enter a valid date, or leave it empty.';
    else if (by && by < today) errors.requiredBy = 'Pick today or a later date.';
  }

  return errors;
}

// ---------------------------------------------------------------------------
// Payloads
// ---------------------------------------------------------------------------

export interface LeadContext {
  businessId: number;
  /** Logged-in user id, or null for a visitor. */
  userId: number | null;
  /** Enquiry only. */
  offeringId?: number | null;
  now?: Date;
}

function positiveIdOrNull(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** The logged-in user's id as the app stores it (localStorage "id"), else null. */
export function currentLeadUserId(storage: Pick<Storage, 'getItem'> | null): number | null {
  try {
    return positiveIdOrNull(storage?.getItem('id'));
  } catch {
    return null;
  }
}

/**
 * True when the app holds a login session: the auth token and the user id
 * the login popup stores (LoginComponent / Business registration).
 */
export function hasLeadSession(storage: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const token = String(storage?.getItem('authToken') ?? '').trim();
    return !!token && token !== 'null' && token !== 'undefined' &&
      currentLeadUserId(storage) !== null;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Which item an enquiry is about (`offeringId`)
// ---------------------------------------------------------------------------
//
// `offeringId` is the id of the item being viewed or clicked:
//   .../{business}/offering/{offeringSlug}/{id}        -> id        (BusinessOffering)
//   .../{business}/product/{offeringSlug}/{productId}  -> productId (BusinessProduct)
//   .../{business}/service/{offeringSlug}/{serviceId}  -> serviceId (BusinessService)
// (legacy: /business/offering/:id, /business/product/:productId,
//  /business/service/:serviceId). Cards use the id of the card's record.

export type EnquiryItemKind = 'offering' | 'product' | 'service';

/** What an Enquiry click is about. */
export type EnquirySubject =
  /** The business as a whole (Contact Us): no item. */
  | { kind: 'business' }
  /**
   * An offering, product or service, with its loaded record. `routeId` is
   * the id from the detail page URL when the click came from that page; it
   * must match the record's id.
   */
  | { kind: EnquiryItemKind; record: unknown; routeId?: number | null };

export type EnquiryOfferingResolution =
  | { ok: true; offeringId: number | null }
  | {
      ok: false;
      /** Shown to the user. */
      message: string;
      /** For developers: what is wrong. */
      detail: string;
    };

/** The URL parameter holding the item id on each detail page. */
export const DETAIL_ROUTE_ID_PARAM: Record<EnquiryItemKind, string> = {
  offering: 'id',
  product: 'productId',
  service: 'serviceId',
};

/**
 * The item id from a detail page URL (`:id`, `:productId` or `:serviceId`),
 * or null when it is not a positive whole number. The slug is never read.
 */
export function itemIdFromRoute(
  kind: EnquiryItemKind,
  params: { get(name: string): string | null } | null | undefined,
): number | null {
  const raw = String(params?.get(DETAIL_ROUTE_ID_PARAM[kind]) ?? '').trim();
  if (!/^\d+$/.test(raw)) return null;
  return positiveIdOrNull(raw);
}

/**
 * The `offeringId` an enquiry sends: the selected item's own id, checked
 * against the detail page URL id when there is one. A missing or
 * mismatched id is reported instead of being sent as 0 or as another id.
 */
export function resolveEnquiryOfferingId(
  subject: EnquirySubject,
): EnquiryOfferingResolution {
  if (subject.kind === 'business') return { ok: true, offeringId: null };

  const what = subject.kind;
  const record = subject.record as Record<string, unknown> | null | undefined;
  const id = positiveIdOrNull(record?.['id']);
  const failure = (detail: string): EnquiryOfferingResolution => ({
    ok: false,
    message: `We couldn't identify this ${what}. Please reload the page and try again.`,
    detail,
  });

  if (id === null) return failure(`The loaded ${what} record has no valid id.`);
  const routeId = subject.routeId;
  if (routeId !== undefined && routeId !== null && routeId !== id) {
    return failure(`The URL ${what} id (${routeId}) does not match the loaded ${what} (${id}).`);
  }
  return { ok: true, offeringId: id };
}

// ---------------------------------------------------------------------------
// Logged-in customer (name / mobile come from the user's Claxified profile)
// ---------------------------------------------------------------------------

/** Profile fields the forms need and the user cannot edit there. */
export type LeadProfileField = 'customerName' | 'mobileNo';

export interface LeadCustomer {
  /** Logged-in user id (localStorage "id"), sent as `userId`. */
  userId: number;
  /** "First Last" from the profile; '' when missing. */
  name: string;
  /** 10 digits without +91; '' when missing or not a valid number. */
  mobileNo: string;
  /** Profile email, used only to pre-fill the (editable) email box. */
  email: string;
  /** Required fields that are missing or invalid in the profile. */
  missing: LeadProfileField[];
}

/**
 * A mobile number from the profile as the forms send it: 10 digits. A
 * leading country code 91 (12 digits) or trunk 0 (11 digits) is dropped;
 * anything else that is not 10 digits counts as missing.
 */
export function profileMobile(value: unknown): string {
  let digits = normalizeLeadMobile(value);
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return LEAD_MOBILE_PATTERN.test(digits) ? digits : '';
}

/**
 * Builds the customer from `GET User/{id}` (an array of `Users`: firstName,
 * lastName, mobileNo, email ...). `sessionName` is the first name the login
 * stored (localStorage "firstName"), used only when the profile has no name.
 */
export function leadCustomerFromProfile(
  response: unknown,
  userId: number,
  sessionName?: string | null,
): LeadCustomer {
  const user = (Array.isArray(response) ? response[0] : response) as
    | Record<string, unknown>
    | null
    | undefined;
  const u = user && typeof user === 'object' ? user : {};

  const fullName = normalizeLeadText(
    [u['firstName'], u['lastName']]
      .map((v) => normalizeLeadText(v))
      .filter((v) => v && v !== 'null' && v !== 'undefined')
      .join(' '),
  );
  const fallback = normalizeLeadText(sessionName);
  const name =
    fullName ||
    (fallback && fallback !== 'null' && fallback !== 'undefined' ? fallback : '');

  const mobileNo = profileMobile(u['mobileNo']);
  const rawEmail = String(u['email'] ?? '').trim();
  const email =
    rawEmail && EMAIL_PATTERN.test(rawEmail) && rawEmail.length <= LEAD_EMAIL_MAX_LENGTH
      ? rawEmail
      : '';

  const missing: LeadProfileField[] = [];
  if (name.length < LEAD_NAME_MIN_LENGTH) missing.push('customerName');
  if (!mobileNo) missing.push('mobileNo');

  return {
    userId,
    name: name.slice(0, LEAD_NAME_MAX_LENGTH),
    mobileNo,
    email,
    missing,
  };
}

/** The message shown when the profile lacks the name and / or mobile number. */
export function missingProfileMessage(missing: LeadProfileField[]): string {
  const parts = [
    missing.includes('customerName') ? 'your name' : '',
    missing.includes('mobileNo') ? 'a valid 10-digit mobile number' : '',
  ].filter(Boolean);
  if (!parts.length) return '';
  return `Your Claxified profile is missing ${parts.join(' and ')}. Please complete your profile to continue.`;
}

export function buildBusinessEnquiryPayload(
  form: BusinessLeadFormValue,
  ctx: LeadContext,
): BusinessEnquiryPayload {
  const payload: BusinessEnquiryPayload = {
    id: NEW_RECORD_ID,
    businessId: Number(ctx.businessId),
    offeringId: positiveIdOrNull(ctx.offeringId) ?? NO_OFFERING_ID,
    userId: positiveIdOrNull(ctx.userId),
    customerName: normalizeLeadText(form.customerName),
    mobileNo: normalizeLeadMobile(form.mobileNo),
    message: normalizeLeadMessage(form.details),
    status: LEAD_STATUS_NEW,
    isRead: false,
    createdOn: (ctx.now ?? new Date()).toISOString(),
  };
  const email = String(form.email ?? '').trim();
  if (email) payload.email = email;
  return payload;
}

export function buildBusinessQuoteRequestPayload(
  form: BusinessLeadFormValue,
  ctx: LeadContext,
): BusinessQuoteRequestPayload {
  const payload: BusinessQuoteRequestPayload = {
    id: NEW_RECORD_ID,
    businessId: Number(ctx.businessId),
    userId: positiveIdOrNull(ctx.userId),
    customerName: normalizeLeadText(form.customerName),
    mobileNo: normalizeLeadMobile(form.mobileNo),
    requirementDetails: normalizeLeadMessage(form.details),
    status: LEAD_STATUS_NEW,
    // businessResponse / respondedOn are filled in when the business replies.
    isRead: false,
    createdOn: (ctx.now ?? new Date()).toISOString(),
  };
  const email = String(form.email ?? '').trim();
  if (email) payload.email = email;

  const quantity = parseOptionalPositive(form.quantity, {
    integer: true,
    max: LEAD_QUANTITY_MAX,
  });
  if (quantity !== null) payload.quantity = quantity;

  const budget = parseOptionalPositive(form.expectedBudget, { max: LEAD_BUDGET_MAX });
  if (budget !== null) payload.expectedBudget = budget;

  const by = String(form.requiredBy ?? '').trim();
  if (by && isValidIsoDate(by)) payload.requiredBy = toApiDate(by);

  return payload;
}

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

export interface LeadSubmitOutcome {
  ok: boolean;
  /** The backend's message, '' when it sent none. */
  message: string;
}

/**
 * Reads a 2xx response body. Swagger documents only "200 Success" with no
 * schema, so any shape is accepted: empty, plain text, `true`, or an object
 * with `success` / `message`. Only an explicit `success: false` (or `false`)
 * turns a 2xx into a failure.
 */
export function readLeadResponse(body: unknown): LeadSubmitOutcome {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    const raw = body.trim();
    if (!raw) return { ok: true, message: '' };
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: true, message: raw.startsWith('<') ? '' : raw };
    }
  }
  if (parsed === false) return { ok: false, message: '' };
  if (parsed && typeof parsed === 'object') {
    const b = parsed as Record<string, unknown>;
    const success = b['success'] ?? b['Success'] ?? b['isSuccess'];
    return { ok: success !== false, message: messageFromBody(parsed) };
  }
  return { ok: true, message: typeof parsed === 'string' ? parsed : '' };
}

export const LEAD_NETWORK_ERROR =
  "Couldn't reach Claxified. Check your internet connection and try again.";
export const LEAD_SERVER_ERROR =
  'Something went wrong on our side. Please try again in a moment.';

export function leadErrorMessage(error: unknown, mode: BusinessLeadMode): string {
  const e = error as { status?: number; error?: unknown } | null;
  const fromBody = messageFromBody(e?.error);
  if (fromBody) return fromBody;
  if (e?.status === 0) return LEAD_NETWORK_ERROR;
  if ((e?.status ?? 0) >= 500) return LEAD_SERVER_ERROR;
  return mode === 'quote'
    ? "We couldn't send your quote request. Please check the details and try again."
    : "We couldn't send your enquiry. Please check the details and try again.";
}

export function leadSuccessFallback(mode: BusinessLeadMode, businessName: string): string {
  const to = normalizeLeadText(businessName) || 'the business';
  return mode === 'quote'
    ? `Your quote request has been sent to ${to}.`
    : `Your enquiry has been sent to ${to}.`;
}
