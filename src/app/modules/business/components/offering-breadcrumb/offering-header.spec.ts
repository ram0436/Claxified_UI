import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { BusinessService } from '../../service/business.service';
import { OfferingGoogleRatingComponent } from '../offering-google-rating/offering-google-rating.component';
import { OfferingBreadcrumbComponent } from './offering-breadcrumb.component';

/** The two parts shared by the product, service and offering detail pages. */
describe('Offering detail page header', () => {
  const business: any = {
    id: 215,
    tabRefGUID: '0da993b9-1838-4c5c-a7e1-2b98f84ca0c5',
    businessName: 'Chattels Design',
    businessAddressDto: { city: 'Bangalore', area: 'Whitefield' },
  };
  let getStoredGoogleRating: jasmine.Spy;

  beforeEach(() => {
    getStoredGoogleRating = jasmine
      .createSpy()
      .and.returnValue(of({ rating: 4.5, ratingCount: 725 }));
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [{ provide: BusinessService, useValue: { getStoredGoogleRating } }],
    });
  });

  function render<T extends object>(type: Type<T>, inputs: Partial<T>): HTMLElement {
    const fixture = TestBed.createComponent(type);
    Object.assign(fixture.componentInstance, inputs);
    fixture.detectChanges();
    return fixture.nativeElement;
  }
  const text = (el: Element | null) => (el?.textContent || '').replace(/\s+/g, ' ').trim();

  it('links the business to its SEO profile URL and ends with the offering', () => {
    const el = render(OfferingBreadcrumbComponent, { business, offeringName: '3BHK Interior Design' });
    const link = el.querySelector('a')!;
    expect(text(link)).toBe('Chattels Design');
    expect(link.getAttribute('href')).toBe(
      '/business/bangalore/chattels-design-whitefield-0da993b9-1838-4c5c-a7e1-2b98f84ca0c5',
    );
    const last = el.querySelector('li:last-child')!;
    expect(text(last)).toBe('3BHK Interior Design');
    expect(last.getAttribute('aria-current')).toBe('page');
  });

  it('shows no breadcrumb and requests no rating without a business', () => {
    expect(text(render(OfferingBreadcrumbComponent, { business: null, offeringName: 'x' }))).toBe('');
    expect(text(render(OfferingGoogleRatingComponent, { business: null }))).toBe('');
    expect(getStoredGoogleRating).not.toHaveBeenCalled();
  });

  it("shows the parent business's stored Google rating", () => {
    const el = render(OfferingGoogleRatingComponent, { business });
    expect(getStoredGoogleRating).toHaveBeenCalledOnceWith(215);
    expect(el.querySelector('img')!.getAttribute('src')).toContain('google-g.svg');
    expect(text(el.querySelector('strong'))).toBe('4.5');
    expect(text(el.querySelector('.count'))).toBe('(725 ratings)');
    expect(parseFloat(el.querySelector<HTMLElement>('.fill')!.style.width)).toBeCloseTo(90, 3);
  });

  it('shows nothing when there is no rating or it cannot be read', () => {
    spyOn(console, 'error');
    for (const answer of [of(null), throwError(() => ({ status: 500 }))]) {
      getStoredGoogleRating.and.returnValue(answer);
      expect(text(render(OfferingGoogleRatingComponent, { business }))).toBe('');
    }
  });
});
