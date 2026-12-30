import { TestBed } from '@angular/core/testing';
import { GoogleRatingComponent } from './google-rating.component';

describe('GoogleRatingComponent', () => {
  function render(place: any): HTMLElement {
    const fixture = TestBed.createComponent(GoogleRatingComponent);
    fixture.componentInstance.place = place;
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('shows the icon, rating, proportional stars and count', () => {
    const el = render({ businessId: 210, rating: 4.2, userRatingCount: 55338 });
    expect(el.querySelector('img')!.getAttribute('src')).toContain('google-g.svg');
    expect(el.querySelector('strong')!.textContent).toBe('4.2');
    expect(el.querySelector('.count')!.textContent).toBe('(55,338)');
    expect(parseFloat(el.querySelector<HTMLElement>('.fill')!.style.width)).toBeCloseTo(84, 3);
  });

  it('shows nothing without a real rating', () => {
    for (const place of [null, undefined, { businessId: 1, rating: null, userRatingCount: null }]) {
      expect(render(place).textContent!.trim()).toBe('');
    }
  });
});
