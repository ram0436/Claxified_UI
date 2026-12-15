import { Pipe, PipeTransform } from '@angular/core';
import { formatLocation } from './location-format.util';

/**
 * Template form of `formatLocation`.
 *
 *   {{ post.nearBy | locationLabel: post.city }}  -> "Whitefield, Bangalore"
 */
@Pipe({ name: 'locationLabel' })
export class LocationLabelPipe implements PipeTransform {
  transform(first: unknown, ...rest: unknown[]): string {
    return formatLocation(first, ...rest);
  }
}
