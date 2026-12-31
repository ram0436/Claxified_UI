import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { PackagesBillingComponent } from './packages-billing.component';

describe('PackagesBillingComponent', () => {
  let fixture: ComponentFixture<PackagesBillingComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [PackagesBillingComponent],
      imports: [RouterTestingModule],
    });
    fixture = TestBed.createComponent(PackagesBillingComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  const text = (node: Element | null) => (node?.textContent || '').replace(/\s+/g, ' ').trim();
  const click = (selector: string, index = 0) => {
    el.querySelectorAll<HTMLElement>(selector)[index].click();
    fixture.detectChanges();
  };

  it('compares the three plans, with the Google Rating row highlighted', () => {
    const heads = Array.from(el.querySelectorAll('thead th')).map(text);
    expect(heads).toEqual(['Feature', 'Free Plan', 'Growth Plan ₹499 / month', 'Premium Plan ₹999 / month']);
    const cells = Array.from(el.querySelectorAll('tr.highlight > *')).map(text);
    expect(cells[0]).toBe('Google Rating');
    expect(cells[1]).toContain('Free for 1 Month');
    expect(cells[2]).toContain('Included');
    expect(cells[3]).toContain('Included');
  });

  it('collapses and expands the comparison', () => {
    const table = el.querySelector<HTMLElement>('#plan-comparison')!;
    expect(table.hidden).toBeFalse();
    click('.compare-toggle');
    expect(table.hidden).toBeTrue();
    expect(el.querySelector('.compare-toggle')!.getAttribute('aria-expanded')).toBe('false');
    click('.compare-toggle');
    expect(table.hidden).toBeFalse();
  });

  it('marks the free plan as current and says an upgrade was not charged', () => {
    const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('.plan-btn'));
    expect(buttons.map(text)).toEqual(['Current Plan', 'Upgrade to Growth', 'Upgrade to Premium']);
    expect(buttons[0].disabled).toBeTrue();
    expect(el.querySelector('.upgrade-note')).toBeNull();
    click('.plan-btn', 2);
    expect(text(el.querySelector('.upgrade-note'))).toContain('upgrade to the Premium Plan');
  });

  it('switches tabs without showing invented payments or invoices', () => {
    click('.btab', 1);
    expect(text(el.querySelector('h2'))).toBe('Billing & Payments');
    expect(text(el.querySelector('.plan-summary'))).toContain('Free Plan');
    click('.btab', 2);
    expect(text(el.querySelector('h2'))).toBe('Invoices');
    expect(text(el.querySelector('.panel'))).toContain("Invoices aren't available yet");
    expect(el.querySelector('table')).toBeNull();
  });
});
