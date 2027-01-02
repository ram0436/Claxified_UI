import { NotFoundComponent } from 'src/app/pages/not-found/not-found.component';
import { RecordUnavailableComponent } from 'src/app/shared/component/record-unavailable/record-unavailable.component';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IstDatePipe } from 'src/app/shared/pipes/ist-date.pipe';
import { RelativeTimePipe } from 'src/app/shared/pipes/relative-time.pipe';

import { BusinessRoutingModule } from './business-routing.module';
import { BusinessLayoutComponent } from './components/business-layout/business-layout.component';
import { BusinessHeaderComponent } from './components/business-header/business-header.component';
import { BusinessLandingComponent } from './components/business-landing/business-landing.component';
import { BusinessRegisterComponent } from './components/business-register/business-register.component';
import { BusinessDashboardComponent } from './components/business-dashboard/business-dashboard.component';
import { BusinessEditProfileComponent } from './components/business-edit-profile/business-edit-profile.component';
import { BusinessPublicProfileComponent } from './components/business-public-profile/business-public-profile.component';
import { BusinessLoginComponent } from './components/business-login/business-login.component';
import { BusinessClaimComponent } from './components/business-claim/business-claim.component';
import { BusinessEnquiryComponent } from './components/business-enquiry/business-enquiry.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BusinessProfileComponent } from './components/business-profile/business-profile.component';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { BusinessFooterComponent } from './components/business-footer/business-footer.component';
import { BusinessDirectoriesComponent } from './components/business-directories/business-directories.component';
import { MatMenuModule } from '@angular/material/menu';
import { BusinessPageComponent } from './components/business-page/business-page.component';
import { AddBusinessProductComponent } from './components/add-business-product/add-business-product.component';
import { BusinessProductQuickviewComponent } from './components/business-product-quickview/business-product-quickview.component';
import { BusinessProductDetailComponent } from './components/business-product-detail/business-product-detail.component';
import { AddBusinessServiceComponent } from './components/add-business-service/add-business-service.component';
import { BusinessServiceQuickviewComponent } from './components/business-service-quickview/business-service-quickview.component';
import { BusinessServiceDetailComponent } from './components/business-service-detail/business-service-detail.component';
import { AddBusinessOfferComponent } from './components/add-business-offer/add-business-offer.component';
import { AddBusinessReviewComponent } from './components/add-business-review/add-business-review.component';
import { BusinessAttributeMappingComponent } from './components/business-attribute-mapping/business-attribute-mapping.component';
import { BusinessHomeComponent } from './components/business-home/business-home.component';
import { BusinessHomeSectionsComponent } from './components/business-home-sections/business-home-sections.component';
import { HeaderComponent } from 'src/app/shared/component/header/header.component';
import { AddBusinessOfferingComponent } from './components/add-business-offering/add-business-offering.component';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { LocationModule } from 'src/app/shared/location/location.module';
import { MatNativeDateModule, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { BusinessOfferingQuickviewComponent } from './components/business-offering-quickview/business-offering-quickview.component';
import { BusinessOfferingDetailComponent } from './components/business-offering-detail/business-offering-detail.component';
import { BusinessAnalyticsModule } from './business-analytics.module';

import { GoogleRatingComponent } from 'src/app/shared/component/google-rating/google-rating.component';
import { GoogleStarsComponent } from 'src/app/shared/component/google-rating/google-stars.component';
import { OfferingBreadcrumbComponent } from './components/offering-breadcrumb/offering-breadcrumb.component';
import { OfferingGoogleRatingComponent } from './components/offering-google-rating/offering-google-rating.component';
import { SearchableSelectComponent } from 'src/app/shared/component/searchable-select/searchable-select.component';
@NgModule({
  declarations: [
    BusinessLayoutComponent,
    BusinessHeaderComponent,
    BusinessLandingComponent,
    BusinessRegisterComponent,
    BusinessDashboardComponent,
    BusinessEditProfileComponent,
    BusinessPublicProfileComponent,
    BusinessLoginComponent,
    BusinessClaimComponent,
    BusinessEnquiryComponent,
    BusinessProfileComponent,
    BusinessFooterComponent,
    BusinessDirectoriesComponent,
    BusinessPageComponent,
    AddBusinessProductComponent,
    BusinessProductQuickviewComponent,
    BusinessProductDetailComponent,
    AddBusinessServiceComponent,
    BusinessServiceQuickviewComponent,
    BusinessServiceDetailComponent,
    AddBusinessOfferComponent,
    AddBusinessReviewComponent,
    BusinessAttributeMappingComponent,
    BusinessHomeComponent,
    BusinessHomeSectionsComponent,
    AddBusinessOfferingComponent,
    BusinessOfferingQuickviewComponent,
    BusinessOfferingDetailComponent,
  ],
  imports: [
    CommonModule,
    IstDatePipe,
    RelativeTimePipe,
    RouterModule,
    BusinessRoutingModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatSelectModule,
    MatCheckboxModule,
    MatProgressBarModule,
    MatCardModule,
    MatSnackBarModule,
    MatMenuModule,
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatDatepickerModule,
    MatNativeDateModule,
    BusinessAnalyticsModule,
    LocationModule,
    SearchableSelectComponent,
    GoogleRatingComponent,
    GoogleStarsComponent,
    OfferingBreadcrumbComponent,
    OfferingGoogleRatingComponent,
    RecordUnavailableComponent,
    NotFoundComponent,
  ],
  providers: [{ provide: MAT_DATE_LOCALE, useValue: 'en-IN' }],
})
export class BusinessModule {}
