import {
  formatJobSalaryLabel,
  hasJobSalary,
  isJobCategory,
} from './job-salary.util';

describe('job salary label', () => {
  it('only treats category 4 as Jobs', () => {
    expect(isJobCategory(4)).toBeTrue();
    expect(isJobCategory('4')).toBeTrue();
    expect(isJobCategory(2)).toBeFalse();
  });

  it('shows "Negotiable" when no salary is set', () => {
    const job = { salaryFrom: 0, salaryTo: 0, minSalary: null, salaryPeriodType: 2 };
    expect(hasJobSalary(job)).toBeFalse();
    expect(formatJobSalaryLabel(job)).toBe('Negotiable');
  });

  it('shows the salary when there is one', () => {
    expect(formatJobSalaryLabel({ salaryFrom: 15000, salaryTo: 0, salaryPeriodType: 2 })).toBe(
      '₹15,000/month',
    );
    expect(
      formatJobSalaryLabel({ salaryFrom: 15000, salaryTo: 20000, salaryPeriodType: 4 }),
    ).toBe('₹15,000 - ₹20,000/year');
    expect(formatJobSalaryLabel({ minSalary: 500, salaryPeriodType: 1 })).toBe('₹500/hour');
  });
});
