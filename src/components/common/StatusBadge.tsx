import { Badge, type BadgeTone } from '@/components/ui/badge';
import { humanize } from '@/utils/format';

/** One place that maps every domain status to a colour. */
const TONES: Record<string, BadgeTone> = {
  // generic
  ACTIVE: 'success', INACTIVE: 'neutral', ARCHIVED: 'neutral', DRAFT: 'neutral', ONBOARDING: 'info', PAUSED: 'warning', TERMINATED: 'danger',
  OPEN: 'info', WON: 'success', LOST: 'danger', ON_HOLD: 'warning',
  // bookings
  PENDING_AVAILABILITY: 'warning', PENDING_PAYMENT: 'warning', PAYMENT_UNDER_VERIFICATION: 'info', CONFIRMED: 'success', CHECKED_IN: 'navy',
  COMPLETED: 'neutral', CANCELLATION_REQUESTED: 'warning', CANCELLED: 'danger', REJECTED: 'danger',
  // payments
  NOT_INITIATED: 'neutral', DUE: 'warning', INITIATED: 'info', AWAITING_VERIFICATION: 'info', VERIFIED: 'success', FAILED: 'danger', REFUNDED: 'neutral',
  // beds
  AVAILABLE: 'success', RESERVED: 'warning', OCCUPIED: 'navy', MAINTENANCE: 'danger', BLOCKED: 'neutral',
  // tickets
  IN_PROGRESS: 'info', WAITING: 'warning', RESOLVED: 'success', LOW: 'neutral', MEDIUM: 'info', HIGH: 'warning', URGENT: 'danger',
  // documents & misc
  REQUIRED: 'warning', SUBMITTED: 'info', NOT_STARTED: 'neutral', SKIPPED: 'neutral',
  REQUESTED: 'info', UNDER_REVIEW: 'warning', APPROVED: 'success', DECLINED: 'danger', PENDING: 'warning', ACKNOWLEDGED: 'success', NOT_REQUIRED: 'neutral',
  SHARED: 'info', PAID: 'success', DISPUTED: 'danger', EXPIRING: 'warning', EXPIRED: 'danger',
  NOT_DUE: 'neutral', DUE_SOON: 'warning', IN_NEGOTIATION: 'info', RENEWED: 'success', NOT_RENEWING: 'danger',
  SCHEDULED: 'info', NO_SHOW: 'danger', INVITED: 'info', DISABLED: 'neutral',
};

export function StatusBadge({ status, label, className }: { status: string; label?: string; className?: string }) {
  return (
    <Badge tone={TONES[status] ?? 'neutral'} className={className}>
      {label ?? humanize(status)}
    </Badge>
  );
}
