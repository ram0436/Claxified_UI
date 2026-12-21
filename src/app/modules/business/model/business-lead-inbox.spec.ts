import {
  formatLeadBudget,
  formatLeadMobile,
  leadTelHref,
  readReceivedEnquiries,
  readReceivedQuotes,
  unwrapLeadList,
} from './business-lead-inbox';

const ENQUIRY = {
  id: 11,
  businessId: 188,
  offeringId: 33,
  userId: 42,
  customerName: 'Asha Rao',
  mobileNo: '9876543210',
  email: null,
  message: 'Do you deliver?',
  status: 1,
  isRead: false,
  createdOn: '2026-12-19T18:20:36.587',
};

const QUOTE = {
  id: 7,
  businessId: 188,
  userId: 42,
  customerName: 'Asha Rao',
  mobileNo: '9876543210',
  email: 'a@x.com',
  requirementDetails: 'Need 10 chairs',
  quantity: 10,
  expectedBudget: 25000,
  requiredBy: '2027-01-15T00:00:00',
  status: 1,
  businessResponse: null,
  respondedOn: null,
  isRead: true,
  createdOn: '2026-12-20T10:00:00',
};

describe('business-lead-inbox', () => {
  describe('unwrapLeadList', () => {
    it('accepts a plain array, JSON text and common wrappers', () => {
      expect(unwrapLeadList([ENQUIRY]).length).toBe(1);
      expect(unwrapLeadList(JSON.stringify([ENQUIRY])).length).toBe(1);
      expect(unwrapLeadList({ data: [ENQUIRY, ENQUIRY] }).length).toBe(2);
      expect(unwrapLeadList({ Result: [ENQUIRY] }).length).toBe(1);
      expect(unwrapLeadList(ENQUIRY).length).toBe(1);
    });

    it('returns nothing for empty or unreadable bodies', () => {
      expect(unwrapLeadList('')).toEqual([]);
      expect(unwrapLeadList('<html>')).toEqual([]);
      expect(unwrapLeadList(null)).toEqual([]);
      expect(unwrapLeadList({ message: 'none' })).toEqual([]);
    });
  });

  describe('readReceivedEnquiries', () => {
    it('reads the live GET shape (offeringName / offeringType, no businessId / offeringId)', () => {
      const live = [
        {
          id: 1,
          offeringName: 'Facebook Marketing',
          offeringType: 'Service',
          userId: 42,
          customerName: 'Asha Rao',
          mobileNo: '9876543210',
          email: null,
          message: 'Hi',
          status: 1,
          isRead: false,
          createdOn: '2026-12-19T19:07:25.3175243',
        },
      ];
      const [e] = readReceivedEnquiries(live, 188);
      expect(e.offeringName).toBe('Facebook Marketing');
      expect(e.offeringType).toBe('Service');
      expect(e.businessId).toBeNull();
      expect(e.offeringId).toBeNull();
      expect(e.isRead).toBeFalse();
      expect(readReceivedEnquiries([{ ...live[0], offeringType: '2' }], 188)[0].offeringType).toBe('');
    });

    it('maps the BusinessEnquiry fields without inventing values', () => {
      const [e] = readReceivedEnquiries([ENQUIRY], 188);
      expect(e.id).toBe(11);
      expect(e.offeringId).toBe(33);
      expect(e.offeringName).toBe('');
      expect(e.customerName).toBe('Asha Rao');
      expect(e.email).toBe('');
      expect(e.message).toBe('Do you deliver?');
      expect(e.status).toBe(1);
      expect(e.isRead).toBeFalse();
      expect(e.createdOn).toBe('2026-12-19T18:20:36.587');
    });

    it('reads PascalCase keys and an offering name when the API sends one', () => {
      const [e] = readReceivedEnquiries(
        [{ Id: 3, BusinessId: 188, OfferingId: 0, CustomerName: 'R', Offering: { Name: 'Plan' } }],
        188,
      );
      expect(e.id).toBe(3);
      expect(e.offeringId).toBeNull();
      expect(e.offeringName).toBe('Plan');
      expect(e.isRead).toBeNull();
    });

    it("drops records of another business and sorts newest first", () => {
      const list = readReceivedEnquiries(
        [
          { ...ENQUIRY, id: 1, createdOn: '2026-12-01T00:00:00' },
          { ...ENQUIRY, id: 2, businessId: 999 },
          { ...ENQUIRY, id: 3, createdOn: '2026-12-21T00:00:00' },
          { ...ENQUIRY, id: 4, createdOn: '0001-01-01T00:00:00' },
        ],
        188,
      );
      expect(list.map((e) => e.id)).toEqual([3, 1, 4]);
      expect(list[2].createdOn).toBeNull();
    });
  });

  describe('readReceivedQuotes', () => {
    it('maps the BusinessQuoteRequest fields', () => {
      const [q] = readReceivedQuotes({ data: [QUOTE] }, 188);
      expect(q.requirementDetails).toBe('Need 10 chairs');
      expect(q.quantity).toBe(10);
      expect(q.expectedBudget).toBe(25000);
      expect(q.requiredBy).toBe('2027-01-15T00:00:00');
      expect(q.businessResponse).toBe('');
      expect(q.respondedOn).toBeNull();
      expect(q.isRead).toBeTrue();
    });

    it('treats zero / missing optional numbers as not provided', () => {
      const [q] = readReceivedQuotes([{ ...QUOTE, quantity: 0, expectedBudget: null }], 188);
      expect(q.quantity).toBeNull();
      expect(q.expectedBudget).toBeNull();
    });
  });

  describe('formatting', () => {
    it('formats mobile numbers, tel links and budgets', () => {
      expect(formatLeadMobile('9876543210')).toBe('+91 98765 43210');
      expect(formatLeadMobile('919876543210')).toBe('+91 98765 43210');
      expect(formatLeadMobile('12345')).toBe('12345');
      expect(leadTelHref('9876543210')).toBe('tel:+919876543210');
      expect(leadTelHref('')).toBe('');
      expect(formatLeadBudget(25000)).toBe('₹25,000');
      expect(formatLeadBudget(150000)).toBe('₹1,50,000');
      expect(formatLeadBudget(null)).toBe('');
    });
  });
});
