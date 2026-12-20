import { HttpErrorResponse } from '@angular/common/http';

/**
 * Claim This Business.
 *
 * POST Business/business-claim?businessId=&mobileNo=&otp=&name=  (empty body)
 *
 * The OTP is sent beforehand with the existing Auth/SendLoginOTP endpoint
 * (the one Business Login uses); business-claim only verifies it.
 *
 * Responses seen from the API:
 *   200 { success: true,  message: "Business claimed successfully" }
 *   400 { success: false, message: "Business claim failed. Please verify your mobile number and OTP." }
 */
export interface BusinessClaimRequest {
  businessId: number;
  /** 10-digit mobile number without the +91 prefix (as Business Login sends it). */
  mobileNo: string;
  otp: string;
  name: string;
}

export interface BusinessClaimResponse {
  success: boolean;
  message?: string;
}

/** Data passed to the claim dialog by the Business Profile. */
export interface BusinessClaimDialogData {
  businessId: number;
  businessName: string;
}

/** What the claim dialog closes with. Undefined when it is closed without a claim. */
export interface BusinessClaimDialogResult {
  claimed: true;
  message: string;
}

/** Same rule Business Login uses for the mobile number: exactly 10 digits. */
export const CLAIM_MOBILE_PATTERN = /^[0-9]{10}$/;
/** Business Login sends and verifies 4-digit OTPs. */
export const CLAIM_OTP_LENGTH = 4;
/** Business Login's resend cooldown. */
export const CLAIM_RESEND_SECONDS = 30;
/** Business Login's minimum owner-name length. */
export const CLAIM_NAME_MIN_LENGTH = 2;

export const CLAIM_FALLBACK_ERROR =
  'Business claim failed. Please verify your mobile number and OTP.';
export const CLAIM_NETWORK_ERROR =
  "Couldn't reach Claxified. Check your internet connection and try again.";
export const CLAIM_SERVER_ERROR =
  'Something went wrong on our side. Please try again in a moment.';

export function normalizeClaimMobile(value: unknown): string {
  return String(value ?? '').replace(/\D/g, '');
}

export function normalizeClaimName(value: unknown): string {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

export function isValidClaimMobile(value: unknown): boolean {
  return CLAIM_MOBILE_PATTERN.test(String(value ?? ''));
}

export function isValidClaimName(value: unknown): boolean {
  return normalizeClaimName(value).length >= CLAIM_NAME_MIN_LENGTH;
}

export function isValidClaimOtp(value: unknown): boolean {
  return new RegExp(`^[0-9]{${CLAIM_OTP_LENGTH}}$`).test(String(value ?? ''));
}

function firstText(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

/** Pulls a readable message out of a body of any of the shapes the API uses. */
export function messageFromBody(body: unknown): string {
  if (!body) return '';
  if (typeof body === 'string') {
    const raw = body.trim();
    if (!raw) return '';
    try {
      return messageFromBody(JSON.parse(raw));
    } catch {
      // A plain-text message; ignore HTML error pages.
      return raw.startsWith('<') ? '' : raw;
    }
  }
  if (typeof body !== 'object') return '';
  const b = body as Record<string, any>;
  const fromErrors =
    b['errors'] && typeof b['errors'] === 'object'
      ? Object.values(b['errors'])
          .flat()
          .find((m) => typeof m === 'string' && m.trim())
      : '';
  return firstText(b['message'], b['Message'], fromErrors, b['detail'], b['title']);
}

/**
 * The message to show for a failed claim request:
 * the backend's own message when there is one, otherwise a message for the
 * kind of failure (network, server, other).
 */
export function claimErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse || (error && typeof error === 'object' && 'status' in (error as any))) {
    const e = error as HttpErrorResponse;
    const fromBody = messageFromBody(e.error);
    if (fromBody) return fromBody;
    if (e.status === 0) return CLAIM_NETWORK_ERROR;
    if (e.status >= 500) return CLAIM_SERVER_ERROR;
    return CLAIM_FALLBACK_ERROR;
  }
  return CLAIM_FALLBACK_ERROR;
}

/** Message for a failed Auth/SendLoginOTP request. */
export function otpSendErrorMessage(error: unknown): string {
  const e = error as HttpErrorResponse | undefined;
  const fromBody = messageFromBody(e?.error);
  if (fromBody) return fromBody;
  if (e?.status === 0) return CLAIM_NETWORK_ERROR;
  return "We couldn't send the OTP. Please check the number and try again.";
}
