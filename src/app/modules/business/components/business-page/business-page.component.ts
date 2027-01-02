import { Component, OnDestroy, OnInit } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { ActivatedRoute, Router } from "@angular/router";
import { Subscription } from "rxjs";
import { LoginComponent } from "src/app/modules/user/component/login/login.component";
import { SeoService } from "src/app/shared/service/seo.service";
import { BusinessPage } from "../../model/business-pages/business-page.model";
import {
  BUSINESS_FOOTER_SECTIONS,
  FooterLink,
} from "../business-footer/business-footer.component";
import { BusinessLoginComponent } from "../business-login/business-login.component";

/** The pages behind the business footer links. */
@Component({
  selector: "app-business-page",
  templateUrl: "./business-page.component.html",
  styleUrls: ["./business-page.component.css"],
})
export class BusinessPageComponent implements OnInit, OnDestroy {
  slug = "";
  state: "loading" | "ready" | "missing" | "failed" = "loading";
  page: BusinessPage | null = null;
  /** Footer section the page belongs to, and its other pages. */
  sectionTitle = "";
  related: FooterLink[] = [];

  private routeSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private seo: SeoService,
  ) {}

  ngOnInit(): void {
    this.routeSub = this.route.params.subscribe((params) =>
      this.load(params["slug"]),
    );
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  /** The text of all pages is large, so it is loaded only when one is opened. */
  async load(slug: string): Promise<void> {
    this.slug = slug;
    let pages: Record<string, BusinessPage>;
    try {
      pages = (await import("../../model/business-page-data"))
        .BUSINESS_PAGE_DATA;
    } catch {
      if (this.slug === slug) this.state = "failed";
      return;
    }
    // Another page was opened while this one was loading.
    if (this.slug !== slug) return;

    if (!Object.prototype.hasOwnProperty.call(pages, slug)) {
      this.page = null;
      this.state = "missing";
      return;
    }
    const page = pages[slug];
    const section = BUSINESS_FOOTER_SECTIONS.find((s) =>
      s.links.some((l) => l.slug === slug),
    );
    this.page = page;
    this.sectionTitle = section?.title || "";
    this.related = (section?.links || []).filter((l) => l.slug !== slug);
    this.state = "ready";
    this.seo.applyEntitySeo(
      null,
      {
        title: `${page.name} | Claxified Business`,
        description: (page.comingSoon ? "Coming soon. " : "") + page.summary,
        canonicalUrl: this.seo.siteUrl(`/business/page/${slug}`),
      },
      this.route,
    );
  }

  get link(): string | null {
    const cta = this.page?.cta;
    return cta && "link" in cta ? cta.link : null;
  }

  get mailto(): string | null {
    const cta = this.page?.cta;
    return cta && "email" in cta
      ? `mailto:${cta.email}?subject=${encodeURIComponent(cta.subject)}`
      : null;
  }

  /** Buttons that open a dialog, or a page that needs a logged-in user. */
  runCta(): void {
    const cta = this.page?.cta;
    if (!cta) return;
    if ("register" in cta) {
      this.dialog.open(BusinessLoginComponent, {
        width: "800px",
        maxWidth: "95vw",
        panelClass: "business-login-dialog-container",
        autoFocus: false,
      });
    } else if ("account" in cta) {
      this.openAccountPage(cta.account);
    }
  }

  private openAccountPage(path: string): void {
    if (localStorage.getItem("id")) {
      this.router.navigateByUrl(path);
      return;
    }
    this.dialog
      .open(LoginComponent, {
        panelClass: "login-dialog-container",
        autoFocus: false,
        data: { reason: "Please log in to continue.", stayOnPage: true },
      })
      .afterClosed()
      .subscribe((result) => {
        if (result?.loggedIn) this.router.navigateByUrl(path);
      });
  }
}
