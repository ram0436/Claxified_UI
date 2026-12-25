import { HttpErrorResponse } from '@angular/common/http';

/**
 * Why a detail page has nothing to show:
 * - 'missing': the API answered and has no such record.
 * - 'error':   the API could not be asked (network, server, bad response).
 *              This never proves that the record does not exist.
 */
export type RecordIssue = 'missing' | 'error';

/** Thrown when a lookup completed successfully without finding the record. */
export class RecordNotFoundError extends Error {
  constructor(message = 'Record not found') {
    super(message);
    this.name = 'RecordNotFoundError';
  }
}

export function recordIssueFromError(error: unknown): RecordIssue {
  const missing =
    error instanceof RecordNotFoundError ||
    (error instanceof HttpErrorResponse && error.status === 404);
  return missing ? 'missing' : 'error';
}

/**
 * The record of a detail endpoint, which answers with a one-item array.
 * An empty array or an empty body (204) means "no such record": null.
 * Any other shape is an unexpected response and throws.
 */
export function firstRecord<T>(data: unknown): T | null {
  if (data === null || data === undefined) return null;
  if (!Array.isArray(data)) throw new Error('Unexpected detail response');
  return (data[0] as T) ?? null;
}
