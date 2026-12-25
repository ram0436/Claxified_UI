import { convertToParamMap } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PostGuidResolver } from './post-guid.resolver';

describe('PostGuidResolver', () => {
  const GUID = 'aaaabbbb-0671-4cf8-bae8-e1102666af8f';
  const run = (postSlug: string, list$: Observable<unknown>) => {
    const resolver = new PostGuidResolver({ getAdsByCategory: () => list$ } as any, {} as any, {} as any);
    const result: any = resolver.resolve({ paramMap: convertToParamMap({ postSlug }), data: { categoryId: 7 } } as any);
    let value = result;
    if (result?.subscribe) result.subscribe((v: any) => (value = v));
    return value;
  };

  beforeEach(() => spyOn(localStorage, 'getItem').and.returnValue(null));

  it('full GUID -> used as is, no request', () => {
    expect(run(`old-book-${GUID}`, throwError(() => 1))).toBe(GUID);
  });
  it("lists loaded without a match -> ''", () => {
    expect(run('old-book-12345678', of([]))).toBe('');
  });
  it('list failed -> null (unknown, not missing)', () => {
    expect(run('old-book-12345678', throwError(() => new Error('offline')))).toBeNull();
  });
});
