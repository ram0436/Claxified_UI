import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './modules/dashboard/dashboard.component';
import { PostMenuComponent } from './modules/post-menu/post-menu.component';
import { AuthGuard } from './modules/auth/authguard/authguard';
import { VacancyOpeningComponent } from './shared/component/vacancy-opening/vacancy-opening.component';
import { HelpComponent } from './modules/user/component/help/help.component';
import { PageComponent } from './pages/page/page.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { MarketplaceComponent } from './modules/marketplace/marketplace.component';

const routes: Routes = [
  { path: '', component: MarketplaceComponent },
  {
    path: 'business',
    loadChildren: () =>
      import('./modules/business/business.module').then(
        (m) => m.BusinessModule,
      ),
  },
  {
    path: 'classified-ads',
    loadChildren: () =>
      import('./modules/classified-ads/classified-ads.module').then(
        (m) => m.ClassifiedAdsModule,
      ),
  },
  {
    path: 'news',
    loadChildren: () =>
      import('./modules/news/news.module').then((m) => m.NewsModule),
  },
  {
    path: 'user',
    loadChildren: () =>
      import('./modules/user/user.module').then((m) => m.UserModule),
    canActivate: [AuthGuard],
  },
  { path: 'post-menu', component: PostMenuComponent, canActivate: [AuthGuard] },
  {
    path: 'my-claxified',
    loadChildren: () =>
      import('./modules/my-claxified/my-claxified.module').then(
        (m) => m.MyClaxifiedModule,
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'events',
    loadChildren: () =>
      import('./modules/event/event.module').then((m) => m.EventModule),
  },
  {
    path: 'Admin',
    loadChildren: () =>
      import('./modules/admin/admin.module').then((m) => m.AdminModule),
  },
  { path: 'vacancy-opening', component: VacancyOpeningComponent },
  { path: 'help', component: HelpComponent },
  { path: 'page/:slug', component: PageComponent },
  // Keep last: also reached when a lazy module above has no matching child.
  { path: '**', component: NotFoundComponent },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      preloadingStrategy: PreloadAllModules,
      scrollPositionRestoration: 'enabled',
      anchorScrolling: 'enabled',
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
