import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { BusinessOfferingDetailComponent } from '../components/business-offering-detail/business-offering-detail.component';
import { BusinessProfileComponent } from '../components/business-profile/business-profile.component';
import { BusinessProductDetailComponent } from '../components/business-product-detail/business-product-detail.component';
import { BusinessServiceDetailComponent } from '../components/business-service-detail/business-service-detail.component';
import { OfferingType } from '../enum/business-offering.enum';
import { OfferingDeleteService } from './offering-delete.service';

const business: any = {
  id: 215,
  businessName: 'Shop',
  tabRefGUID: '11111111-2222-3333-4444-555555555555',
};

/** A page with plain state, without its template and other dependencies. */
function make<T extends object>(type: { prototype: T }, state: object): T {
  return Object.assign(Object.create(type.prototype), state);
}

describe('Delete offering', () => {
  describe('id sent as offeringId', () => {
    let offeringDelete: any;
    beforeEach(() => (offeringDelete = jasmine.createSpyObj('OfferingDeleteService', ['open'])));

    it('is the product id for a product and the service id for a service', () => {
      make(BusinessProductDetailComponent, {
        offeringDelete, ownedBusiness: business, product: { id: 304, businessId: 215, name: 'Sofa' },
      }).deleteProduct();
      expect(offeringDelete.open).toHaveBeenCalledOnceWith(business, { offeringId: 304, name: 'Sofa', typeLabel: 'Product' });
      offeringDelete.open.calls.reset();
      make(BusinessServiceDetailComponent, {
        offeringDelete, ownedBusiness: business, service: { id: 274, businessId: 215, serviceName: 'Design' },
      }).deleteService();
      expect(offeringDelete.open).toHaveBeenCalledOnceWith(business, { offeringId: 274, name: 'Design', typeLabel: 'Service' });
    });

    it('is the BusinessOffering id for the other types, never for a product or service row', () => {
      for (let offeringType = 1; offeringType <= OfferingType.MembershipPlan; offeringType++) {
        offeringDelete.open.calls.reset();
        const page = make(BusinessOfferingDetailComponent, {
          offeringDelete, ownedBusiness: business, offering: { id: 369, businessId: 215, name: 'X', offeringType },
        } as any);
        page.deleteOffering();
        if (offeringType <= OfferingType.Service) {
          expect(page.canDelete).toBeFalse();
          expect(offeringDelete.open).not.toHaveBeenCalled();
        } else {
          expect(offeringDelete.open.calls.mostRecent().args[1].offeringId).toBe(369);
        }
      }
    });

    it('is the edited item\'s own id in the profile edit panels, for the owner only', () => {
      const page = (isOwner: boolean) => {
        const p: any = make(BusinessProfileComponent, {
          offeringDelete, business,
          editingProduct: { id: 304, name: 'Sofa' },
          editingService: { id: 274, serviceName: 'Design' },
          editingOffering: { id: 280, name: 'Flat', offeringType: OfferingType.Property },
        } as any);
        Object.defineProperty(p, 'isOwner', { value: isOwner });
        p.deleteEditedProduct();
        p.deleteEditedService();
        p.deleteEditedOffering();
      };
      page(false);
      expect(offeringDelete.open).not.toHaveBeenCalled();
      page(true);
      expect(offeringDelete.open.calls.allArgs().map((a: any) => a[1].offeringId)).toEqual([304, 274, 280]);
    });

    it('is not sent without the ownership of the item\'s own business', () => {
      for (const ownedBusiness of [null, { ...business, id: 1 }]) {
        const state = { offeringDelete, ownedBusiness, isOwner: true };
        make(BusinessProductDetailComponent, { ...state, product: { id: 1, businessId: 215 } }).deleteProduct();
        make(BusinessServiceDetailComponent, { ...state, service: { id: 1, businessId: 215 } }).deleteService();
        make(BusinessOfferingDetailComponent, { ...state, offering: { id: 1, businessId: 215, offeringType: 9 } } as any).deleteOffering();
      }
      expect(offeringDelete.open).not.toHaveBeenCalled();
    });
  });

  describe('dialog', () => {
    const url = `${environment.baseUrl}Business/offerings/215/274`;
    let http: HttpTestingController;
    let router: any;
    let snackBar: any;
    const q = (s: string) => document.querySelector<HTMLButtonElement>(`app-delete-offering-dialog ${s}`);
    const settle = async () => {
      TestBed.inject(ApplicationRef).tick();
      await new Promise((r) => setTimeout(r));
    };

    beforeEach(async () => {
      router = { navigate: jasmine.createSpy() };
      snackBar = { open: jasmine.createSpy() };
      TestBed.configureTestingModule({
        imports: [HttpClientTestingModule, MatDialogModule, NoopAnimationsModule],
        providers: [{ provide: Router, useValue: router }, { provide: MatSnackBar, useValue: snackBar }],
      });
      http = TestBed.inject(HttpTestingController);
      TestBed.inject(OfferingDeleteService).open(business, { offeringId: 274, name: 'Design', typeLabel: 'Service' });
      await settle();
    });
    afterEach(() => http.verify());

    it('sends nothing until confirmed', () => {
      expect(q('p')!.textContent).toContain('Design');
      http.expectNone(url);
      q('.confirm-cancel-btn')!.click();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('explains a failure, then deletes once and opens the profile', async () => {
      q('.confirm-delete-btn')!.click();
      http.expectOne(url).flush('x', { status: 500, statusText: 'x' });
      await settle();
      expect(q('.confirm-error')!.textContent).toContain('service could not be deleted');
      expect(router.navigate).not.toHaveBeenCalled();
      q('.confirm-delete-btn')!.click();
      q('.confirm-delete-btn')!.click();
      const req = http.expectOne(url); // one request for two clicks
      expect(req.request.method).toBe('DELETE');
      req.flush('Deleted');
      await new Promise((r) => setTimeout(r, 50));
      expect(snackBar.open.calls.mostRecent().args[0]).toBe('Service deleted');
      expect(router.navigate).toHaveBeenCalledOnceWith(jasmine.any(Array), { replaceUrl: true });
    });
  });
});
