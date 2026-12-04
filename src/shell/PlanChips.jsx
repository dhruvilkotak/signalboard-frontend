// shell/PlanChips.jsx — trial, coupon, subscription and signal-quota chips.
// Same components on every layout; each renders nothing when it doesn't apply.
import CouponChip from "../components/CouponChip";
import QuotaChip from "../components/QuotaChip";
import SubscriptionChip from "../components/SubscriptionChip";
import TrialChip from "../components/TrialChip";

export default function PlanChips() {
  return (
    <>
      <TrialChip />
      <CouponChip />
      <SubscriptionChip />
      <QuotaChip />
    </>
  );
}
