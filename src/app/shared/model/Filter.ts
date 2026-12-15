export class Filter {
  price: number[] | null = null;
  state: string | null = null;
  city: string | null = null;
  nearBy: string | null = null;
  // Prepared for ID-based search. Listing filters still match on the
  // strings above; no list/search endpoint accepts these IDs yet.
  cityId: number | null = null;
  nearById: number | null = null;
  subCategoryId: number | null = null;

  mobileBrandId: number[] | null = null;
  vehicelBrandId: number[] | null = null;
  modelId: number[] | null = null;
  noOfOwner: number[] | null = null;
  kmDriven: number[] | null = null;
  fuelType: number[] | null = null;
  transmissionType: number[] | null = null;
  year: number[] | null = null;

  bedrooms: number | null = null;
  bathrooms: number | null = null;
  furnishingStatus: number[] | null = null;
  listedBy: number[] | null = null;
  houseType: number[] | null = null;
  serviceType: number[] | null = null;
  pgType: number[] | null = null;
  constructionStatus: number[] | null = null;
  superBuildUpArea: number[] | null = null;
  plotArea: number[] | null = null;
  bachelorAllowed: boolean | null = null;

  salaryPeriodType: number[] | null = null;
  positionType: number[] | null = null;
}
