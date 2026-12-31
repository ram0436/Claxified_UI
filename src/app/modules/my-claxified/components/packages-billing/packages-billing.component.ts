import { Component } from '@angular/core';
import {
  CURRENT_PLAN_ID,
  PLAN_FEATURES,
  SUBSCRIPTION_PLANS,
  SubscriptionPlan,
} from '../../model/subscription-plans';

type BillingTab = 'plans' | 'billing' | 'invoices';

@Component({
  selector: 'app-packages-billing',
  templateUrl: './packages-billing.component.html',
  styleUrls: ['./packages-billing.component.css'],
})
export class PackagesBillingComponent {
  tab: BillingTab = 'plans';

  readonly tabs: { id: BillingTab; icon: string; title: string; sub: string }[] = [
    {
      id: 'plans',
      icon: 'inventory_2',
      title: 'Plans & Packages',
      sub: 'Find the right plan for your needs',
    },
    {
      id: 'billing',
      icon: 'credit_card',
      title: 'Billing & Payments',
      sub: 'Manage your payments',
    },
    {
      id: 'invoices',
      icon: 'description',
      title: 'Invoices',
      sub: 'View and download invoices',
    },
  ];

  readonly plans = SUBSCRIPTION_PLANS;
  readonly features = PLAN_FEATURES;
  readonly currentPlan = SUBSCRIPTION_PLANS.find((p) => p.id === CURRENT_PLAN_ID)!;

  /** "Compare Plans" expands / collapses the comparison table. */
  compareOpen = true;

  /** Plan the user asked to upgrade to; there is no online checkout yet. */
  requestedPlan: SubscriptionPlan | null = null;

  selectTab(tab: BillingTab): void {
    this.tab = tab;
    this.requestedPlan = null;
  }

  selectPlan(plan: SubscriptionPlan): void {
    this.requestedPlan = plan;
  }
}
