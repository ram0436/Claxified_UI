import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { LocationAutocompleteComponent } from './location-autocomplete/location-autocomplete.component';
import { LocationFieldComponent } from './location-field/location-field.component';
import { LocationFilterPipe } from './location-filter.pipe';
import { LocationLabelPipe } from './location-label.pipe';
import { LocationSelectorComponent } from './location-selector/location-selector.component';

/**
 * Reusable location building blocks: the nearby-location autocomplete
 * (search bars and filters), its form wrapper `app-location-field` (Post Ad,
 * business forms), the older cascading selector (kept for reuse) and the `locationLabel`
 * formatting pipe. Imported by SharedModule and by feature
 * modules that do not import SharedModule (business, classified-ads).
 */
@NgModule({
  declarations: [
    LocationSelectorComponent,
    LocationAutocompleteComponent,
    LocationFieldComponent,
    LocationLabelPipe,
    LocationFilterPipe,
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
  ],
  exports: [
    LocationSelectorComponent,
    LocationAutocompleteComponent,
    LocationFieldComponent,
    LocationLabelPipe,
  ],
})
export class LocationModule {}
