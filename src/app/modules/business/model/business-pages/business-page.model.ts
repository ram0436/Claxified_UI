/** What the button of a footer page does. Exactly one kind per page. */
export type BusinessPageCta = { label: string } & (
  | { link: string }
  /** A page that needs a logged-in user: asks for login first. */
  | { account: string }
  | { email: string; subject: string }
  | { register: true }
);

/** Content of one business footer page (/business/page/:slug). */
export interface BusinessPage {
  /** Short name, as in the footer. */
  name: string;
  heading: string;
  /** Shown under the heading and used as the meta description. */
  summary: string;
  /** Not used on coming-soon pages, whose summary describes the plan. */
  intro?: string;
  /** The feature is not available yet: the page says so and describes the plan. */
  comingSoon?: boolean;
  /** Highlighted message; required for coming-soon pages. */
  notice?: string;
  /** List headings, when the usual ones do not fit the page. */
  featuresTitle?: string;
  stepsTitle?: string;
  benefitsTitle?: string;
  features: string[];
  benefits: string[];
  steps: string[];
  example?: string;
  faqs: { question: string; answer: string }[];
  cta: BusinessPageCta;
}
