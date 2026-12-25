import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SeoService } from 'src/app/shared/service/seo.service';

/** Page for URLs that match no route (and unknown /page/... slugs). */
@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './not-found.component.html',
  styleUrls: ['./not-found.component.css'],
})
export class NotFoundComponent implements OnInit {
  readonly links = [
    { label: 'Classified Ads', icon: 'sell', path: '/classified-ads' },
    { label: 'Businesses', icon: 'storefront', path: '/business' },
    { label: 'Events', icon: 'event', path: '/events' },
    { label: 'News', icon: 'article', path: '/news' },
  ];

  constructor(private seo: SeoService) {}

  ngOnInit(): void {
    this.seo.applyNotFound('Page not found');
  }
}
