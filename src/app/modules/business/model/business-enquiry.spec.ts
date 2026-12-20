import {
  BusinessLeadFormValue,
  LEAD_STATUS_NEW,
  buildBusinessEnquiryPayload,
  buildBusinessQuoteRequestPayload,
  currentLeadUserId,
  emptyLeadForm,
  isValidIsoDate,
  leadErrorMessage,
  parseOptionalPositive,
  readLeadResponse,
  toApiDate,
  validateLeadForm,
} from './business-enquiry';

const NOW = new Date('2026-12-19T18:20:36.587Z');

function form(over: Partial<BusinessLeadFormValue> = {}): BusinessLeadFormValue {
  return {
    ...emptyLeadForm(),
    customerName: '  Asha   Rao ',
    mobileNo: '98765 43210',
    details: 'Do you deliver to Whitefield?',
    ...over,
  };
}

describe('business-enquiry model', () => {
  describe('validateLeadForm', () => {
    it('requires name, mobile and message for an enquiry', () => {
      const errors = validateLeadForm('enquiry', emptyLeadForm(), '2026-12-19');
      expect(Object.keys(errors).sort()).toEqual(['customerName', 'details', 'mobileNo']);
    });

    it('accepts an enquiry without email', () => {
      expect(validateLeadForm('enquiry', form(), '2026-12-19')).toEqual({});
    });

    it('rejects an invalid mobile number and an invalid optional email', () => {
      const errors = validateLeadForm(
        'enquiry',
        form({ mobileNo: '12345', email: 'not-an-email' }),
        '2026-12-19',
      );
      expect(errors.mobileNo).toBeTruthy();
      expect(errors.email).toBeTruthy();
    });

    it('requires requirement details for a quote but leaves the rest optional', () => {
      const errors = validateLeadForm('quote', form({ details: '' }), '2026-12-19');
      expect(Object.keys(errors)).toEqual(['details']);
      expect(validateLeadForm('quote', form(), '2026-12-19')).toEqual({});
    });

    it('validates optional quote numbers and dates only when supplied', () => {
      const errors = validateLeadForm(
        'quote',
        form({ quantity: '2.5', expectedBudget: '-10', requiredBy: '2026-12-18' }),
        '2026-12-19',
      );
      expect(errors.quantity).toBeTruthy();
      expect(errors.expectedBudget).toBeTruthy();
      expect(errors.requiredBy).toBeTruthy();
      const ok = validateLeadForm(
        'quote',
        form({ quantity: 10, expectedBudget: '25000', requiredBy: '2026-12-19' }),
        '2026-12-19',
      );
      expect(ok).toEqual({});
    });
  });

  describe('parseOptionalPositive / dates', () => {
    it('returns null for empty or invalid values, never NaN', () => {
      for (const v of ['', '  ', null, undefined, 'abc', '0', '-1', 'NaN', '1e5']) {
        expect(parseOptionalPositive(v, { max: 1e9 })).toBeNull();
      }
      expect(parseOptionalPositive('1,500', { max: 1e9 })).toBe(1500);
      expect(parseOptionalPositive('2.5', { integer: true, max: 10 })).toBeNull();
    });

    it('accepts only real calendar dates and sends the picked day', () => {
      expect(isValidIsoDate('2026-02-30')).toBeFalse();
      expect(isValidIsoDate('2026-12-25')).toBeTrue();
      expect(toApiDate('2026-12-25')).toBe('2026-12-25T00:00:00');
    });
  });

  describe('buildBusinessEnquiryPayload', () => {
    it('maps the form and context to the BusinessEnquiry contract', () => {
      const payload = buildBusinessEnquiryPayload(form(), {
        businessId: 188,
        userId: 42,
        offeringId: 33,
        now: NOW,
      });
      expect(payload).toEqual({
        id: 0,
        businessId: 188,
        offeringId: 33,
        userId: 42,
        customerName: 'Asha Rao',
        mobileNo: '9876543210',
        message: 'Do you deliver to Whitefield?',
        status: LEAD_STATUS_NEW,
        isRead: false,
        createdOn: NOW.toISOString(),
      });
      expect('email' in payload).toBeFalse();
    });

    it('sends null userId for a visitor and 0 offeringId without an offering', () => {
      const payload = buildBusinessEnquiryPayload(form({ email: ' a@b.co ' }), {
        businessId: 5,
        userId: null,
        offeringId: null,
      });
      expect(payload.userId).toBeNull();
      expect(payload.offeringId).toBe(0);
      expect(payload.email).toBe('a@b.co');
    });
  });

  describe('buildBusinessQuoteRequestPayload', () => {
    it('omits optional fields that were left empty', () => {
      const payload = buildBusinessQuoteRequestPayload(form(), {
        businessId: 188,
        userId: null,
        now: NOW,
      }) as any;
      expect(payload.requirementDetails).toBe('Do you deliver to Whitefield?');
      for (const key of ['email', 'quantity', 'expectedBudget', 'requiredBy', 'businessResponse', 'respondedOn']) {
        expect(key in payload).withContext(key).toBeFalse();
      }
      expect(payload.status).toBe(LEAD_STATUS_NEW);
      expect(payload.isRead).toBeFalse();
      expect(payload.id).toBe(0);
    });

    it('includes valid quantity, budget and required-by date', () => {
      const payload = buildBusinessQuoteRequestPayload(
        form({ quantity: '12', expectedBudget: 2500.5, requiredBy: '2026-12-25' }),
        { businessId: 188, userId: 7, now: NOW },
      );
      expect(payload.quantity).toBe(12);
      expect(payload.expectedBudget).toBe(2500.5);
      expect(payload.requiredBy).toBe('2026-12-25T00:00:00');
      expect(payload.userId).toBe(7);
    });
  });

  describe('responses', () => {
    it('treats empty, text and success bodies as success with their message', () => {
      expect(readLeadResponse('')).toEqual({ ok: true, message: '' });
      expect(readLeadResponse('Enquiry created')).toEqual({ ok: true, message: 'Enquiry created' });
      expect(readLeadResponse('{"success":true,"message":"Saved"}')).toEqual({ ok: true, message: 'Saved' });
    });

    it('treats an explicit success:false as a failure', () => {
      expect(readLeadResponse('{"success":false,"message":"Invalid business"}')).toEqual({
        ok: false,
        message: 'Invalid business',
      });
      expect(readLeadResponse('false').ok).toBeFalse();
    });

    it('prefers the backend error message, then network / server wording', () => {
      expect(leadErrorMessage({ status: 400, error: { errors: { MobileNo: ['Bad mobile'] } } }, 'enquiry')).toBe('Bad mobile');
      expect(leadErrorMessage({ status: 0 }, 'quote')).toContain('internet');
      expect(leadErrorMessage({ status: 500 }, 'quote')).toContain('our side');
    });
  });

  it('reads the logged-in user id from storage, else null', () => {
    expect(currentLeadUserId({ getItem: () => '42' })).toBe(42);
    expect(currentLeadUserId({ getItem: () => null })).toBeNull();
    expect(currentLeadUserId({ getItem: () => 'abc' })).toBeNull();
    expect(currentLeadUserId(null)).toBeNull();
  });
});
