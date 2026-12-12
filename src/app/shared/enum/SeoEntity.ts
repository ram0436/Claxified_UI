/**
 * Keys of the backend SEOMetaData table (GET api/Seo/GetByEntity).
 *
 * A record is identified by (entityType, entityModule, entityId); ids are only
 * unique within one module, so all three are always sent together.
 *
 * Values mirror the backend enums SeoEntityType / SeoEntityModule. Verified
 * against live records: ClassifiedAd modules 1-11 (= classified categoryId),
 * Business profile (2, null), BusinessProduct (2, 12), BusinessService (2, 13),
 * Event (3, null).
 */
export enum SeoEntityType {
  ClassifiedAd = 1,
  Business = 2,
  Event = 3,
  News = 4,
  PublicNotice = 5,
}

export enum SeoEntityModule {
  // Classified ads: same numbers as the classified categoryId (see CATEGORY_ID_TO_SLUG)
  Gadgets = 1,
  Vehicles = 2,
  Properties = 3,
  Jobs = 4,
  Electronics = 5,
  Furniture = 6,
  Books = 7,
  Sports = 8,
  Pets = 9,
  Fashion = 10,
  CommercialServices = 11,

  // Business offerings: OfferingType + 11 (see business-offering.enum.ts)
  BusinessProduct = 12,
  BusinessService = 13,
  BusinessCourse = 14,
  BusinessMedicalService = 15,
  BusinessRoomAccommodation = 16,
  BusinessMenuItem = 17,
  BusinessProperty = 18,
  BusinessRentalVehicle = 19,
  BusinessEvent = 20,
  BusinessTourPackage = 21,
  BusinessMembershipPlan = 22,
}

/** Distance between OfferingType (1-11) and its SeoEntityModule (12-22). */
const BUSINESS_OFFERING_MODULE_OFFSET = 11;

export interface SeoEntityKey {
  entityType: SeoEntityType;
  /** null for entities without modules (Business profile, Event, News, Public Notice). */
  entityModule: SeoEntityModule | null;
  entityId: number;
}

/** SEO module of a business offering, or null for an unknown offering type. */
export function businessOfferingSeoModule(
  offeringType: number | null | undefined,
): SeoEntityModule | null {
  const type = Number(offeringType);
  if (!Number.isInteger(type) || type < 1 || type > 11) return null;
  return (type + BUSINESS_OFFERING_MODULE_OFFSET) as SeoEntityModule;
}

// ---- Key builders: the only place entity type / module are paired --------

export function classifiedAdSeoKey(
  module: SeoEntityModule,
  adId: number,
): SeoEntityKey {
  return { entityType: SeoEntityType.ClassifiedAd, entityModule: module, entityId: adId };
}

export function businessSeoKey(businessId: number): SeoEntityKey {
  return { entityType: SeoEntityType.Business, entityModule: null, entityId: businessId };
}

/** Key of an individual product / service / offering (never the parent business id). */
export function businessOfferingSeoKey(
  module: SeoEntityModule,
  offeringId: number,
): SeoEntityKey {
  return { entityType: SeoEntityType.Business, entityModule: module, entityId: offeringId };
}

export function eventSeoKey(eventId: number): SeoEntityKey {
  return { entityType: SeoEntityType.Event, entityModule: null, entityId: eventId };
}

export function newsSeoKey(articleId: number): SeoEntityKey {
  return { entityType: SeoEntityType.News, entityModule: null, entityId: articleId };
}

export function publicNoticeSeoKey(noticeId: number): SeoEntityKey {
  return { entityType: SeoEntityType.PublicNotice, entityModule: null, entityId: noticeId };
}
