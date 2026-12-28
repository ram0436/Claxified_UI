import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { NEVER, of, Subject, throwError } from 'rxjs';
import { CommonService } from 'src/app/shared/service/common.service';
import { UserService } from '../../../user/service/user.service';
import { BusinessService } from '../../service/business.service';
import {
  BusinessLoginComponent,
  GOOGLE_PLACES_DEBOUNCE_MS,
} from './business-login.component';

const CROMA = {
  googlePlaceId: 'ChIJ-croma',
  businessName: 'Croma | Whitefield, Hobli Road, Bengaluru, India',
};

describe('BusinessLoginComponent Google Places search', () => {
  let fixture: ComponentFixture<BusinessLoginComponent>;
  let component: BusinessLoginComponent;
  let api: any;

  beforeEach(() => {
    api = {
      getBusinessCategories: () => of([]),
      getBusinessTypes: () => of([]),
      getSellerTypes: () => of([]),
      searchGooglePlaces: jasmine.createSpy('search').and.returnValue(of([CROMA])),
      saveBusiness: jasmine.createSpy('save').and.returnValue(NEVER),
    };
    TestBed.configureTestingModule({
      declarations: [BusinessLoginComponent],
      imports: [
        FormsModule,
        HttpClientTestingModule,
        MatAutocompleteModule,
        MatFormFieldModule,
        MatInputModule,
        NoopAnimationsModule,
      ],
      providers: [
        { provide: BusinessService, useValue: api },
        { provide: UserService, useValue: {} },
        { provide: CommonService, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: MatSnackBar, useValue: {} },
        { provide: MatDialogRef, useValue: {} },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    });
    fixture = TestBed.createComponent(BusinessLoginComponent);
    component = fixture.componentInstance;
  });

  const box = () =>
    fixture.nativeElement.querySelector('input[name="businessName"]') as HTMLInputElement;
  const rows = () => Array.from(document.querySelectorAll<HTMLElement>('mat-option'));

  function render() {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }
  function type(text: string) {
    box().dispatchEvent(new Event('focusin'));
    box().value = text;
    box().dispatchEvent(new Event('input'));
    render();
  }
  function search(text: string) {
    type(text);
    tick(GOOGLE_PLACES_DEBOUNCE_MS);
    render();
  }
  function submittedPayload() {
    component.otp = '1234';
    component.registerBusiness();
    return api.saveBusiness.calls.mostRecent().args[0];
  }

  it('searches from two characters, once per pause in typing', fakeAsync(() => {
    render();
    search('C');
    expect(api.searchGooglePlaces).not.toHaveBeenCalled();
    type('Cr');
    type('Cro');
    search('Croma');
    expect(api.searchGooglePlaces).toHaveBeenCalledTimes(1);
    expect(api.searchGooglePlaces.calls.mostRecent().args[0]).toBe('Croma');
    expect(rows()[0].textContent).toContain('Hobli Road, Bengaluru, India');
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));

  it('picking a row fills the name and submits its Place ID beside the business', fakeAsync(() => {
    render();
    search('Croma');
    rows()[0].click();
    render();
    expect(box().value).toBe('Croma | Whitefield');
    expect(component.googlePlaceId).toBe('ChIJ-croma');
    expect(component.validateBusinessName()).toBeTrue();
    expect(rows().length).toBe(0);
    tick(GOOGLE_PLACES_DEBOUNCE_MS);
    expect(api.searchGooglePlaces).toHaveBeenCalledTimes(1);

    const payload = submittedPayload();
    expect(payload.googlePlaceId).toBe('ChIJ-croma');
    expect(payload.business.businessName).toBe('Croma | Whitefield');
    expect('googlePlaceId' in payload.business).toBeFalse();
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));

  it('registers a typed name with a null Place ID', fakeAsync(() => {
    render();
    search('Croma');
    const payload = submittedPayload();
    expect(payload.googlePlaceId).toBeNull();
    expect(payload.business.businessName).toBe('Croma');
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));

  it('drops the Place ID when the picked name is edited', fakeAsync(() => {
    render();
    search('Croma');
    rows()[0].click();
    render();
    type('Croma | Whitefield ');
    expect(component.googlePlaceId).toBe('ChIJ-croma'); // only a space
    type('Croma Whitefield');
    expect(component.googlePlaceId).toBeNull();
    type('Croma | Whitefield'); // same text again is still not a pick
    expect(submittedPayload().googlePlaceId).toBeNull();
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));

  it('cancels an outdated request and shows only the newest results', fakeAsync(() => {
    const first = new Subject<any>();
    const second = new Subject<any>();
    api.searchGooglePlaces.and.returnValues(first, second);
    render();
    search('Cr');
    expect(component.placeSearchState).toBe('loading');
    expect(rows()[0].textContent).toContain('Searching Google');
    search('Croma');
    expect(first.observed).toBeFalse();
    second.next([CROMA]);
    first.next([{ googlePlaceId: 'old', businessName: 'Old' }]);
    render();
    expect(component.placeOptions.map((o) => o.googlePlaceId)).toEqual(['ChIJ-croma']);
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));

  it('ignores a response that arrives after the text was cleared', fakeAsync(() => {
    const pending = new Subject<any>();
    api.searchGooglePlaces.and.returnValue(pending);
    render();
    search('Croma');
    type('');
    pending.next([CROMA]);
    render();
    expect(component.placeOptions).toEqual([]);
    expect(rows().length).toBe(0);
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));

  it('shows an empty state and an error state, then searches again', fakeAsync(() => {
    api.searchGooglePlaces.and.returnValues(
      of([]),
      throwError(() => new Error('500')),
      of([CROMA]),
    );
    render();
    search('zzzz');
    expect(rows()[0].textContent).toContain('No Google businesses found');
    search('zzzzz');
    expect(rows()[0].textContent).toContain('search Google right now');
    search('Croma');
    expect(component.placeSearchState).toBe('results');
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));

  it('closes on an outside click and keeps the typed name', fakeAsync(() => {
    render();
    search('Croma');
    document.body.click();
    render();
    expect(rows().length).toBe(0);
    expect(component.businessName).toBe('Croma');
    fixture.destroy(); // also stops the pending debounce
    flush();
  }));
});
