import { of } from 'rxjs';
import { BusinessHomeComponent } from './business/components/business-home/business-home.component';
import { EventsByCategoryComponent } from './event/components/events-by-category/events-by-category.component';
import { NewsCategoryDetailComponent } from './news/components/news-category-detail/news-category-detail.component';

/** Pages whose canonical is only known after the API resolved the category / location. */
describe('Category and search page canonicals', () => {
  let seo: jasmine.SpyObj<any>;
  const route = {} as any;
  beforeEach(() => (seo = jasmine.createSpyObj('SeoService', ['setPageCanonical'])));

  const canonical = () => seo.setPageCanonical.calls.mostRecent().args;

  it('news category: the category on screen, or none without categories', () => {
    const load = (slug: string, categories: any[]) =>
      new NewsCategoryDetailComponent(route, {} as any, {
        getCategories: () => of(categories), getSubCategories: () => of([]), getArticles: () => of([]),
      } as any, seo).loadCategory(slug);
    const categories = [{ id: 1, slug: 'india', displayOrder: 1 }, { id: 2, slug: 'sports', displayOrder: 2 }];
    load('sports', categories);
    expect(canonical()).toEqual(['/news/categories/sports', route]);
    load('unknown', categories);
    expect(canonical()).toEqual(['/news/categories/india', route]);
    load('sports', []);
    expect(canonical()).toEqual([null, route]);
  });

  it('event category', () => {
    new EventsByCategoryComponent(route, {} as any, {
      getCategories: () => of([{ id: 1, slug: 'business' }]), getSubCategories: () => of([]), getEvents: () => of([]),
    } as any, seo).loadCategory('business');
    expect(canonical()).toEqual(['/events/categories/business', route]);
  });

  it('business search: resolved path only; none when a part is unknown', () => {
    const set = (over: object) =>
      (BusinessHomeComponent.prototype as any).setCanonical.call(
        { seo, route },
        { query: 'dentist', location: null, category: null, subCategory: null, unresolved: [], ...over },
      );
    const location = { kind: 'nearby', cityName: 'Bangalore', nearbyName: 'Whitefield' };
    set({});
    expect(canonical()).toEqual(['/business', route]);
    set({ location, category: { id: 3, name: 'Healthcare' } });
    expect(canonical()).toEqual(['/business/bangalore/whitefield/healthcare', route]);
    set({ location, unresolved: ['hospitals'] });
    expect(canonical()).toEqual([null, route]);
  });
});
