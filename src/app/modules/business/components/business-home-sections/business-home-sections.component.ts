import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { BusinessService } from '../../service/business.service';
import { toSearchSlug } from '../../utils/business-search-url.util';

interface InfoCard {
  icon: string;
  title: string;
  text: string;
  color: string;
}

interface CityCard {
  name: string;
  count: number;
  link: string[];
  image: string | null;
}

const ASSETS = 'assets/business-home';

/** City photos by a word of the city name ("North West Delhi" -> delhi). */
const CITY_IMAGES: Record<string, string> = {
  bangalore: 'bangalore',
  bengaluru: 'bangalore',
  varanasi: 'varanasi',
  delhi: 'delhi',
  mumbai: 'mumbai',
  hyderabad: 'hyderabad',
  kolkata: 'kolkata',
  jaipur: 'jaipur',
};

/**
 * Informational sections of the Business homepage, below the featured
 * businesses. Hidden while the full listing or search results are shown.
 */
@Component({
  selector: 'app-business-home-sections',
  templateUrl: './business-home-sections.component.html',
  styleUrls: ['./business-home-sections.component.css'],
})
export class BusinessHomeSectionsComponent implements AfterViewInit, OnDestroy {
  @Output() listBusiness = new EventEmitter<void>();
  @Output() viewPlans = new EventEmitter<void>();

  @ViewChild('citySection') citySection!: ElementRef<HTMLElement>;

  cities: CityCard[] = [];
  citiesState: 'loading' | 'ready' | 'failed' = 'loading';
  showAllCities = false;
  readonly cityLimit = 6;

  private observer?: IntersectionObserver;
  private citiesSub?: Subscription;

  readonly listingBenefits: InfoCard[] = [
    {
      icon: 'rocket_launch',
      title: 'Increase Visibility',
      text: 'Get discovered by local customers',
      color: 'pink',
    },
    {
      icon: 'groups',
      title: 'Get More Enquiries',
      text: 'Receive calls, WhatsApp messages and enquiries',
      color: 'purple',
    },
    {
      icon: 'verified_user',
      title: 'Build Trust',
      text: 'Show your ratings and customer reviews',
      color: 'green',
    },
    {
      icon: 'layers',
      title: 'Showcase Offerings',
      text: 'Add your products, services and more',
      color: 'orange',
    },
  ];

  readonly businessTypes: (InfoCard & { image: string })[] = [
    {
      icon: 'factory',
      title: 'Manufacturers',
      text: 'Present what you make to buyers looking for a source.',
      color: 'purple',
      image: `${ASSETS}/manufacturers.webp`,
    },
    {
      icon: 'inventory_2',
      title: 'Suppliers',
      text: 'Reach businesses that need materials and stock.',
      color: 'blue',
      image: `${ASSETS}/suppliers.webp`,
    },
    {
      icon: 'warehouse',
      title: 'Wholesalers',
      text: 'Show your range to retailers and bulk buyers.',
      color: 'orange',
      image: `${ASSETS}/wholesalers.webp`,
    },
    {
      icon: 'local_shipping',
      title: 'Distributors',
      text: 'Let customers see the products and areas you cover.',
      color: 'green',
      image: `${ASSETS}/distributors.webp`,
    },
  ];

  readonly userSteps: InfoCard[] = [
    {
      icon: 'search',
      title: 'Find Businesses',
      text: 'Discover local businesses by need and location',
      color: 'pink',
    },
    {
      icon: 'checklist',
      title: 'Compare',
      text: 'Explore businesses, ratings and reviews',
      color: 'purple',
    },
    {
      icon: 'forum',
      title: 'Connect',
      text: 'Contact them directly by call or WhatsApp',
      color: 'green',
    },
  ];

  readonly reasons: InfoCard[] = [
    {
      icon: 'verified_user',
      title: 'Verified & Trusted',
      text: 'Businesses that have been verified carry a badge, so you can recognise them.',
      color: 'purple',
    },
    {
      icon: 'google',
      title: 'Google Ratings',
      text: 'See the Google rating of businesses linked to their Google listing.',
      color: 'plain',
    },
    {
      icon: 'grid_view',
      title: 'Products & Services',
      text: 'Browse what a business offers on its own profile page.',
      color: 'orange',
    },
    {
      icon: 'chat',
      title: 'Direct & Quick Contact',
      text: 'Call or WhatsApp a business straight from its card.',
      color: 'green',
    },
  ];

  /** Kept in line with registration, offerings and subscription-plans.ts. */
  readonly faqs: { question: string; answer: string; plans?: boolean }[] = [
    {
      question: 'How can I list my business on Claxified?',
      answer:
        'Select “List Your Business”, enter your business details and confirm your mobile number with the OTP we send you. You can then complete your profile with photos, working hours, products and services.',
    },
    {
      question: 'Can manufacturers and distributors showcase their products?',
      answer:
        'Yes. Choose your business type, such as Manufacturer, Wholesaler, Distributor or Supplier, and add your products and services to your business profile. The number you can add depends on your plan.',
    },
    {
      question: 'How do Google Ratings work?',
      answer:
        'When you register, you can pick your business from the Google suggestions to link it. Its Google rating and number of ratings can then appear on your Claxified listing. They come from Google and are separate from reviews written on Claxified.',
    },
    {
      question: 'Is there a cost to create a business profile?',
      answer:
        'No, creating a business profile is free. The Free Plan covers the basics, with the business mini website and Google Rating free for 1 month. Paid plans add higher limits and more features.',
      plans: true,
    },
  ];

  constructor(private businessService: BusinessService) {}

  ngAfterViewInit(): void {
    // Counting cities reads the whole directory: only when they are needed.
    if (typeof IntersectionObserver === 'undefined') {
      this.loadCities();
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        this.observer?.disconnect();
        this.loadCities();
      },
      { rootMargin: '400px' },
    );
    this.observer.observe(this.citySection.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.citiesSub?.unsubscribe();
  }

  loadCities(): void {
    this.citiesState = 'loading';
    this.citiesSub = this.businessService.getBusinessCityCounts().subscribe({
      next: (rows) => {
        this.cities = rows
          .filter((r) => !!toSearchSlug(r.city))
          .map((r) => ({
            name: r.city,
            count: r.count,
            // Same URL the location search produces for the city.
            link: ['/business', toSearchSlug(r.city)],
            image: this.cityImage(r.city),
          }));
        this.citiesState = 'ready';
      },
      error: () => (this.citiesState = 'failed'),
    });
  }

  get visibleCities(): CityCard[] {
    return this.showAllCities
      ? this.cities
      : this.cities.slice(0, this.cityLimit);
  }

  private cityImage(city: string): string | null {
    const word = city
      .toLowerCase()
      .split(/[^a-z]+/)
      .find((w) => CITY_IMAGES[w]);
    return word ? `${ASSETS}/cities/${CITY_IMAGES[word]}.webp` : null;
  }
}
