import {
  PLAN_FEATURES,
  SubscriptionPlan,
} from "src/app/modules/my-claxified/model/subscription-plans";

/** One line about a plan, from the same data as Packages & Billing. */
export function planSummary(plan: SubscriptionPlan): string {
  const value = (label: string) =>
    PLAN_FEATURES.find((f) => f.label === label)?.values[plan.id];
  const limit = (label: string) => {
    const v = value(label);
    return v?.kind === "limit" ? v.amount : 0;
  };
  const extras =
    value("Google Rating")?.kind === "trial"
      ? "mini website and Google Rating free for 1 month"
      : "mini website and Google Rating included";
  return (
    `${plan.name}: ₹${plan.price} ${plan.period}, ` +
    `up to ${limit("Service offerings")} offerings and ` +
    `${limit("Business gallery")} gallery photos, ${extras}`
  );
}
