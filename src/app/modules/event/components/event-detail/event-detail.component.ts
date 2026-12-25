import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { EventService } from '../../service/event.service';
import { SeoService } from 'src/app/shared/service/seo.service';
import { eventSeoKey } from 'src/app/shared/enum/SeoEntity';
import {
  EventCategory,
  EventItem,
  EventOrganizer,
  EventSubCategory,
  EventVenue,
} from '../../model/Event';

@Component({
  selector: 'app-event-detail',
  templateUrl: './event-detail.component.html',
  styleUrls: ['./event-detail.component.css'],
})
export class EventDetailComponent implements OnInit, OnDestroy {
  event?: EventItem;
  category?: EventCategory;
  subCategory?: EventSubCategory;
  venue?: EventVenue;
  organizer?: EventOrganizer;
  similarEvents: EventItem[] = [];

  loading = true;
  error = false;

  activeTab:
    | 'overview'
    | 'details'
    | 'venue'
    | 'organizer'
    | 'faqs'
    | 'reviews' = 'overview';
  location = 'Bengaluru';

  eventHighlights = [
    { icon: 'photo_camera', label: 'Hands-on Learning' },
    { icon: 'groups', label: 'Expert Guidance' },
    { icon: 'image', label: 'Outdoor Photo Walk' },
    { icon: 'settings', label: 'Camera & Mobile Tips' },
    { icon: 'diversity_3', label: 'Meet Fellow Attendees' },
    { icon: 'card_giftcard', label: 'Free Entry' },
  ];

  shareLinks = [
    { icon: 'facebook', link: 'https://facebook.com', className: 'facebook' },
    { icon: 'chat', link: 'https://wa.me/', className: 'whatsapp' },
    { icon: 'close', link: 'https://x.com/intent/tweet', className: 'x' },
    {
      icon: 'work',
      link: 'https://linkedin.com/sharing',
      className: 'linkedin',
    },
  ];

  /** In-flight loads of the current slug; replaced when the slug changes. */
  private loadSub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private seo: SeoService,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug') || '';
      this.loadEvent(slug);
    });
  }

  ngOnDestroy(): void {
    this.loadSub.unsubscribe();
  }

  loadEvent(slug: string): void {
    // Moving to another event (similar events) must not let the previous
    // event's late responses overwrite this one.
    this.loadSub.unsubscribe();
    this.loadSub = new Subscription();
    this.loading = true;
    this.error = false;

    // No single-event-by-slug endpoint exists yet, so resolve from the full list.
    this.loadSub.add(
      this.eventService.getEvents().subscribe({
        next: (allEvents) => {
          const match = allEvents.find((e) => e.slug === slug);
          if (!match) {
            this.loading = false;
            this.error = true;
            this.seo.applyNotFound('Event not found');
            return;
          }
          this.event = match;
          this.applySeo(match);

          this.similarEvents = allEvents
            .filter(
              (e) =>
                e.eventCategoryId === match.eventCategoryId &&
                e.id !== match.id,
            )
            .slice(0, 4);

          this.loadSub.add(
            forkJoin({
              categories: this.eventService.getCategories(),
              subCategories: this.eventService.getSubCategories(),
              venue: this.eventService
                .getVenueById(match.eventVenueId)
                .pipe(catchError(() => of(undefined))),
              organizer: this.eventService
                .getOrganizerById(match.eventOrganizerId)
                .pipe(catchError(() => of(undefined))),
            }).subscribe({
              next: ({ categories, subCategories, venue, organizer }) => {
                this.category = categories.find(
                  (c) => c.id === match.eventCategoryId,
                );
                this.subCategory = subCategories.find(
                  (sc) => sc.id === match.eventSubCategoryId,
                );
                this.venue = venue;
                this.organizer = organizer;
                this.loading = false;
              },
              error: () => {
                this.loading = false;
                this.error = true;
              },
            }),
          );
        },
        error: () => {
          this.loading = false;
          this.error = true;
        },
      }),
    );
  }

  /** Event SEO record (module is always null); legacy eventSEO fields as fallback. */
  private applySeo(event: EventItem): void {
    const legacy = event.eventSEO;
    this.seo.applyEntitySeo(
      eventSeoKey(event.id),
      {
        title: legacy?.metaTitle,
        description: legacy?.metaDescription,
        canonicalUrl: `/events/event/${encodeURIComponent(event.slug)}`,
      },
      this.route,
    );
  }

  setTab(tab: typeof this.activeTab): void {
    this.activeTab = tab;
  }

  formattedDate(dateStr?: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  timeRange(): string {
    if (!this.event) return '';
    const start = new Date(this.event.startDateTime);
    const end = new Date(this.event.endDateTime);
    const fmt = (d: Date) =>
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${fmt(start)} \u2013 ${fmt(end)}`;
  }

  priceLabel(): string {
    if (!this.event) return '';
    return this.event.isFree
      ? 'No ticket required. Just show up and be a part of it!'
      : `\u20B9${this.event.price.toLocaleString('en-IN')} per ticket`;
  }

  dayOf(dateStr?: string): string {
    return dateStr
      ? new Date(dateStr).getDate().toString().padStart(2, '0')
      : '';
  }

  monthOf(dateStr?: string): string {
    return dateStr
      ? new Date(dateStr)
          .toLocaleDateString('en-US', { month: 'short' })
          .toUpperCase()
      : '';
  }

  goToEvent(e: EventItem): void {
    this.router.navigate(['/events/event', e.slug]);
  }
}
