import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import {
  SearchableSelectComponent,
  filterOptionsByLabel,
} from './searchable-select.component';

@Component({
  template: `
    <form (ngSubmit)="submitted = submitted + 1">
      <app-searchable-select
        name="category"
        [(ngModel)]="value"
        [options]="options"
        [multiple]="multiple"
        [loading]="loading"
        [error]="error"
        (selectionChange)="changes.push($event)"
        (retry)="retries = retries + 1"
      ></app-searchable-select>
    </form>
    <div id="outside" style="height: 40px">outside</div>
  `,
})
class HostComponent {
  value: any = null;
  multiple = false;
  loading = false;
  error = '';
  options = [
    { id: 1, name: 'Hospitals' },
    { id: 2, name: 'Hotels & Restaurants' },
    { id: 3, name: 'Beauty Salon' },
  ];
  changes: any[] = [];
  submitted = 0;
  retries = 0;
}

describe('SearchableSelectComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const trigger = () =>
    fixture.nativeElement.querySelector('.ss-trigger') as HTMLButtonElement;
  const panel = () => document.querySelector('.ss-panel') as HTMLElement | null;
  const search = () => document.querySelector('.ss-search input') as HTMLInputElement;
  const options = () =>
    Array.from(document.querySelectorAll('.ss-option')) as HTMLElement[];

  function setup(over: Partial<HostComponent> = {}) {
    TestBed.configureTestingModule({
      imports: [FormsModule, NoopAnimationsModule, SearchableSelectComponent],
      declarations: [HostComponent],
    });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    Object.assign(host, over);
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }

  function openPanel() {
    trigger().click();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }

  /** A real outside click: CDK listens for pointerdown + click on the body. */
  function clickOutside() {
    const outside = fixture.nativeElement.querySelector('#outside') as HTMLElement;
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }

  function pressOnBody(key: string) {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }

  function type(text: string) {
    search().value = text;
    search().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('filters labels by every typed word, ignoring case and accents', () => {
    const opts = [{ n: 'Café Bakery' }, { n: 'Hotels & Restaurants' }];
    expect(filterOptionsByLabel(opts, 'cafe', (o) => o.n).length).toBe(1);
    expect(filterOptionsByLabel(opts, 'restaurants hotels', (o) => o.n)[0].n).toBe(
      'Hotels & Restaurants',
    );
    expect(filterOptionsByLabel(opts, '  ', (o) => o.n).length).toBe(2);
  });

  it('toggles open and closed when the field is clicked', fakeAsync(() => {
    setup();
    openPanel();
    expect(panel()).not.toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    openPanel(); // second click on the field
    expect(panel()).toBeNull();
    expect(host.changes).toEqual([]);
    flush();
  }));

  it('closes on an outside click without selecting or clearing anything', fakeAsync(() => {
    setup({ value: 2 });
    openPanel();
    clickOutside();
    expect(panel()).toBeNull();
    expect(host.value).toBe(2);
    expect(host.changes).toEqual([]);
    expect(host.submitted).toBe(0);
    flush();
  }));

  it('closes on Escape', fakeAsync(() => {
    setup();
    openPanel();
    pressOnBody('Escape');
    expect(panel()).toBeNull();
    expect(host.value).toBeNull();
    flush();
  }));

  it('stays open while clicking and typing in the search box, and filters', fakeAsync(() => {
    setup();
    openPanel();
    search().dispatchEvent(new Event('pointerdown', { bubbles: true }));
    search().click();
    fixture.detectChanges();
    tick();
    expect(panel()).not.toBeNull();

    type('hot');
    expect(options().map((o) => o.textContent!.trim())).toEqual(['Hotels & Restaurants']);

    type('zzz');
    expect(options().length).toBe(0);
    expect(panel()!.textContent).toContain('No matches for "zzz"');
    expect(panel()).not.toBeNull();
    flush();
  }));

  it('selects an option and closes (single)', fakeAsync(() => {
    setup();
    openPanel();
    options()[2].click();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    expect(host.value).toBe(3);
    expect(host.changes).toEqual([3]);
    expect(panel()).toBeNull();
    expect(trigger().textContent).toContain('Beauty Salon');
    flush();
  }));

  it('does not emit a change when the selected option is picked again', fakeAsync(() => {
    setup({ value: 1 });
    openPanel();
    options()[0].click();
    fixture.detectChanges();
    tick();
    expect(host.changes).toEqual([]);
    flush();
  }));

  it('picks with the keyboard; Enter never submits the form', fakeAsync(() => {
    setup();
    openPanel();
    type('salon');
    search().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    expect(host.value).toBe(3);
    expect(host.submitted).toBe(0);
    flush();
  }));

  it('toggles options and stays open in multiple mode until Done', fakeAsync(() => {
    setup({ multiple: true, value: [] });
    openPanel();
    options()[0].click();
    fixture.detectChanges();
    options()[1].click();
    fixture.detectChanges();
    tick();
    expect(host.value).toEqual([1, 2]);
    expect(panel()).not.toBeNull();
    options()[0].click(); // unselect
    fixture.detectChanges();
    tick();
    expect(host.value).toEqual([2]);
    (document.querySelector('.ss-done') as HTMLButtonElement).click();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(host.value).toEqual([2]);
    flush();
  }));

  it('shows loading and error states with a retry', fakeAsync(() => {
    setup({ error: "Couldn't load categories." });
    openPanel();
    expect(panel()!.textContent).toContain("Couldn't load categories.");
    (document.querySelector('.ss-status-error .ss-link') as HTMLButtonElement).click();
    expect(host.retries).toBe(1);
    flush();
  }));
});
