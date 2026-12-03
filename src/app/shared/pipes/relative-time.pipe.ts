import { Pipe, PipeTransform } from '@angular/core';
import { DateInput, formatRelativeTime } from '../utils/date-time.util';

/** {{ ad.createdOn | relativeTime }} -> "5 minutes ago" (server UTC timestamp). */
@Pipe({ name: 'relativeTime', standalone: true })
export class RelativeTimePipe implements PipeTransform {
  transform(value: DateInput): string {
    return formatRelativeTime(value);
  }
}
