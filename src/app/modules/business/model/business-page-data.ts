import { PROMOTE_PAGES } from "./business-pages/promote-pages";
import { BUSINESS_PAGES } from "./business-pages/business-pages";
import { RESOURCES_PAGES } from "./business-pages/resources-pages";
import { VERIFICATION_PAGES } from "./business-pages/verification-pages";
import { TOOLS_PAGES } from "./business-pages/tools-pages";
import { BUYERS_PAGES } from "./business-pages/buyers-pages";
import { SUPPORT_PAGES } from "./business-pages/support-pages";
import { COMPANY_PAGES } from "./business-pages/company-pages";
import { LEGAL_PAGES } from "./business-pages/legal-pages";
import { TRUST_PAGES } from "./business-pages/trust-pages";
import { BusinessPage } from "./business-pages/business-page.model";

/**
 * Content of /business/page/:slug, one file per footer section. The links are
 * in BUSINESS_FOOTER_SECTIONS; every link needs an entry here.
 */
export const BUSINESS_PAGE_DATA: Record<string, BusinessPage> = {
  ...PROMOTE_PAGES,
  ...BUSINESS_PAGES,
  ...RESOURCES_PAGES,
  ...VERIFICATION_PAGES,
  ...TOOLS_PAGES,
  ...BUYERS_PAGES,
  ...SUPPORT_PAGES,
  ...COMPANY_PAGES,
  ...LEGAL_PAGES,
  ...TRUST_PAGES,
};
