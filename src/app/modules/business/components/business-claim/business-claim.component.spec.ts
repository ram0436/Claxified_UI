import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Subject, of, throwError } from 'rxjs';
import { UserService } from 'src/app/modules/user/service/user.service';
import { BusinessService } from '../../service/business.service';
import { BusinessClaimResponse } from '../../model/business-claim';
import { BusinessClaimComponent } from './business-claim.component';

describe('BusinessClaimComponent', () => {
  let fixture: ComponentFixture<BusinessClaimComponent>;
  let component: BusinessClaimComponent;
  let userService: jasmine.SpyObj<UserService>;
  let businessService: jasmine.SpyObj<BusinessService>;
  let dialogRef: { close: jasmine.Spy; backdropClick: () => Subject<MouseEvent>; keydownEvents: () => Subject<KeyboardEvent> };
  let backdrop$: Subject<MouseEvent>;
  let keys$: Subject<KeyboardEvent>;

  const el = (sel: string) => fixture.nativeElement.querySelector(sel) as HTMLElement | null;
  const all = (sel: string) => Array.from(fixture.nativeElement.querySelectorAll(sel)) as HTMLElement[];
  const typeInto = (sel: string, value: string) => {
    const input = el(sel) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const submit = () => {
    (el('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const typeOtp = (otp: string) => {
    all('.otp-box').forEach((box, i) => {
      (box as HTMLInputElement).value = otp[i] || '';
      box.dispatchEvent(new Event('input'));
    });
    fixture.detectChanges();
  };
  const fillDetails = () => {
    typeInto('#claim-mobile', '9876543210');
    typeInto('#claim-name', '  Ravi   Kumar ');
  };

  beforeEach(async () => {
    userService = jasmine.createSpyObj<UserService>('UserService', ['sendLoginOTP']);
    userService.sendLoginOTP.and.returnValue(of(1));
    businessService = jasmine.createSpyObj<BusinessService>('BusinessService', ['claimBusiness']);
    backdrop$ = new Subject();
    keys$ = new Subject();
    dialogRef = {
      close: jasmine.createSpy('close'),
      backdropClick: () => backdrop$,
      keydownEvents: () => keys$,
    };

    await TestBed.configureTestingModule({
      declarations: [BusinessClaimComponent],
      imports: [
        NoopAnimationsModule,
        FormsModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        MatIconModule,
        MatButtonModule,
      ],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { businessId: 78, businessName: 'Sharma Motors' } },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: UserService, useValue: userService },
        { provide: BusinessService, useValue: businessService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BusinessClaimComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => component.ngOnDestroy());

  it('shows the profile business name read-only and no OTP section initially', () => {
    const name = el('#claim-business-name') as HTMLInputElement;
    expect(name.value).toBe('Sharma Motors');
    expect(name.readOnly).toBeTrue();
    expect(el('.claim-otp')).toBeNull();
    expect(el('.claim-title')!.textContent).toContain('Claim This Business');
    expect(el('.claim-button')!.textContent).toContain('Verify Mobile Number');
  });

  it('requires the mobile number and the name', () => {
    submit();
    expect(component.mobileError).toContain('mobile number');
    expect(component.nameError).toContain('name');
    expect(all('.otp-failure-message').length).toBe(2);
    expect(userService.sendLoginOTP).not.toHaveBeenCalled();
  });

  it('rejects an invalid mobile number and a whitespace-only name', () => {
    typeInto('#claim-mobile', '98765');
    typeInto('#claim-name', '    ');
    submit();
    expect(component.mobileError).toContain('10-digit');
    expect(component.nameError).toBeTruthy();
    expect(userService.sendLoginOTP).not.toHaveBeenCalled();
  });

  it('keeps only digits in the mobile field', () => {
    typeInto('#claim-mobile', '98a76-54 3210');
    expect(component.mobile).toBe('9876543210');
  });

  it('sends the OTP with the Business Login endpoint and only then shows the OTP section', fakeAsync(() => {
    fillDetails();
    submit();
    expect(userService.sendLoginOTP).toHaveBeenCalledOnceWith('9876543210', '0.0.0.0', jasmine.any(String));
    expect(component.name).toBe('Ravi Kumar'); // trimmed
    expect(component.step).toBe('otp');
    expect(el('.claim-otp')).not.toBeNull();
    expect(all('.otp-box').length).toBe(4);
    expect(el('.claim-otp-sent')!.textContent).toContain('+91 9876543210');
    expect((el('#claim-mobile') as HTMLInputElement).readOnly).toBeTrue();
    flush();
    component.ngOnDestroy();
  }));

  it('stays on the details step when sending the OTP fails', () => {
    userService.sendLoginOTP.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    fillDetails();
    submit();
    expect(component.step).toBe('details');
    expect(el('.claim-otp')).toBeNull();
    expect(el('.claim-error')!.textContent).toContain('internet connection');
  });

  it('claims with the profile business id, entered mobile, OTP and trimmed name', fakeAsync(() => {
    businessService.claimBusiness.and.returnValue(
      of({ success: true, message: 'Business claimed successfully' }),
    );
    fillDetails();
    submit();
    typeOtp('1181');
    submit();
    expect(businessService.claimBusiness).toHaveBeenCalledOnceWith({
      businessId: 78,
      mobileNo: '9876543210',
      otp: '1181',
      name: 'Ravi Kumar',
    });
    expect(component.step).toBe('success');
    expect(el('.claim-success-message')!.textContent).toContain('Business claimed successfully');

    (el('.claim-success .claim-button') as HTMLButtonElement).click();
    expect(dialogRef.close).toHaveBeenCalledWith({
      claimed: true,
      message: 'Business claimed successfully',
    });
    flush();
  }));

  it('shows the backend error and keeps the form for a wrong OTP', fakeAsync(() => {
    const msg = 'Business claim failed. Please verify your mobile number and OTP.';
    businessService.claimBusiness.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { success: false, message: msg } })),
    );
    fillDetails();
    submit();
    typeOtp('0000');
    submit();
    expect(component.step).toBe('otp');
    expect(el('.claim-error')!.textContent).toContain(msg);
    expect(el('.claim-success')).toBeNull();
    expect((el('#claim-business-name') as HTMLInputElement).value).toBe('Sharma Motors');
    expect(component.mobile).toBe('9876543210');
    expect(component.name).toBe('Ravi Kumar');

    // Correcting a digit clears the error and allows another try.
    typeOtp('1181');
    expect(el('.claim-error')).toBeNull();
    component.ngOnDestroy(); // stop the resend countdown
    flush();
  }));

  it('typing into a filled OTP box replaces its digit', fakeAsync(() => {
    fillDetails();
    submit();
    typeOtp('1111');
    const box = all('.otp-box')[2] as HTMLInputElement;
    box.value = '17'; // caret after the newly typed 7
    box.setSelectionRange(2, 2);
    box.dispatchEvent(new Event('input'));
    expect(box.value).toBe('7');
    expect(component.otp).toBe('1171');

    box.value = '57'; // 5 typed before the existing 7
    box.setSelectionRange(1, 1);
    box.dispatchEvent(new Event('input'));
    expect(component.otp).toBe('1151');
    component.ngOnDestroy();
    flush();
  }));

  it('treats a 200 with success:false as a failure', fakeAsync(() => {
    businessService.claimBusiness.and.returnValue(of({ success: false, message: 'OTP expired' }));
    fillDetails();
    submit();
    typeOtp('1181');
    submit();
    expect(component.step).toBe('otp');
    expect(el('.claim-error')!.textContent).toContain('OTP expired');
    component.ngOnDestroy(); // stop the resend countdown
    flush();
  }));

  it('does not submit twice while the claim is in progress', fakeAsync(() => {
    const pending = new Subject<BusinessClaimResponse>();
    businessService.claimBusiness.and.returnValue(pending);
    fillDetails();
    submit();
    typeOtp('1181');
    submit();
    submit();
    component.claim();
    expect(businessService.claimBusiness).toHaveBeenCalledTimes(1);
    expect((el('form .claim-button') as HTMLButtonElement).disabled).toBeTrue();
    pending.next({ success: true, message: 'ok' });
    pending.complete();
    flush();
  }));

  it('lets the user resend only after the 30 s cooldown', fakeAsync(() => {
    fillDetails();
    submit();
    expect(el('.countdown-message')!.textContent).toContain('30s');
    component.resendOtp();
    expect(userService.sendLoginOTP).toHaveBeenCalledTimes(1);

    tick(30000);
    fixture.detectChanges();
    (el('.claim-resend') as HTMLButtonElement).click();
    expect(userService.sendLoginOTP).toHaveBeenCalledTimes(2);
    flush();
    component.ngOnDestroy();
  }));

  it('"Change details" returns to the details step without bypassing the cooldown', fakeAsync(() => {
    fillDetails();
    submit();
    (el('.claim-otp-head .claim-link-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.step).toBe('details');
    expect(el('.claim-otp')).toBeNull();
    expect((el('#claim-mobile') as HTMLInputElement).readOnly).toBeFalse();
    submit();
    expect(userService.sendLoginOTP).toHaveBeenCalledTimes(1);
    tick(30000);
    submit();
    expect(userService.sendLoginOTP).toHaveBeenCalledTimes(2);
    flush();
    component.ngOnDestroy();
  }));

  it('asks before discarding entered details (close button, backdrop, Escape)', () => {
    typeInto('#claim-name', 'Ravi');
    (el('.claim-close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(el('.claim-discard')).not.toBeNull();

    (el('.claim-discard .claim-link-btn') as HTMLButtonElement).click(); // Keep editing
    fixture.detectChanges();
    expect(el('.claim-discard')).toBeNull();

    // Backdrop and Escape, even repeatedly, only show the confirmation.
    backdrop$.next(new MouseEvent('click'));
    keys$.next(new KeyboardEvent('keydown', { key: 'Escape' }));
    backdrop$.next(new MouseEvent('click'));
    fixture.detectChanges();
    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(el('.claim-discard')).not.toBeNull();

    (el('.claim-discard-btn') as HTMLButtonElement).click(); // Discard
    expect(dialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('closes straight away when nothing was entered', () => {
    (el('.claim-close') as HTMLButtonElement).click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
