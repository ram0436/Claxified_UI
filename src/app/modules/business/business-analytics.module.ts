import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BusinessAnalyticsComponent } from './components/business-analytics/business-analytics.component';
import { IstDatePipe } from 'src/app/shared/pipes/ist-date.pipe';

@NgModule({
  declarations: [BusinessAnalyticsComponent],
  imports: [CommonModule, FormsModule, IstDatePipe],
  exports: [BusinessAnalyticsComponent],
})
export class BusinessAnalyticsModule {}
