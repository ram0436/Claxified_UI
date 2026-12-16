import { Subject, of, throwError } from 'rxjs';
import { LocationService } from './location.service';
import { NearbyLocation } from './location.model';

const row = (id: number, name: string, cityId: number, cityName: string) => ({
  id,
  name,
  cityId,
  cityName,
});

describe('LocationService nearby search', () => {
  let common: { searchNearbyLocations: jasmine.Spy };
  let service: LocationService;

  beforeEach(() => {
    localStorage.removeItem('claxified.location.preferredCityId');
    common = { searchNearbyLocations: jasmine.createSpy('searchNearbyLocations') };
    service = new LocationService(common as any);
  });

  afterEach(() => localStorage.removeItem('claxified.location.preferredCityId'));

  it('searches every city when no city is known (no cityId sent)', () => {
    common.searchNearbyLocations.and.returnValue(of([row(1, 'Whitefield', 13, 'Bangalore')]));
    let out: NearbyLocation[] = [];
    service.searchNearbyForInput('wh').subscribe((r) => (out = r));
    expect(common.searchNearbyLocations).toHaveBeenCalledOnceWith('wh', null);
    expect(out.length).toBe(1);
  });

  it('uses only the given city when the page sets one', () => {
    common.searchNearbyLocations.and.returnValue(of([]));
    service.searchNearbyForInput('wh', 13).subscribe();
    expect(common.searchNearbyLocations).toHaveBeenCalledOnceWith('wh', 13);
  });

  it('caches successful responses', () => {
    common.searchNearbyLocations.and.returnValue(of([]));
    service.searchNearby('wh', 13).subscribe();
    service.searchNearby('WH ', 13).subscribe();
    expect(common.searchNearbyLocations).toHaveBeenCalledTimes(1);
  });

  it('shows the preferred city first, then appends other cities', () => {
    service.rememberPreferredCity(13);
    const local = new Subject<any>();
    const all = new Subject<any>();
    common.searchNearbyLocations.and.callFake((_: string, cityId: number | null) =>
      cityId ? local : all,
    );
    const emissions: string[][] = [];
    service
      .searchNearbyForInput('wh')
      .subscribe((r) => emissions.push(r.map((x) => x.name)));

    local.next([row(1, 'Whitefield', 13, 'Bangalore')]);
    local.complete();
    expect(emissions).toEqual([['Whitefield']]); // fast city results first

    all.next([row(2, 'White Ganj', 45, 'Mathura'), row(1, 'Whitefield', 13, 'Bangalore')]);
    all.complete();
    expect(emissions[1]).toEqual(['Whitefield', 'White Ganj']); // no duplicate
  });

  it('still shows one list when the other request fails, errors when both fail', () => {
    service.rememberPreferredCity(13);
    common.searchNearbyLocations.and.callFake((_: string, cityId: number | null) =>
      cityId ? throwError(() => new Error('x')) : of([row(2, 'White Ganj', 45, 'Mathura')]),
    );
    let out: NearbyLocation[] = [];
    service.searchNearbyForInput('wh').subscribe((r) => (out = r));
    expect(out.map((x) => x.id)).toEqual([2]);

    common.searchNearbyLocations.and.returnValue(throwError(() => new Error('x')));
    let failed = false;
    service.searchNearbyForInput('zz').subscribe({ error: () => (failed = true) });
    expect(failed).toBeTrue();
  });

  it('ignores invalid preferred city ids', () => {
    service.rememberPreferredCity(0);
    expect(service.getPreferredCityId()).toBeNull();
  });
});
