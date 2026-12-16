import { SalaryPeriod } from '../enum/SalaryPeriod';

/** Category id of Jobs in Common/GetAllCategory (see CATEGORY_MAPPING). */
export const JOB_CATEGORY_ID = 4;

/**
 * Shown for a job with no salary. Jobs have no price, so the "Price on
 * request" label other categories use does not fit them.
 */
export const JOB_NEGOTIABLE_LABEL = 'Negotiable';

export function isJobCategory(categoryId: unknown): boolean {
  return Number(categoryId) === JOB_CATEGORY_ID;
}

function amount(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * The salary range of a job record. Job APIs use salaryFrom / salaryTo;
 * some list endpoints use minSalary / maxSalary. 0 or empty means "not set".
 */
export function jobSalaryRange(job: any): { from: number | null; to: number | null } {
  return {
    from: amount(job?.salaryFrom) ?? amount(job?.minSalary),
    to: amount(job?.salaryTo) ?? amount(job?.maxSalary),
  };
}

/** Whether the job has any salary amount to show. */
export function hasJobSalary(job: any): boolean {
  const { from, to } = jobSalaryRange(job);
  return from !== null || to !== null;
}

const PERIOD_SUFFIX: Record<number, string> = {
  [SalaryPeriod.Hourly]: '/hour',
  [SalaryPeriod.Weekly]: '/week',
  [SalaryPeriod.Monthly]: '/month',
  [SalaryPeriod.Yearly]: '/year',
};

/**
 * One-line salary label for job cards: "₹15,000 - ₹20,000/month",
 * "₹15,000/month", or "Negotiable" when no salary is set.
 */
export function formatJobSalaryLabel(job: any): string {
  const { from, to } = jobSalaryRange(job);
  if (from === null && to === null) return JOB_NEGOTIABLE_LABEL;
  const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
  const suffix = PERIOD_SUFFIX[Number(job?.salaryPeriodType)] || '';
  const range =
    from !== null && to !== null && from !== to
      ? `${inr(from)} - ${inr(to)}`
      : inr((from ?? to) as number);
  return `${range}${suffix}`;
}
