import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BusinessViewDto } from '../../model/Business';
import { buildBusinessCommands } from '../../utils/business-url.util';

/**
 * "{Business} > {Offering}" beside the Back button of the product / service /
 * offering detail pages. The business links to its SEO profile URL. Renders
 * nothing until the owning business is known.
 */
@Component({
  selector: 'app-offering-breadcrumb',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav aria-label="Breadcrumb" *ngIf="businessName">
      <ol>
        <li class="parent">
          <a *ngIf="link; else plain" [routerLink]="link" [title]="businessName">{{
            businessName
          }}</a>
          <ng-template #plain>
            <span [title]="businessName">{{ businessName }}</span>
          </ng-template>
        </li>
        <li class="separator material-icons-outlined" aria-hidden="true">
          chevron_right
        </li>
        <li class="current" aria-current="page" [title]="offeringName">
          {{ offeringName }}
        </li>
      </ol>
    </nav>
  `,
  styles: [
    `
      :host {
        display: block;
        flex: 1;
        min-width: 0;
      }
      ol {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: 13.5px;
        line-height: 20px;
      }
      li {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .parent {
        flex: 0 1 auto;
        max-width: 60%;
      }
      .separator {
        flex-shrink: 0;
        font-size: 18px;
        color: #9aa7ad;
      }
      .current {
        flex: 0 1 auto;
        color: #3c3241;
        font-weight: 600;
      }
      a {
        color: #0d475c;
        text-decoration: none;
      }
      a:hover,
      a:focus-visible {
        text-decoration: underline;
      }
      @media (max-width: 600px) {
        ol {
          gap: 3px;
          font-size: 12.5px;
        }
        .parent {
          max-width: 50%;
        }
      }
    `,
  ],
})
export class OfferingBreadcrumbComponent {
  businessName = '';
  link: string[] | null = null;

  @Input() offeringName = '';

  @Input() set business(value: BusinessViewDto | null) {
    this.businessName = value?.businessName?.trim() || '';
    this.link = value ? buildBusinessCommands(value) : null;
  }
}
