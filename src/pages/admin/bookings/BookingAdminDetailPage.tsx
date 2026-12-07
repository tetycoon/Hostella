import { CheckCircle2, Circle, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { KeyValue } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { ActivityTimeline } from '@/components/common/Process';
import { ErrorState, PageSkeleton, SimulatedBadge } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { BOOKING_STATUS_LABELS, PAYMENT_STATUS_LABELS, PAYMENT_TYPE_LABELS } from '@/config/catalog';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBooking } from '@/features/bookings/queries';
import { useOnboardingCases } from '@/features/onboarding/queries';
import { VerifyPaymentButton } from '@/features/payments/PaymentActions';
import { usePayments } from '@/features/payments/queries';
import { BedMap } from '@/features/properties/components';
import { useAvailability } from '@/features/properties/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Bed, Booking, Room } from '@/types';
import { holdsBed } from '@/utils/bookingRules';
import { formatDate, formatDateTime, formatMoney } from '@/utils/format';

const inv = [qk.bookings, qk.properties, qk.dashboard, qk.onboarding, qk.leads];

function AllocateDialog({ b, open, onOpenChange }: { b: Booking; open: boolean; onOpenChange: (v: boolean) => void }) {
  const rooms = useAvailability(open ? b.propertyId : undefined, b.moveInDate);
  const [sel, setSel] = useState<{ room: Room; bed: Bed } | null>(null);
  const allocate = useAction(() => api.bookings.allocate(b.id, { roomId: sel!.room.id, bedId: sel!.bed.id }), { success: 'Bed re-allocated', invalidate: inv, onSuccess: () => onOpenChange(false) });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="sm:max-w-3xl">
      <DialogHeader><DialogTitle>Re-allocate bed</DialogTitle><DialogDescription>Currently Room {b.roomNumber} · Bed {b.bedLabel}. Beds shown as available are free from {formatDate(b.moveInDate)}; the server re-checks overlaps.</DialogDescription></DialogHeader>
      {rooms.isLoading ? <p className="text-sm text-muted">Loading beds…</p> : rooms.data && <BedMap rooms={rooms.data} selectedBedId={sel?.bed.id} onSelect={(room, bed) => setSel({ room, bed })} />}
      {sel && sel.room.monthlyRent !== b.monthlyRent && <p className="text-xs text-warning-600">Rent for the selected room is {formatMoney(sel.room.monthlyRent)}; the backend decides whether rent changes on re-allocation.</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!sel || sel.bed.id === b.bedId} loading={allocate.isPending} onClick={() => allocate.mutate(undefined)}>Allocate Room {sel?.room.roomNumber} · Bed {sel?.bed.label}</Button></div>
    </DialogContent></Dialog>
  );
}

function Check({ ok, label, detail }: { ok: boolean; label: string; detail?: React.ReactNode }) {
  return <li className="flex items-start gap-3">{ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success-600" /> : <Circle className="mt-0.5 size-5 shrink-0 text-navy-300" />}<div><p className="text-sm font-semibold">{label}</p>{detail && <div className="text-xs text-muted">{detail}</div>}</div></li>;
}

export default function BookingAdminDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [allocOpen, setAllocOpen] = useState(false);
  const [moveOut, setMoveOut] = useState('');
  const { data: b, isLoading, error, refetch } = useBooking(id);
  const payments = usePayments({ bookingId: id, size: 50 }, can('payments:read') && !!id);
  const onboarding = useOnboardingCases({ q: b?.bookingNumber, size: 1 });
  const confirm = useAction(() => api.bookings.confirmAvailability(id!), { success: 'Availability confirmed', invalidate: inv });
  const cancelDecision = useAction(({ d, note }: { d: 'APPROVED' | 'REJECTED'; note?: string }) => api.bookings.decideCancellation(id!, d, note), { success: 'Cancellation decision saved', invalidate: inv });
  const setMoveOutDate = useAction((d: string) => api.bookings.setMoveOutDate(id!, d), { success: 'Move-out date saved', invalidate: inv, onSuccess: () => setMoveOut('') });

  if (isLoading) return <PageSkeleton />;
  if (error || !b) return <ErrorState error={error} onRetry={() => refetch()} />;
  const active = holdsBed(b.status);
  const ob = onboarding.data?.content.find((c) => c.bookingId === b.id);

  return (
    <div>
      <PageHeader back={{ to: '/admin/bookings', label: 'Bookings' }} title={b.bookingNumber} description={`${b.customerName} · ${b.propertyName}`}
        eyebrow={<StatusBadge status={b.status} label={BOOKING_STATUS_LABELS[b.status]} />}
        actions={<>
          {can('bookings:confirm') && !b.availabilityConfirmed && active && (
            <ConfirmDialog trigger={<Button disabled={b.partnerAcknowledgement === 'PENDING'} title={b.partnerAcknowledgement === 'PENDING' ? 'Waiting for partner acknowledgement' : undefined}>Confirm availability</Button>} title="Confirm bed availability?" description="Confirms the allocated bed is ready for this resident from the move-in date. The booking is confirmed only once payment is also verified." confirmLabel="Confirm availability" onConfirm={() => confirm.mutateAsync()} />
          )}
          {can('bookings:write') && active && <Button variant="secondary" onClick={() => setAllocOpen(true)}><Shuffle /> Re-allocate</Button>}
        </>} />

      {b.status === 'CANCELLATION_REQUESTED' && b.cancellation && (
        <Card className="mb-5 border-warning-500/40 bg-warning-50"><CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="font-semibold">Cancellation requested {formatDateTime(b.cancellation.requestedAt)}</p><p className="text-sm">“{b.cancellation.reason}”</p><p className="mt-1 text-xs text-muted">Refunds, if any, follow the cancellation policy (PD-08) and are recorded by Finance under Payments.</p></div>
          {can('bookings:cancel') && <div className="flex gap-2">
            <ConfirmDialog trigger={<Button variant="danger">Approve cancellation</Button>} title="Approve cancellation?" description="The bed is released. Record any refund separately under Payments." tone="danger" withNote={{ label: 'Note' }} onConfirm={(note) => cancelDecision.mutateAsync({ d: 'APPROVED', note: note || undefined })} />
            <ConfirmDialog trigger={<Button variant="secondary">Reject</Button>} title="Reject cancellation request?" description="The booking stays active." withNote={{ label: 'Reason', required: true }} onConfirm={(note) => cancelDecision.mutateAsync({ d: 'REJECTED', note })} />
          </div>}
        </CardContent></Card>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card><CardHeader><CardTitle>Stay</CardTitle></CardHeader><CardContent>
            <KeyValue items={[
              { label: 'Resident', value: b.customerName }, { label: 'Property', value: <Link className="text-brand-700 hover:underline" to={`/admin/properties/${b.propertyId}?tab=rooms`}>{b.propertyName}</Link> },
              { label: 'Room / bed', value: `Room ${b.roomNumber} · Bed ${b.bedLabel}` }, { label: 'Move-in', value: formatDate(b.moveInDate) },
              { label: 'Move-out', value: b.moveOutDate ? formatDate(b.moveOutDate) : 'Open-ended' }, { label: 'Monthly rent', value: formatMoney(b.monthlyRent) },
              { label: 'Deposit', value: formatMoney(b.deposit) }, { label: 'Amount to secure', value: formatMoney(b.bookingAmount) },
              { label: 'Source', value: b.source.toLowerCase().replace('_', '-') }, { label: 'Lead', value: b.leadId ? <Link className="text-brand-700 hover:underline" to={`/admin/sales/${b.leadId}`}>View lead</Link> : '—' },
              { label: 'Special requests', value: b.specialRequests || '—' }, { label: 'Onboarding', value: ob ? <Link className="text-brand-700 hover:underline" to={`/admin/onboarding/${ob.id}`}>{ob.code}</Link> : 'Starts when confirmed' },
            ]} />
            {can('bookings:write') && active && (
              <form className="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center" onSubmit={(e) => { e.preventDefault(); if (moveOut) setMoveOutDate.mutate(moveOut); }}>
                <label htmlFor="mo" className="text-sm font-medium">Set move-out date</label>
                <Input id="mo" type="date" className="sm:w-44" min={b.moveInDate} value={moveOut} onChange={(e) => setMoveOut(e.target.value)} />
                <Button size="sm" variant="secondary" type="submit" disabled={!moveOut} loading={setMoveOutDate.isPending}>Save</Button>
              </form>
            )}
          </CardContent></Card>
          {can('payments:read') && (
            <Card><CardHeader><CardTitle>Payments</CardTitle><Button asChild size="sm" variant="ghost"><Link to={`/admin/payments?q=${b.bookingNumber}`}>Open in Payments</Link></Button></CardHeader><CardContent>
              {!payments.data?.content.length ? <p className="text-sm text-muted">No payments yet. The resident pays from their portal, or Finance records a payment.</p> : (
                <ul className="divide-y divide-line">{payments.data.content.map((p) => (
                  <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div><p className="text-sm font-medium">{PAYMENT_TYPE_LABELS[p.type]} · {formatMoney(p.amount)}</p><p className="text-xs text-muted">{p.paymentNumber}{p.gatewayReference && ` · ref ${p.gatewayReference}`}{p.verification && ` · verified by ${p.verification.verifiedBy ?? 'gateway'}`}</p></div>
                    <span className="flex items-center gap-2">{p.simulated && <SimulatedBadge />}<StatusBadge status={p.status} label={PAYMENT_STATUS_LABELS[p.status]} /><VerifyPaymentButton payment={p} /></span>
                  </li>
                ))}</ul>
              )}
            </CardContent></Card>
          )}
          <Card><CardHeader><CardTitle>Activity</CardTitle></CardHeader><CardContent><ActivityTimeline items={b.activities} /></CardContent></Card>
        </div>
        <Card className="h-fit"><CardHeader><CardTitle>Confirmation checks</CardTitle></CardHeader><CardContent>
          <ul className="space-y-4">
            <Check ok label="Request received" detail={formatDateTime(b.createdAt)} />
            {b.partnerAcknowledgement !== 'NOT_REQUIRED' && <Check ok={b.partnerAcknowledgement === 'ACKNOWLEDGED'} label="Partner acknowledgement" detail={<StatusBadge status={b.partnerAcknowledgement} />} />}
            <Check ok={b.availabilityConfirmed} label="Availability confirmed" detail={b.partnerAcknowledgement === 'NOT_REQUIRED' ? 'Within inventory: confirmed when a conflict-free bed is allocated' : undefined} />
            <Check ok={b.paymentStatus === 'VERIFIED'} label="Payment verified" detail={<StatusBadge status={b.paymentStatus} label={PAYMENT_STATUS_LABELS[b.paymentStatus]} />} />
            <Check ok={['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(b.status)} label="Booking confirmed" detail="Automatic once both checks pass" />
            <Check ok={['CHECKED_IN', 'COMPLETED'].includes(b.status)} label="Checked in" detail="Recorded in Customer Onboarding" />
          </ul>
        </CardContent></Card>
      </div>
      {allocOpen && <AllocateDialog b={b} open={allocOpen} onOpenChange={setAllocOpen} />}
    </div>
  );
}
