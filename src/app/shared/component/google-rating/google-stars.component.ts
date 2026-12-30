import { Component, Input } from '@angular/core';

/**
 * Five stars filled in proportion to a 0-5 rating (4.2 fills 84%).
 * Decorative: the caller provides the accessible text. The star size is set
 * with the CSS variable --google-star.
 */
@Component({
  selector: 'app-google-stars',
  standalone: true,
  template: `<span class="fill" [style.width.%]="percent"></span>`,
  styles: [
    `
      :host {
        --size: var(--google-star, 16px);
        position: relative;
        display: inline-block;
        flex-shrink: 0;
        width: calc(var(--size) * 5);
        height: var(--size);
        background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z' fill='%23a9adbd'/%3E%3C/svg%3E")
          0 0 / var(--size) var(--size) repeat-x;
      }
      .fill {
        position: absolute;
        inset: 0 auto 0 0;
        background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z' fill='%23ffa000'/%3E%3C/svg%3E")
          0 0 / var(--size) var(--size) repeat-x;
      }
    `,
  ],
})
export class GoogleStarsComponent {
  @Input() rating = 0;

  get percent(): number {
    return Math.min(5, Math.max(0, this.rating || 0)) * 20;
  }
}
