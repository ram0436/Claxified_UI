import { APP_BASE_HREF, Location } from '@angular/common';
import { SpyLocation } from '@angular/common/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RoutesRecognized } from '@angular/router';
import { filter, take } from 'rxjs/operators';
import { AppRoutingModule } from './app-routing.module';

const G = '55dad2ed-efea-475c-a4d8-12c157aa3620';
const BIZ = `/business/bangalore/dreams-realty-${G}`;

/** Real routes, lazy modules included; guards and components do not run. */
describe('Application routes', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppRoutingModule, HttpClientTestingModule],
      providers: [
        { provide: APP_BASE_HREF, useValue: '/' },
        { provide: Location, useClass: SpyLocation },
      ],
    });
    router = TestBed.inject(Router);
  });

  /** Name of the page component the URL is matched to. */
  async function pageFor(url: string): Promise<string> {
    const recognized = new Promise<string>((resolve) =>
      router.events
        .pipe(filter((e): e is RoutesRecognized => e instanceof RoutesRecognized), take(1))
        .subscribe((e) => {
          let route: ActivatedRouteSnapshot = e.state.root;
          while (route.firstChild) route = route.firstChild;
          resolve(((route.component as any)?.name ?? '').replace(/^_/, ''));
        }),
    );
    const navigation = router.navigateByUrl(url).catch(() => 'no match');
    return Promise.race([recognized, navigation.then((r) => `none (${r})`)]);
  }

  it('unknown URLs reach the Not Found page', async () => {
    for (const url of [
      '/no-such-page', '/a/b/c', '/events/no-such-section', '/news/nope/nope', '/classified-ads/no-such-category',
      '/classified-ads/jobs/a/b/c', `${BIZ}/course/x/35`, `${BIZ}/Service/Catering/197`, '/my-claxified/nope',
      '/user/nope', '/jobs/some-job', '/Business', '/page',
    ]) {
      expect(await pageFor(url)).withContext(url).toBe('NotFoundComponent');
    }
  });

  it('sitemap URLs have no page of their own (the web server answers them)', async () => {
    for (const url of ['/sitemap.xml', '/sitemaps/news.xml', '/robots.txt']) {
      expect(await pageFor(url)).withContext(url).toBe('NotFoundComponent');
    }
  });

  const VALID: [string, string][] = [
    ['/', 'MarketplaceComponent'],
    ['/help', 'HelpComponent'],
    ['/vacancy-opening', 'VacancyOpeningComponent'],
    ['/page/terms', 'PageComponent'],
    ['/news', 'NewsHomeComponent'],
    ['/news/headlines', 'AllHeadlinesComponent'],
    ['/news/categories/india', 'NewsCategoryDetailComponent'],
    ['/news/article/x', 'NewsArticleDetailComponent'],
    ['/events', 'EventHomeComponent'],
    ['/events/all?sub=1', 'AllEventsComponent'],
    ['/events/categories/business', 'EventsByCategoryComponent'],
    ['/events/event/x', 'EventDetailComponent'],
    ['/business', 'BusinessHomeComponent'],
    ['/business/bangalore/whitefield/healthcare?q=x', 'BusinessHomeComponent'],
    ['/business/directories', 'BusinessDirectoriesComponent'],
    ['/business/page/about', 'BusinessPageComponent'],
    [BIZ, 'BusinessProfileComponent'],
    [`/business/profile/${G}`, 'BusinessProfileComponent'],
    [`${BIZ}/product/x/1`, 'BusinessProductDetailComponent'],
    [`${BIZ}/service/x/1`, 'BusinessServiceDetailComponent'],
    [`${BIZ}/offering/x/1`, 'BusinessOfferingDetailComponent'],
    ['/business/product/1', 'BusinessProductDetailComponent'],
    ['/business/service/1', 'BusinessServiceDetailComponent'],
    ['/business/offering/1', 'BusinessOfferingDetailComponent'],
    ['/classified-ads', 'ClassifiedAdsHomeComponent'],
    ['/my-claxified/dashboard', 'OverviewComponent'],
    ['/user/account', 'AccountComponent'],
    ['/post-menu', 'PostMenuComponent'],
    ['/Admin/admin-dashboard', 'AdminDashboardComponent'],
  ];
  it('existing URLs still reach their pages', async () => {
    for (const [url, component] of VALID) {
      expect(await pageFor(url)).withContext(url).toBe(component);
    }
  });

  it('all 11 ad categories still reach listing, detail and add-post', async () => {
    const categories = [
      'electronics', 'furniture', 'sports', 'pets', 'fashion', 'books', 'properties', 'jobs',
      'commercial-services', 'gadgets', 'vehicles', 'Electronics%20&%20Appliances', 'Jobs',
    ];
    for (const c of categories) {
      expect(await pageFor(`/classified-ads/${c}/view-posts`)).withContext(c).toMatch(/PostsComponent$/);
      expect(await pageFor(`/classified-ads/${c}/bangalore/some-title-${G}`)).withContext(c).toMatch(/^PostDetails?Component$/);
      expect(await pageFor(`/classified-ads/${c}/post-details/${G}`)).withContext(c).toMatch(/^PostDetails?Component$/);
      expect(await pageFor(`/classified-ads/${c}/add-post`)).withContext(c).toBe('AddPostComponent');
    }
  });
});
