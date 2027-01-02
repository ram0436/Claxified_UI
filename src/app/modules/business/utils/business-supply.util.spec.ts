import { declaredSupply, matchesSupply } from './business-supply.util';

describe('business supply (Business Type filter)', () => {
  it('reads the declared business type', () => {
    expect(declaredSupply('Retailer')).toEqual({ products: true });
    expect(declaredSupply(' service provider ')).toEqual({ services: true });
    expect(declaredSupply('Startup')).toEqual({});
    expect(declaredSupply(null)).toEqual({});
  });

  it('Both needs products and services; no filter matches everything', () => {
    const shop = { products: true, services: false };
    expect(matchesSupply(shop, 'products')).toBeTrue();
    expect(matchesSupply(shop, 'services')).toBeFalse();
    expect(matchesSupply(shop, 'both')).toBeFalse();
    expect(matchesSupply({ products: true, services: true }, 'both')).toBeTrue();
    expect(matchesSupply({}, null)).toBeTrue();
  });
});
