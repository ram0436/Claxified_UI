import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, Inject, Input, OnChanges } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SeoService } from '../../service/seo.service';
import { RecordIssue } from '../../utils/record-issue.util';

/**
 * Shown by detail pages instead of the record: "not found" when it does not
 * exist, "couldn't load" with a retry when the request failed. A missing
 * record also marks the page as not indexable.
 */
@Component({
  selector: 'app-record-unavailable',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './record-unavailable.component.html',
  styleUrls: ['./record-unavailable.component.css'],
})
export class RecordUnavailableComponent implements OnChanges {
  @Input() issue: RecordIssue = 'missing';
  /** What was requested, in lower case: "ad", "business", "product"... */
  @Input() record = 'page';
  @Input() listLink = '/';
  @Input() listLabel = 'Go to homepage';

  constructor(
    private seo: SeoService,
    @Inject(DOCUMENT) private document: Document,
  ) {}

  ngOnChanges(): void {
    if (this.issue === 'missing') {
      this.seo.applyNotFound(`${this.recordTitle} not found`);
    }
  }

  get recordTitle(): string {
    return this.record.charAt(0).toUpperCase() + this.record.slice(1);
  }

  /** Reloading also repeats the route's own lookups, not just the last call. */
  retry(): void {
    this.document.location.reload();
  }
}
