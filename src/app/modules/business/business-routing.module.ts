import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BusinessLayoutComponent } from './components/business-layout/business-layout.component';
import { BusinessLandingComponent } from './components/business-landing/business-landing.component';
import { BusinessRegisterComponent } from './components/business-register/business-register.component';
import { BusinessDashboardComponent } from './components/business-dashboard/business-dashboard.component';
import { BusinessEditProfileComponent } from './components/business-edit-profile/business-edit-profile.component';
import { BusinessPublicProfileComponent } from './components/business-public-profile/business-public-profile.component';
import { BusinessProfileComponent } from './components/business-profile/business-profile.component';
import { BusinessDirectoriesComponent } from './components/business-directories/business-directories.component';
import { BusinessPageComponent } from './components/business-page/business-page.component';
import { BusinessProductDetailComponent } from './components/business-product-detail/business-product-detail.component';
import { BusinessServiceDetailComponent } from './components/business-service-detail/business-service-detail.component';
import { BusinessAttributeMappingComponent } from './components/business-attribute-mapping/business-attribute-mapping.component';
import { AuthGuard } from '../auth/authguard/authguard';
import { BusinessHomeComponent } from './components/business-home/business-home.component';
import { BusinessOfferingDetailComponent } from './components/business-offering-detail/business-offering-detail.component';
import {
  businessProfileMatcher,
  businessSearchMatcher,
} from './utils/business-search-url.util';

const routes: Routes = [
  {
    path: '',
    component: BusinessLayoutComponent,
    children: [
      // Business Search now uses businessSearchMatcher (last route below),
      // which matches /business and /business/{city}/{nearby}/{category}/...
      // { path: '', component: BusinessHomeComponent },
      { path: 'directories', component: BusinessDirectoriesComponent },
      { path: 'profile', component: BusinessProfileComponent },
      { path: 'profile/edit', component: BusinessEditProfileComponent },
      { path: 'profile/:tabRefGuid', component: BusinessProfileComponent },
      {
        path: 'product/:productId',
        component: BusinessProductDetailComponent,
      },
      {
        path: 'service/:serviceId',
        component: BusinessServiceDetailComponent,
      },
      { path: 'offering/:id', component: BusinessOfferingDetailComponent },
      { path: 'page/:slug', component: BusinessPageComponent },
      // SEO offering URLs:
      // /business/{city}/{business-name}-{area}-{tabRefGUID}/{type}/{offering-name}/{id}
      // The legacy product/:productId, service/:serviceId and offering/:id
      // routes above stay registered; those pages rewrite the address bar to
      // the SEO URL once the business is resolved (see OfferingPageService).
      {
        path: ':city/:businessSlug/product/:offeringSlug/:productId',
        component: BusinessProductDetailComponent,
      },
      {
        path: ':city/:businessSlug/service/:offeringSlug/:serviceId',
        component: BusinessServiceDetailComponent,
      },
      {
        path: ':city/:businessSlug/offering/:offeringSlug/:id',
        component: BusinessOfferingDetailComponent,
      },
      // {
      //   path: "admin/attribute-mapping",
      //   component: BusinessAttributeMappingComponent,
      //   canActivate: [AuthGuard],
      // },
      // {
      //   path: ':city/:businessSlug',
      //   component: BusinessProfileComponent,
      // },
      // Business profile: /business/{city}/{business-name}-{area}-{tabRefGUID}.
      // Matches only when the second segment ends in the business id, so
      // two-segment search URLs (/business/bangalore/whitefield) are not
      // taken for profiles. Same `city` / `businessSlug` params as before.
      {
        matcher: businessProfileMatcher,
        component: BusinessProfileComponent,
      },
      // Business Search with SEO-friendly URLs (keep last):
      //   /business
      //   /business/{city}[/{nearby}][/{category}][/{subcategory}]
      // Search text stays in ?q=. One route for all forms, so the search page
      // is reused (not recreated) when only the filters change.
      {
        matcher: businessSearchMatcher,
        component: BusinessHomeComponent,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BusinessRoutingModule {}
