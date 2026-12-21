import {
  hasLeadSession,
  leadCustomerFromProfile,
  missingProfileMessage,
  profileMobile,
} from './business-enquiry';

function storage(values: Record<string, string>): Pick<Storage, 'getItem'> {
  return { getItem: (k: string) => (k in values ? values[k] : null) };
}

describe('business-enquiry: logged-in customer', () => {
  describe('hasLeadSession', () => {
    it('needs both an auth token and a positive user id', () => {
      expect(hasLeadSession(storage({ authToken: 'jwt', id: '42' }))).toBeTrue();
      expect(hasLeadSession(storage({ id: '42' }))).toBeFalse();
      expect(hasLeadSession(storage({ authToken: 'jwt' }))).toBeFalse();
      expect(hasLeadSession(storage({ authToken: 'null', id: '42' }))).toBeFalse();
      expect(hasLeadSession(storage({ authToken: 'jwt', id: '0' }))).toBeFalse();
      expect(hasLeadSession(null)).toBeFalse();
    });
  });

  describe('profileMobile', () => {
    it('keeps a 10-digit number and drops a +91 / 0 prefix', () => {
      expect(profileMobile('9876543210')).toBe('9876543210');
      expect(profileMobile('+91 98765-43210')).toBe('9876543210');
      expect(profileMobile('09876543210')).toBe('9876543210');
    });

    it('treats anything else as missing', () => {
      expect(profileMobile('')).toBe('');
      expect(profileMobile(null)).toBe('');
      expect(profileMobile('12345')).toBe('');
    });
  });

  describe('leadCustomerFromProfile (GET User/{id} returns an array of Users)', () => {
    it('reads first + last name, mobile and email', () => {
      const c = leadCustomerFromProfile(
        [{ firstName: 'Asha', lastName: 'Rao', mobileNo: '9876543210', email: 'a@x.com' }],
        42,
      );
      expect(c).toEqual({
        userId: 42,
        name: 'Asha Rao',
        mobileNo: '9876543210',
        email: 'a@x.com',
        missing: [],
      });
    });

    it('uses the session first name only when the profile has none', () => {
      expect(leadCustomerFromProfile([{ firstName: '', mobileNo: '9876543210' }], 1, 'Asha').name).toBe('Asha');
      expect(leadCustomerFromProfile([{ firstName: 'Ravi', mobileNo: '9876543210' }], 1, 'Asha').name).toBe('Ravi');
    });

    it('reports missing name / mobile instead of inventing values', () => {
      const c = leadCustomerFromProfile([{ firstName: null, lastName: null, mobileNo: '' }], 7, 'null');
      expect(c.name).toBe('');
      expect(c.mobileNo).toBe('');
      expect(c.missing).toEqual(['customerName', 'mobileNo']);
      expect(missingProfileMessage(c.missing)).toContain('your name and a valid 10-digit mobile number');
    });

    it('handles an empty response', () => {
      const c = leadCustomerFromProfile([], 7);
      expect(c.userId).toBe(7);
      expect(c.missing).toEqual(['customerName', 'mobileNo']);
    });

    it('ignores an invalid profile email', () => {
      expect(leadCustomerFromProfile([{ firstName: 'A B', mobileNo: '9876543210', email: 'nope' }], 1).email).toBe('');
    });
  });
});
