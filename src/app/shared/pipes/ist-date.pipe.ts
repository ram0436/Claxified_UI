import { Pipe, PipeTransform } from '@angular/core';
import { DATE_FORMAT, DateInput, formatIst } from '../utils/date-time.util';

/**
 * {{ ad.createdOn | istDate }}            -> "03 Dec 2026"
 * {{ ad.createdOn | istDate: 'h:mm a' }}  -> "11:25 PM"
 * Reads server timestamps as UTC and shows them in Asia/Kolkata.
 */
@Pipe({ name: 'istDate', standalone: true })
export class IstDatePipe implements PipeTransform {
  transform(value: DateInput, format: string = DATE_FORMAT): string {
    return formatIst(value, format);
  }
}
