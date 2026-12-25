import { HttpErrorResponse } from '@angular/common/http';
import { RecordNotFoundError, firstRecord, recordIssueFromError } from './record-issue.util';

describe('record-issue util', () => {
  it('only a 404 or a completed lookup without result means "missing"', () => {
    expect(recordIssueFromError(new HttpErrorResponse({ status: 404 }))).toBe('missing');
    expect(recordIssueFromError(new RecordNotFoundError())).toBe('missing');
    for (const status of [0, 200, 400, 401, 403, 408, 429, 500, 502, 503, 504]) {
      expect(recordIssueFromError(new HttpErrorResponse({ status }))).withContext(`${status}`).toBe('error');
    }
    expect(recordIssueFromError(new TypeError('x'))).toBe('error');
    expect(recordIssueFromError(undefined)).toBe('error');
  });

  it('firstRecord: record, empty responses, unexpected shapes', () => {
    expect(firstRecord<any>([{ id: 1 }])).toEqual({ id: 1 });
    for (const empty of [[], [null], null, undefined]) expect(firstRecord(empty)).toBeNull();
    for (const bad of [{ message: 'x' }, 'text', 5]) expect(() => firstRecord(bad)).toThrowError();
  });
});
