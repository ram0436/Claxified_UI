import { fakeAsync, tick } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { of } from 'rxjs';

import { AddBusinessProductComponent } from './add-business-product/add-business-product.component';
import { AddBusinessServiceComponent } from './add-business-service/add-business-service.component';
import { BusinessService } from '../service/business.service';
import { ServicePricingType } from '../model/Business';
import { PriceUnit, ProductAvailabilityStatus } from '../enum/business-product.enum';

/**
 * Category attributes of products and services. Swagger (ProductAttributeValue
 * / ServiceAttributeValue): { id, business*Id, attributeMasterId, value: string }.
 */
describe('Product / Service attributes and editing', () => {
  let api: jasmine.SpyObj<BusinessService>;
  const snackBar: any = { open: () => {} };
  const image = { localId: 1, previewUrl: 'u', uploadedUrl: 'u', isPrimary: true, sortOrder: 1, uploading: false };

  beforeEach(() => {
    api = jasmine.createSpyObj<BusinessService>('BusinessService', [
      'getAttributeMasterIds',
      'getAttributeDetails',
      'saveProduct',
      'saveService',
    ]);
    api.getAttributeMasterIds.and.returnValue(
      of([1117, 222].map((attributeMasterId) => ({ attributeMasterId, entityType: 1, isActive: true }))),
    );
    api.getAttributeDetails.and.returnValue(
      of([
        { attributeMasterId: 1117, name: 'Project Type', dataType: 'string', unit: null },
        { attributeMasterId: 222, name: 'Floors', dataType: 'int', unit: null },
      ]),
    );
    api.saveProduct.and.returnValue(of({}));
    api.saveService.and.returnValue(of({}));
  });

  function product(existing: any = null): AddBusinessProductComponent {
    const c = new AddBusinessProductComponent(new FormBuilder(), api, snackBar);
    Object.assign(c, { businessId: 5, businessCategoryId: 2, businessSubCategories: [83], product: existing });
    c.ngOnInit();
    return c;
  }

  function service(existing: any = null): AddBusinessServiceComponent {
    const c = new AddBusinessServiceComponent(new FormBuilder(), api, snackBar);
    Object.assign(c, { businessId: 5, businessCategoryId: 2, businessSubCategories: [83], service: existing });
    c.ngOnInit();
    return c;
  }

  it('creates a product with attributeMasterId and string values', fakeAsync(() => {
    const c = product();
    c.form.patchValue({ name: 'P', price: 10 });
    c.attributesArray.at(0).patchValue({ value: 'Residence' });
    c.attributesArray.at(1).patchValue({ value: 3 });
    c.images = [image];
    c.onSave();
    tick();
    expect((api.saveProduct.calls.mostRecent().args[0] as any).attributes).toEqual([
      { id: 0, businessProductId: 0, attributeMasterId: 1117, value: 'Residence' },
      { id: 0, businessProductId: 0, attributeMasterId: 222, value: '3' },
    ]);
  }));

  it('creates a service with attributeMasterId, and an unfilled attribute as an empty string', fakeAsync(() => {
    const c = service();
    c.form.patchValue({ serviceName: 'S', minimumPrice: 10 });
    c.attributesArray.at(0).patchValue({ value: 'Residence' });
    c.images = [image];
    c.onSave();
    tick();
    expect((api.saveService.calls.mostRecent().args[0] as any).attributes).toEqual([
      { id: 0, businessServiceId: 0, attributeMasterId: 1117, value: 'Residence' },
      { id: 0, businessServiceId: 0, attributeMasterId: 222, value: '' },
    ]);
  }));

  it('never posts an existing product to the create endpoint', fakeAsync(() => {
    const c = product({ id: 9, name: 'P', price: 1, images: [{ imageUrl: 'u', isPrimary: true, sortOrder: 1 }] });
    expect(c.updateUnsupported).toBeTrue();
    c.onSave();
    tick();
    expect(api.saveProduct).not.toHaveBeenCalled();
  }));

  it('never posts an existing service to the create endpoint', fakeAsync(() => {
    const c = service({ id: 9, serviceName: 'S', minimumPrice: 1, images: [{ imageUrl: 'u', isPrimary: true, sortOrder: 1 }] });
    expect(c.updateUnsupported).toBeTrue();
    c.onSave();
    tick();
    expect(api.saveService).not.toHaveBeenCalled();
  }));

  it('preselects the stored enum dropdowns and attribute values when editing', () => {
    const s = service({
      id: 9,
      pricingType: 'CustomQuote',
      attributes: [{ name: 'Project Type', value: 'Residence' }],
    });
    expect(s.form.value.pricingType).toBe(ServicePricingType.CustomQuote);
    expect(s.attributesArray.value.map((a: any) => a.value)).toEqual(['Residence', '']);

    const p = product({ id: 9, priceUnit: 'SquareFoot', availabilityStatus: 'OutOfStock' });
    expect(p.form.value.priceUnit).toBe(PriceUnit.SquareFoot);
    expect(p.form.value.availabilityStatus).toBe(ProductAvailabilityStatus.OutOfStock);
  });
});
