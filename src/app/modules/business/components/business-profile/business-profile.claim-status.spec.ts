import { BusinessProfileComponent } from './business-profile.component';

/** The claim-status getters, run against plain component state. */
function getter(name: 'canClaimBusiness' | 'isBusinessClaimed') {
  return Object.getOwnPropertyDescriptor(BusinessProfileComponent.prototype, name)!.get!;
}

function state(over: any = {}): any {
  return {
    loading: false,
    isOwner: false,
    claimedBusinessIds: new Set<number>(),
    business: { id: 188, isClaimed: false },
    ...over,
  };
}

describe('BusinessProfileComponent claim status', () => {
  const canClaim = getter('canClaimBusiness');
  const claimed = getter('isBusinessClaimed');

  it('isClaimed: false -> Claim This Business, no badge', () => {
    const s = state();
    expect(canClaim.call(s)).toBeTrue();
    expect(claimed.call(s)).toBeFalse();
  });

  it('isClaimed: true -> Claimed badge, no claim button', () => {
    const s = state({ business: { id: 188, isClaimed: true } });
    expect(canClaim.call(s)).toBeFalse();
    expect(claimed.call(s)).toBeTrue();
  });

  it('missing / null status shows neither', () => {
    for (const isClaimed of [null, undefined]) {
      const s = state({ business: { id: 188, isClaimed } });
      expect(canClaim.call(s)).toBeFalse();
      expect(claimed.call(s)).toBeFalse();
    }
  });

  it('shows nothing while a business is loading', () => {
    expect(canClaim.call(state({ loading: true }))).toBeFalse();
    expect(claimed.call(state({ loading: true, business: { id: 1, isClaimed: true } }))).toBeFalse();
  });

  it('never offers the claim to the owner or right after a confirmed claim', () => {
    expect(canClaim.call(state({ isOwner: true }))).toBeFalse();
    expect(canClaim.call(state({ claimedBusinessIds: new Set([188]) }))).toBeFalse();
  });
});
