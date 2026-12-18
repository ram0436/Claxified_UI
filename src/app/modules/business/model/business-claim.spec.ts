import { HttpErrorResponse } from '@angular/common/http';
import {
  CLAIM_FALLBACK_ERROR,
  CLAIM_NETWORK_ERROR,
  CLAIM_SERVER_ERROR,
  claimErrorMessage,
  isValidClaimMobile,
  isValidClaimName,
  isValidClaimOtp,
  normalizeClaimMobile,
  normalizeClaimName,
  otpSendErrorMessage,
} from './business-claim';

const httpError = (status: number, error: unknown) =>
  new HttpErrorResponse({ status, error });

describe('business claim helpers', () => {
  it('validates the mobile number like Business Login (10 digits)', () => {
    expect(isValidClaimMobile('9876543210')).toBeTrue();
    expect(isValidClaimMobile('987654321')).toBeFalse();
    expect(isValidClaimMobile('98765432101')).toBeFalse();
    expect(isValidClaimMobile('98765 43210')).toBeFalse();
    expect(isValidClaimMobile('')).toBeFalse();
    expect(normalizeClaimMobile(' 98765-43210 ')).toBe('9876543210');
  });

  it('trims the name and requires at least 2 characters', () => {
    expect(normalizeClaimName('   Ravi   Kumar  ')).toBe('Ravi Kumar');
    expect(isValidClaimName('   ')).toBeFalse();
    expect(isValidClaimName(' R ')).toBeFalse();
    expect(isValidClaimName(' Ravi ')).toBeTrue();
  });

  it('accepts only a 4-digit OTP', () => {
    expect(isValidClaimOtp('1181')).toBeTrue();
    expect(isValidClaimOtp('118')).toBeFalse();
    expect(isValidClaimOtp('11a1')).toBeFalse();
  });

  it('shows the backend message of a failed claim (400 { success:false, message })', () => {
    const msg = 'Business claim failed. Please verify your mobile number and OTP.';
    expect(claimErrorMessage(httpError(400, { success: false, message: msg }))).toBe(msg);
  });

  it('reads other error shapes: plain text, JSON text, ProblemDetails', () => {
    expect(claimErrorMessage(httpError(400, 'OTP expired'))).toBe('OTP expired');
    expect(claimErrorMessage(httpError(400, '{"message":"Invalid OTP"}'))).toBe('Invalid OTP');
    expect(
      claimErrorMessage(
        httpError(400, { title: 'One or more validation errors occurred.', errors: { otp: ['The otp field is required.'] } }),
      ),
    ).toBe('The otp field is required.');
  });

  it('falls back by failure kind when the body has no message', () => {
    expect(claimErrorMessage(httpError(0, null))).toBe(CLAIM_NETWORK_ERROR);
    expect(claimErrorMessage(httpError(500, '<html>error</html>'))).toBe(CLAIM_SERVER_ERROR);
    expect(claimErrorMessage(httpError(400, {}))).toBe(CLAIM_FALLBACK_ERROR);
    expect(claimErrorMessage(new Error('x'))).toBe(CLAIM_FALLBACK_ERROR);
  });

  it('describes a failed OTP request', () => {
    expect(otpSendErrorMessage(httpError(0, null))).toBe(CLAIM_NETWORK_ERROR);
    expect(otpSendErrorMessage(httpError(429, { message: 'Too many requests' }))).toBe('Too many requests');
    expect(otpSendErrorMessage(httpError(500, null))).toContain("couldn't send the OTP");
  });
});
