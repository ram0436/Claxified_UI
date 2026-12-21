import { of } from 'rxjs';
import { LoginComponent } from './login.component';

/** Login popup used before Enquiry / Request a Quote (stayOnPage). */
describe('LoginComponent stay-on-page mode', () => {
  const session = { id: 42, role: 'User', authToken: 'jwt', firstName: 'Asha' };

  function make(data: any) {
    const userService = jasmine.createSpyObj('UserService', ['OTPLogin', 'setData']);
    userService.OTPLogin.and.returnValue(of(session));
    const router = jasmine.createSpyObj('Router', ['navigate']);
    const dialogRef = jasmine.createSpyObj('MatDialogRef', ['close']);
    const analytics = jasmine.createSpyObj('AnalyticsService', ['identify']);
    const component = new LoginComponent(
      {} as any,
      userService,
      router,
      dialogRef,
      {} as any,
      analytics,
      data,
    );
    component.phoneNumber = '9876543210';
    component.firstName = 'Asha';
    component.otp = '1234';
    return { component, router, dialogRef, userService };
  }

  afterEach(() => {
    ['role', 'authToken', 'id', 'firstName'].forEach((k) => localStorage.removeItem(k));
  });

  it('closes with a success result and does not redirect', () => {
    const { component, router, dialogRef, userService } = make({ stayOnPage: true });
    component.loginWithOTP();
    expect(localStorage.getItem('authToken')).toBe('jwt');
    expect(localStorage.getItem('id')).toBe('42');
    expect(dialogRef.close).toHaveBeenCalledWith({ loggedIn: true, userId: 42 });
    expect(userService.setData).toHaveBeenCalledWith('login');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('keeps the usual redirect without the option', () => {
    const { component, router } = make(null);
    component.loginWithOTP();
    expect(router.navigate).toHaveBeenCalledWith(['/my-claxified/settings']);
  });

  it('closing the popup reports no login', () => {
    const { component, dialogRef } = make({ stayOnPage: true });
    component.closeDialog();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
