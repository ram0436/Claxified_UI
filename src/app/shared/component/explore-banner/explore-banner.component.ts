import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Input,
  OnChanges,
  ViewChild,
} from '@angular/core';

export interface ExploreItem {
  name: string;
  icon: string;
  link: any[];
  queryParams?: Record<string, string>;
}

export type ExploreTheme = 'ads' | 'business' | 'news' | 'events';

/**
 * Compact "explore" strip: heading, optional category tiles, and buttons
 * projected by the page that uses it.
 */
@Component({
  selector: 'app-explore-banner',
  templateUrl: './explore-banner.component.html',
  styleUrls: ['./explore-banner.component.css'],
})
export class ExploreBannerComponent implements OnChanges {
  @Input() heading = '';
  @Input() text = '';
  @Input() theme: ExploreTheme = 'ads';
  @Input() items: ExploreItem[] = [];

  @ViewChild('row') row?: ElementRef<HTMLElement>;

  canScrollLeft = false;
  canScrollRight = false;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnChanges(): void {
    // After the new tiles are rendered.
    setTimeout(() => this.updateArrows());
  }

  @HostListener('window:resize')
  updateArrows(): void {
    const el = this.row?.nativeElement;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    if (left === this.canScrollLeft && right === this.canScrollRight) return;
    this.canScrollLeft = left;
    this.canScrollRight = right;
    this.cdr.markForCheck();
  }

  scroll(direction: 1 | -1): void {
    const el = this.row?.nativeElement;
    el?.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
  }

  trackByName(_index: number, item: ExploreItem): string {
    return item.name;
  }
}
