import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NewsService } from '../../service/news.service';
import { SeoService } from 'src/app/shared/service/seo.service';
import { newsSeoKey } from 'src/app/shared/enum/SeoEntity';
import { NewsArticle, NewsArticleDetail } from '../../model/News';
import { formatRelativeTime, formatIstDate, timestampMs } from '../../../../shared/utils/date-time.util';

@Component({
  selector: 'app-news-article-detail',
  templateUrl: './news-article-detail.component.html',
  styleUrls: ['./news-article-detail.component.css'],
})
export class NewsArticleDetailComponent implements OnInit, OnDestroy {
  article?: NewsArticleDetail;
  articleId?: number;
  loading = true;
  error = false;

  relatedArticles: NewsArticle[] = [];
  trendingNow: NewsArticle[] = [];
  email = '';

  socialLinks = [
    { icon: 'chat', link: 'https://wa.me/', className: 'whatsapp' },
    { icon: 'close', link: 'https://x.com/intent/tweet', className: 'x' },
    { icon: 'facebook', link: 'https://facebook.com/sharer', className: 'facebook' },
    { icon: 'work', link: 'https://linkedin.com/sharing', className: 'linkedin' },
  ];

  /** In-flight loads of the current slug; replaced when the slug changes. */
  private loadSub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private newsService: NewsService,
    private seo: SeoService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug') || '';
      this.loadArticle(slug);
    });
  }

  ngOnDestroy(): void {
    this.loadSub.unsubscribe();
  }

  loadArticle(slug: string): void {
    // Opening a related article must not let the previous article's late
    // responses overwrite this one.
    this.loadSub.unsubscribe();
    this.loadSub = new Subscription();
    this.loading = true;
    this.error = false;

    // The detail endpoint only accepts an id, so resolve the slug -> id
    // via the article list first, then fetch the flattened detail record.
    this.loadSub.add(this.newsService.getArticles().subscribe({
      next: (allArticles) => {
        const match = allArticles.find((a) => a.slug === slug);
        if (!match) {
          this.loading = false;
          this.error = true;
          this.seo.applyNotFound('Article not found');
          return;
        }

        this.articleId = match.id;
        this.applySeo(match);

        this.loadSub.add(this.newsService.getArticleById(match.id).subscribe({
          next: (detail) => {
            // The API answers 204 No Content (null body) for articles it
            // cannot return; show the "couldn't load" state, not a blank page.
            if (!detail) {
              this.article = undefined;
              this.loading = false;
              this.error = true;
              return;
            }
            this.article = detail;
            this.loading = false;

            this.relatedArticles = allArticles
              .filter((a) => a.newsCategoryId === match.newsCategoryId && a.id !== match.id)
              .sort(
                (a, b) =>
                  timestampMs(b.publishedAt || b.createdAt) -
                  timestampMs(a.publishedAt || a.createdAt)
              )
              .slice(0, 5);

            this.trendingNow = [...allArticles]
              .sort((a, b) => b.viewCount - a.viewCount)
              .slice(0, 5);
          },
          error: () => {
            this.loading = false;
            this.error = true;
          },
        }));
      },
      error: () => {
        this.loading = false;
        this.error = true;
      },
    }));
  }

  /** News SEO record (module is always null); legacy newsArticleSEO fields as fallback. */
  private applySeo(article: NewsArticle): void {
    const legacy = article.newsArticleSEO;
    this.seo.applyEntitySeo(
      newsSeoKey(article.id),
      {
        title: legacy?.metaTitle,
        description: legacy?.metaDescription,
        canonicalUrl: `/news/article/${encodeURIComponent(article.slug)}`,
      },
      this.route
    );
  }

  get contentParagraphs(): string[] {
    if (!this.article?.content) return [];
    return this.article.content
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  }

  goToArticle(article: NewsArticle): void {
    this.router.navigate(['/news/article', article.slug]);
  }

  timeAgo(dateStr?: string | null): string {
    return formatRelativeTime(dateStr);
  }

  formattedDate(dateStr?: string | null): string {
    return formatIstDate(dateStr);
  }

  reads(count: number): string {
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K reads`;
    return `${count} reads`;
  }

  subscribe(): void {
    this.email = '';
  }
}
