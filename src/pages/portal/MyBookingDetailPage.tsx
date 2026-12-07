import { CheckCircle2, Circle } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { KeyValue } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, PageSkeleton, SimulatedBadge } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BOOKING_STATUS_LABELS, PAYMENT_TYPE_LABELS } from '@/config/catalog';
import { useBooking } from '@/features/bookings/queries';
import { PayBookingPanel } from '@/features/payments/PayBookingPanel';
import { downloadReceipt, useMyPayments } from '@/features/payments/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import { canDownloadReceipt, holdsBed } from '@/utils/bookingRules';
import { formatDate, formatDateTime, formatMoney } from '@/utils/format';

function Check({ ok, label, detail }: { ok: boolean; label: string; detail: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success-600" /> : <Circle className="mt-0.5 size-5 shrink-0 text-navy-300" />}
      <div><p className="text-sm font-semibold">{label}</p><div className="text-xs text-muted">{detail}</div></div>
    </li>
  );
}

export default function MyBookingDetailPage() {
  const { id } = useParams();
  const { data: b, isLoading, error, refetch } = useBooking(id);
  const payments = useMyPayments();
  const cancel = useAction((reason: string) => api.bookings.requestCancellation(id!, reason), { success: 'Cancellation request sent', invalidate: [qk.bookings] });

  if (isLoading) return <PageSkeleton />;
  if (error || !b) return <ErrorState error={error} onRetry={() => refetch()} />;
  const mine = (payments.data ?? []).filter((p) => p.bookingId === b.id);
  const needsPayment = ['PENDING_PAYMENT', 'PENDING_AVAILABILITY'].includes(b.status) && ['NOT_INITIATED', 'INITIATED', 'FAILED'].includes(b.paymentStatus);

  return (
    <div>
      <PageHeader back={{ to: '/portal/bookings', label: 'My bookings' }} title={b.propertyName} description={b.bookingNumber}
        eyebrow={<StatusBadge status={b.status} label={BOOKING_STATUS_LABELS[b.status]} />}
        actions={holdsBed(b.status) && b.status !== 'CANCELLATION_REQUESTED' ? (
          <ConfirmDialog trigger={<Button variant="secondary">Request cancellation</Button>} title="Request cancellation?" tone="danger" confirmLabel="Send request"
            description="Our team will review your request. Refunds, if any, follow Hostella's cancellation policy and are processed by Finance."
            withNote={{ label: 'Reason', required: true }} onConfirm={(reason) => cancel.mutateAsync(reason)} />
        ) : undefined} />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {needsPayment && <PayBookingPanel booking={b} />}
          <Card><CardHeader><CardTitle>Booking details</CardTitle></CardHeader><CardContent>
            <KeyValue items={[
              { label: 'Room / bed', value: `Room ${b.roomNumber} · Bed ${b.bedLabel}` }, { label: 'Move-in', value: formatDate(b.moveInDate) },
              { label: 'Move-out', value: b.moveOutDate ? formatDate(b.moveOutDate) : 'Not set' }, { label: 'Monthly rent', value: formatMoney(b.monthlyRent) },
              { label: 'Deposit', value: formatMoney(b.deposit) }, { label: 'Booking amount', value: formatMoney(b.bookingAmount) },
              { label: 'Requested on', value: formatDateTime(b.createdAt) }, { label: 'Special requests', value: b.specialRequests || '—' },
            ]} />
            {b.cancellation && <p className="mt-4 rounded-xl bg-warning-50 p-3 text-sm">Cancellation requested {formatDate(b.cancellation.requestedAt)}: “{b.cancellation.reason}”{b.cancellation.decision && ` — ${b.cancellation.decision.toLowerCase()}`}</p>}
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Payments for this booking</CardTitle></CardHeader><CardContent>
            {!mine.length ? <p className="text-sm text-muted">No payments yet.</p> : (
              <ul className="divide-y divide-line">{mine.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="text-sm"><b>{PAYMENT_TYPE_LABELS[p.type]}</b> · {formatMoney(p.amount)} <span className="text-muted">· {p.paymentNumber}</span></span>
                  <span className="flex items-center gap-2">{p.simulated && <SimulatedBadge />}<StatusBadge status={p.status} />{canDownloadReceipt(p) && <Button size="sm" variant="ghost" onClick={() => downloadReceipt(p)}>Receipt</Button>}</span>
                </li>
              ))}</ul>
            )}
          </CardContent></Card>
        </div>
        <Card className="h-fit"><CardHeader><CardTitle>Confirmation checks</CardTitle></CardHeader><CardContent>
          <ul className="space-y-4">
            <Check ok label="Booking request received" detail={formatDateTime(b.createdAt)} />
            <Check ok={b.availabilityConfirmed} label="Availability confirmed" detail={b.partnerAcknowledgement === 'PENDING' ? 'Waiting for the property partner to confirm' : b.availabilityConfirmed ? 'Bed secured for your dates' : 'Pending'} />
            <Check ok={b.paymentStatus === 'VERIFIED'} label="Payment verified" detail={<StatusBadge status={b.paymentStatus} />} />
            <Check ok={['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(b.status)} label="Booking confirmed" detail="Both checks above must pass" />
            <Check ok={['CHECKED_IN', 'COMPLETED'].includes(b.status)} label="Checked in" detail={<Link to="/portal/check-in" className="text-brand-700 hover:underline">Check-in information</Link>} />
          </ul>
        </CardContent></Card>
      </div>
    </div>
  );
}
