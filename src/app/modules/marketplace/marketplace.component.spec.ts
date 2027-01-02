import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { AdminDashboardService } from '../admin/service/admin-dashboard.service';
import { BusinessLoginComponent } from '../business/components/business-login/business-login.component';
import { BusinessSearchUrlService } from '../business/service/business-search-url.service';
import { BusinessService } from '../business/service/business.service';
import { EventService } from '../event/service/event.service';
import { NewsService } from '../news/service/news.service';
import { UserService } from '../user/service/user.service';
import { CommonService } from '../../shared/service/common.service';
import { MarketplaceComponent } from './marketplace.component';

describe('MarketplaceComponent', () => {
  let component: MarketplaceComponent;
  let fixture: ComponentFixture<MarketplaceComponent>;
  let dialog: jasmine.SpyObj<MatDialog>;
  let common: jasmine.SpyObj<CommonService>;

  const banners = () =>
    fixture.debugElement.queryAll(By.css('app-explore-banner'));

  beforeEach(async () => {
    dialog = jasmine.createSpyObj('MatDialog', ['open']);
    common = jasmine.createSpyObj('CommonService', ['getAllCategory']);
    common.getAllCategory.and.returnValue(
      of([
        { id: 2, categoryName: 'Vehicles' },
        { id: 11, categoryName: 'Commercial Services' },
      ]),
    );
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [MarketplaceComponent],
      providers: [
        { provide: MatDialog, useValue: dialog },
        { provide: CommonService, useValue: common },
        {
          provide: BusinessService,
          useValue: { getBusinessList: () => of({ items: [] }) },
        },
        {
          provide: BusinessSearchUrlService,
          useValue: {
            getCategories: () =>
              of(
                Array.from({ length: 20 }, (_, i) => ({
                  id: i + 1,
                  name: i ? `Category ${i}` : 'Real Estate',
                })),
              ),
          },
        },
        { provide: AdminDashboardService, useValue: { getAllItems: () => of([]) } },
        { provide: UserService, useValue: {} },
        {
          provide: NewsService,
          useValue: { getArticles: () => of([]), getCategories: () => of([]) },
        },
        {
          provide: EventService,
          useValue: { getEvents: () => of([]), getCategories: () => of([]) },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(MarketplaceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('puts each explore banner right below its section', () => {
    const order = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(
        '.section-title, app-explore-banner',
      ),
    ).map((el) => el.getAttribute('heading') || el.textContent?.trim());
    expect(order).toEqual([
      'Featured Classified Ads',
      'Explore Classified Ads by Category',
      'Popular Businesses',
      'Explore Businesses by Category',
      'Business News',
      'Browse Business News',
      'Business Events',
      'Browse Business Events',
    ]);
  });

  it('builds the ad tiles from the categories, with the existing route', () => {
    expect(common.getAllCategory).toHaveBeenCalledTimes(1);
    expect(component.adCategoryItems.map((i) => i.name)).toEqual([
      'Vehicles',
      'Commercial Services',
    ]);
    const go = spyOn(TestBed.inject(Router), 'navigate');
    component.navigateToCategory({ categoryName: 'Vehicles' });
    expect(go).toHaveBeenCalledWith(['classified-ads/Vehicles/view-posts'], {
      queryParams: { type: 'Vehicles' },
    });
    expect(component.adCategoryItems[0]).toEqual({
      name: 'Vehicles',
      icon: 'directions_car',
      link: ['/classified-ads', 'Vehicles', 'view-posts'],
      queryParams: { type: 'Vehicles' },
    });
  });

  it('links business tiles to the filtered business listing', () => {
    expect(component.businessCategoryItems.length).toBe(12);
    expect(component.businessCategoryItems[0]).toEqual({
      name: 'Real Estate',
      icon: 'apartment',
      link: ['/business'],
      queryParams: { category: 'real-estate' },
    });
  });

  it('links the banner buttons to the existing pages', () => {
    const hrefs = banners().map((b) =>
      b.queryAll(By.css('a')).map((a) => a.nativeElement.getAttribute('href')),
    );
    expect(hrefs).toEqual([['/classified-ads'], ['/business'], ['/news'], ['/events']]);
  });

  it('opens the existing registration dialog from List Your Business', () => {
    banners()[1].query(By.css('button')).nativeElement.click();
    expect(dialog.open.calls.mostRecent().args[0]).toBe(
      BusinessLoginComponent as any,
    );
  });

  it('hides the banners while searching', () => {
    component.searchQuery = 'sofa';
    fixture.detectChanges();
    expect(banners().length).toBe(0);
  });
});
