import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, of } from 'rxjs';
import { LoginComponent } from 'src/app/modules/user/component/login/login.component';
import { SeoService } from 'src/app/shared/service/seo.service';
import { BUSINESS_PAGE_DATA } from '../../model/business-page-data';
import { BUSINESS_FOOTER_SECTIONS } from '../business-footer/business-footer.component';
import { BusinessLoginComponent } from '../business-login/business-login.component';
import { BusinessPageComponent } from './business-page.component';

const SLUGS = BUSINESS_FOOTER_SECTIONS.flatMap((s) => s.links.map((l) => l.slug));

describe('BUSINESS_PAGE_DATA', () => {
  it('has exactly one page for every footer link', () => {
    expect(Object.keys(BUSINESS_PAGE_DATA).sort()).toEqual([...SLUGS].sort());
  });

  it('gives every page its own heading and summary', () => {
    const pages = Object.values(BUSINESS_PAGE_DATA);
    expect(new Set(pages.map((p) => p.heading)).size).toBe(pages.length);
    expect(new Set(pages.map((p) => p.summary)).size).toBe(pages.length);
  });

  it('explains what to do instead on every coming-soon page', () => {
    for (const [slug, p] of Object.entries(BUSINESS_PAGE_DATA)) {
      if (p.comingSoon) expect(p.notice).withContext(slug).toBeTruthy();
      else expect(p.intro).withContext(slug).toBeTruthy();
      expect(p.faqs.length).withContext(slug).toBeGreaterThan(0);
    }
  });

  it('links only to footer pages that exist', () => {
    for (const [slug, p] of Object.entries(BUSINESS_PAGE_DATA)) {
      const target = 'link' in p.cta ? p.cta.link : '';
      if (!target.startsWith('/business/page/')) continue;
      expect(SLUGS).withContext(slug).toContain(target.split('/')[3]);
      expect(target.split('/')[3]).not.toBe(slug);
    }
  });

  it('shows the limits and prices of the real plans', () => {
    const [free, growth] = BUSINESS_PAGE_DATA['pricing-plans'].features;
    expect(free).toContain('Free Plan: ₹0 forever, up to 6 offerings');
    expect(growth).toContain('Growth Plan: ₹499 / month, up to 18 offerings');
  });
});

describe('BusinessPageComponent', () => {
  let component: BusinessPageComponent;
  let fixture: ComponentFixture<BusinessPageComponent>;
  let params: BehaviorSubject<{ slug: string }>;
  let dialog: jasmine.SpyObj<MatDialog>;
  let seo: jasmine.SpyObj<SeoService>;
  let userId: string | null;

  const open = async (slug: string) => {
    await component.load(slug);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    userId = null;
    spyOn(localStorage, 'getItem').and.callFake((key) =>
      key === 'id' ? userId : null,
    );
    params = new BehaviorSubject({ slug: 'about' });
    dialog = jasmine.createSpyObj('MatDialog', ['open']);
    seo = jasmine.createSpyObj('SeoService', ['applyEntitySeo', 'siteUrl']);
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [BusinessPageComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { params } },
        { provide: MatDialog, useValue: dialog },
        { provide: SeoService, useValue: seo },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(BusinessPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the page, its title and the other pages of its section', async () => {
    const el = await open('safety-tips');
    expect(el.querySelector('h1')?.textContent).toContain('Claxified Safety Tips');
    expect(el.querySelector('.soon')).toBeNull();
    expect(el.querySelectorAll('.related a').length).toBe(5);
    expect(seo.applyEntitySeo.calls.mostRecent().args[1]?.title).toBe(
      'Safety Tips | Claxified Business',
    );
  });

  it('marks features that are not available yet', async () => {
    const el = await open('bulk-upload');
    expect(el.querySelector('.soon')?.textContent).toContain('Coming soon');
    expect(el.querySelector('.notice')?.textContent).toContain('not available yet');
  });

  it('shows the not-found page for unknown slugs', async () => {
    for (const slug of ['nope', 'constructor']) {
      const el = await open(slug);
      expect(el.querySelector('app-not-found')).withContext(slug).not.toBeNull();
      expect(el.querySelector('h1')).toBeNull();
    }
  });

  it('keeps the latest page when two are opened quickly', async () => {
    await Promise.all([component.load('press'), component.load('careers')]);
    expect(component.page?.name).toBe('Careers');
  });

  it('opens account pages directly for a logged-in user', async () => {
    const go = spyOn(TestBed.inject(Router), 'navigateByUrl');
    userId = '7';
    await open('business-leads');
    component.runCta();
    expect(dialog.open).not.toHaveBeenCalled();
    expect(go).toHaveBeenCalledWith('/my-claxified/enquiries');
  });

  it('asks for login first, and stays on the page when it is cancelled', async () => {
    const go = spyOn(TestBed.inject(Router), 'navigateByUrl');
    await open('business-leads');
    dialog.open.and.returnValue({ afterClosed: () => of(undefined) } as any);
    component.runCta();
    expect(dialog.open.calls.mostRecent().args[0]).toBe(LoginComponent as any);
    expect(go).not.toHaveBeenCalled();
    dialog.open.and.returnValue({ afterClosed: () => of({ loggedIn: true }) } as any);
    component.runCta();
    expect(go).toHaveBeenCalledWith('/my-claxified/enquiries');
  });

  it('opens the registration form', async () => {
    await open('register-business');
    component.runCta();
    expect(dialog.open.calls.mostRecent().args[0]).toBe(BusinessLoginComponent as any);
  });

  it('builds an email link with the subject', async () => {
    const el = await open('report-fraud');
    expect(el.querySelector('a.cta')?.getAttribute('href')).toBe(
      'mailto:hello@claxified.com?subject=Fraud%20report',
    );
  });
});
