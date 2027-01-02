import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { UserService } from 'src/app/modules/user/service/user.service';
import { CommonService } from 'src/app/shared/service/common.service';
import { ClassifiedAdsHomeComponent } from './classified-ads-home.component';

describe('ClassifiedAdsHomeComponent', () => {
  let component: ClassifiedAdsHomeComponent;
  let fixture: ComponentFixture<ClassifiedAdsHomeComponent>;
  let categories: { id: number; categoryName: string }[];
  let el: HTMLElement;

  const cards = () =>
    Array.from(el.querySelectorAll<HTMLAnchorElement>('.spotlight-card'));

  const create = () => {
    fixture = TestBed.createComponent(ClassifiedAdsHomeComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    categories = [
      { id: 4, categoryName: 'Jobs' },
      { id: 7, categoryName: 'Books' },
      { id: 3, categoryName: 'Properties' },
      { id: 2, categoryName: 'Vehicles' },
    ];
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [ClassifiedAdsHomeComponent],
      providers: [
        { provide: MatDialog, useValue: {} },
        { provide: UserService, useValue: {} },
        {
          provide: CommonService,
          useValue: {
            getAllCategory: () => of(categories),
            getAllItems: () =>
              of([
                { id: 1, tableRefGuid: 'g1', categoryId: 2, title: 'Car', isActive: true },
              ]),
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  it('shows Vehicles, Properties and Jobs above the ads', () => {
    create();
    expect(el.querySelector('#ads-section .section-title')?.textContent).toContain(
      'All Claxified Ads',
    );
    expect(cards().map((c) => c.querySelector('strong')?.textContent)).toEqual([
      'Vehicles',
      'Properties',
      'Jobs',
    ]);
    expect(
      cards()[2].compareDocumentPosition(el.querySelector('.ads-grid')!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('links the cards to the existing category listing', () => {
    create();
    expect(cards().map((c) => c.getAttribute('href'))).toEqual([
      '/classified-ads/Vehicles/view-posts?type=Vehicles',
      '/classified-ads/Properties/view-posts?type=Properties',
      '/classified-ads/Jobs/view-posts?type=Jobs',
    ]);
  });

  it('leaves out a card whose category does not exist', () => {
    categories = categories.filter((c) => c.id !== 3);
    create();
    expect(cards().length).toBe(2);
  });

  it('shows only results while searching', () => {
    create();
    component.searchQuery = 'car';
    fixture.detectChanges();
    expect(cards().length).toBe(0);
    expect(el.querySelectorAll('.ad-card').length).toBe(1);
  });
});
