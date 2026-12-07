import { zodResolver } from '@hookform/resolvers/zod';
import { RefreshCcw } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Field, fieldA11y } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { useMyBookings, useRenewals } from '@/features/bookings/queries';
import { useAction } from '@/hooks/useMutationToast';
import { renewalSchema, type RenewalForm } from '@/schemas/portal';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import { formatDate, toInputDate } from '@/utils/format';

export default function RenewalsPage() {
  const bookings = useMyBookings();
  const renewals = useRenewals({ page: 0, size: 50 });
  const eligible = (bookings.data ?? []).filter((b) => b.status === 'CHECKED_IN' || b.status === 'CONFIRMED');
  const { register, handleSubmit, formState: { errors }, reset } = useForm<RenewalForm>({ resolver: zodResolver(renewalSchema), defaultValues: { bookingId: '', requestedUntil: '', note: '' } });
  const submit = useAction((v: RenewalForm) => api.bookings.requestRenewal(v.bookingId, v.requestedUntil, v.note || undefined), { success: 'Renewal request sent', invalidate: [qk.renewals], onSuccess: () => reset() });

  if (bookings.isLoading || renewals.isLoading) return <PageSkeleton />;
  const items = renewals.data?.content ?? [];
  return (
    <div>
      <PageHeader title="Renewals" description="Want to stay longer? Request an extension and our team will confirm availability and terms." />
      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="h-fit lg:col-span-2"><CardHeader><CardTitle>Request a renewal</CardTitle></CardHeader><CardContent>
          {!eligible.length ? <p className="text-sm text-muted">Renewals can be requested for a confirmed or current stay.</p> : (
            <form className="grid gap-4" noValidate onSubmit={handleSubmit((v) => submit.mutate(v))}>
              <Field id="r-b" label="Booking" error={errors.bookingId?.message} required>
                <NativeSelect {...register('bookingId')} {...fieldA11y('r-b', errors.bookingId?.message)} placeholder="Choose a booking" options={eligible.map((b) => ({ value: b.id, label: `${b.propertyName} · ${b.bookingNumber}` }))} />
              </Field>
              <Field id="r-u" label="Extend until" error={errors.requestedUntil?.message} required><Input type="date" min={toInputDate(new Date())} {...register('requestedUntil')} {...fieldA11y('r-u', errors.requestedUntil?.message)} /></Field>
              <Field id="r-n" label="Note" hint="Optional"><Textarea id="r-n" rows={3} maxLength={500} {...register('note')} /></Field>
              <p className="text-xs text-muted">Renewal rent and terms are confirmed by Hostella when your request is reviewed.</p>
              <Button type="submit" loading={submit.isPending}>Send request</Button>
            </form>
          )}
        </CardContent></Card>
        <div className="lg:col-span-3">
          {!items.length ? <EmptyState icon={<RefreshCcw />} title="No renewal requests" /> : (
            <ul className="grid gap-3">{items.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{r.propertyName}</p><StatusBadge status={r.status} /></div>
                <p className="mt-1 text-sm text-muted">{r.bookingNumber} · extend until {formatDate(r.requestedUntil)} · requested {formatDate(r.requestedAt)}</p>
                {r.note && <p className="mt-2 text-sm">“{r.note}”</p>}
                {r.decisionNote && <p className="mt-2 rounded-xl bg-surface p-2.5 text-sm"><b>Hostella:</b> {r.decisionNote}</p>}
              </li>
            ))}</ul>
          )}
        </div>
      </div>
    </div>
  );
}
