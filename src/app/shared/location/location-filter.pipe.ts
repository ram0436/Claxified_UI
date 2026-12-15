import { Pipe, PipeTransform } from '@angular/core';
import { LocationOption } from './location.model';

/** Filters location options by the text typed in an autocomplete input. */
@Pipe({ name: 'locationFilter' })
export class LocationFilterPipe implements PipeTransform {
  transform(
    options: LocationOption[] | null | undefined,
    typed: LocationOption | string | null | undefined,
  ): LocationOption[] {
    const list = options || [];
    const query =
      typeof typed === 'string' ? typed.trim().toLowerCase() : '';
    if (!query) return list;
    const startsWith = list.filter((o) =>
      o.name.toLowerCase().startsWith(query),
    );
    const contains = list.filter(
      (o) =>
        !o.name.toLowerCase().startsWith(query) &&
        o.name.toLowerCase().includes(query),
    );
    return [...startsWith, ...contains];
  }
}
