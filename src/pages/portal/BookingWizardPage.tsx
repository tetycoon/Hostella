import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Clock, CreditCard, FlaskConical, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { Field, fieldA11y } from '@/components/common/Form';
import { KeyValue, PropertyImage } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, PageSkeleton, SimulatedBadge } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Steps } from '@/components/common/Steps';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { BOOKING_STATUS_LABELS, PAYMENT_METHOD_LABELS, ROOM_TIER_LABELS, SHARING_LABELS, labelOptions } from '@/config/catalog';
import { env } from '@/config/env';
import { useMe } from '@/features/customers/queries';
import { BedMap, CategoryBadge } from '@/features/properties/components';
import { useAvailability, useProperties, useProperty } from '@/features/properties/queries';
import { errorMessage } from '@/hooks/useMutationToast';
import { customerDetailsSchema, type CustomerDetailsForm } from '@/schemas/portal';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Bed, Booking, BookingQuote, Payment, PaymentMethod, Room } from '@/types';
import { formatDate, formatMoney, toInputDate } from '@/utils/format';

const STEPS = ['Property', 'Room & bed', 'Your details', 'Move-in date', 'Review', 'Payment', 'Confirmation'];

interface WizardState {
  propertySlug?: string;
  room?: Room;
  bed?: Bed;
  details?: CustomerDetailsForm;
  moveInDate: string;
  quote?: BookingQuote;
  booking?: Booking;
  payment?: Payment;
}

function StepNav({ onBack, onNext, nextLabel = 'Continue', nextDisabled, loading }: { onBack?: () => void; onNext?: () => void; nextLabel?: string; nextDisabled?: boolean; loading?: boolean }) {
  return (
    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-between">
      {onBack ? <Button variant="secondary" onClick={onBack}><ArrowLeft /> Back</Button> : <span />}
      {onNext && <Button onClick={onNext} disabled={nextDisabled} loading={loading}>{nextLabel} <ArrowRight /></Button>}
    </div>
  );
}

/* Step 1 */
function SelectProperty({ selected, onSelect }: { selected?: string; onSelect: (slug: string) => void }) {
  const [q, setQ] = useState('');
  const { data, isLoading, error, refetch } = useProperties({ salesReadyOnly: true, availableOnly: true, q: q || undefined, size: 50 });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div>
      <div className="relative mb-4 max-w-sm"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search properties" className="pl-9" aria-label="Search properties" /></div>
      {isLoading ? <PageSkeleton /> : !data?.content.length ? <EmptyState title="No properties with available beds" description="Try another search or contact us." /> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.content.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onSelect(p.slug)} aria-pressed={selected === p.slug} className={`flex w-full cursor-pointer gap-3 rounded-2xl border bg-white p-3 text-left transition hover:shadow-card ${selected === p.slug ? 'border-brand-600 ring-4 ring-brand-100' : 'border-line'}`}>
                <PropertyImage src={p.images[0]?.url} alt="" className="size-20 shrink-0 rounded-xl" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-navy-900">{p.name}</span>
                  <span className="block text-xs text-muted">{p.address.locality}, {p.address.city}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-2"><CategoryBadge category={p.category} /><span className="text-xs text-muted">from <b className="text-navy-900">{formatMoney(p.startingPrice)}</b></span></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* Step 3 */
function DetailsForm({ initial, onSubmit, onBack }: { initial?: CustomerDetailsForm; onSubmit: (v: CustomerDetailsForm) => void; onBack: () => void }) {
  const me = useMe();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CustomerDetailsForm>({ resolver: zodResolver(customerDetailsSchema), defaultValues: initial });
  useEffect(() => {
    if (initial || !me.data) return;
    const c = me.data;
    reset({ firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, occupation: c.occupation, organisation: c.organisation ?? '', emergencyContactName: c.emergencyContactName ?? '', emergencyContactPhone: c.emergencyContactPhone ?? '' });
  }, [me.data, initial, reset]);
  const e = errors;
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="d-fn" label="First name" required error={e.firstName?.message}><Input {...register('firstName')} {...fieldA11y('d-fn', e.firstName?.message)} autoComplete="given-name" /></Field>
        <Field id="d-ln" label="Last name" required error={e.lastName?.message}><Input {...register('lastName')} {...fieldA11y('d-ln', e.lastName?.message)} autoComplete="family-name" /></Field>
        <Field id="d-em" label="Email" required error={e.email?.message} hint="From your account"><Input {...register('email')} {...fieldA11y('d-em', e.email?.message)} readOnly className="bg-surface" /></Field>
        <Field id="d-ph" label="Mobile" required error={e.phone?.message}><Input {...register('phone')} {...fieldA11y('d-ph', e.phone?.message)} type="tel" autoComplete="tel" /></Field>
        <Field id="d-oc" label="Occupation" required error={e.occupation?.message}><NativeSelect {...register('occupation')} id="d-oc" options={[{ value: 'STUDENT', label: 'Student' }, { value: 'PROFESSIONAL', label: 'Working professional' }, { value: 'OTHER', label: 'Other' }]} /></Field>
        <Field id="d-org" label="College / company" error={e.organisation?.message}><Input {...register('organisation')} id="d-org" /></Field>
        <Field id="d-ecn" label="Emergency contact name" required error={e.emergencyContactName?.message}><Input {...register('emergencyContactName')} {...fieldA11y('d-ecn', e.emergencyContactName?.message)} /></Field>
        <Field id="d-ecp" label="Emergency contact phone" required error={e.emergencyContactPhone?.message}><Input {...register('emergencyContactPhone')} {...fieldA11y('d-ecp', e.emergencyContactPhone?.message)} type="tel" /></Field>
        <Field id="d-sr" label="Special requests" className="sm:col-span-2"><Textarea {...register('specialRequests')} id="d-sr" rows={2} placeholder="E.g. lower bunk, quiet floor" /></Field>
      </div>
      <p className="mt-3 text-xs text-muted">ID documents are collected securely after booking, in your Documents section.</p>
      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-between">
        <Button variant="secondary" onClick={onBack}><ArrowLeft /> Back</Button>
        <Button type="submit">Continue <ArrowRight /></Button>
      </div>
    </form>
  );
}

export default function BookingWizardPage() {
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const [step, setStep] = useState(params.get('property') ? 1 : 0);
  const [s, setS] = useState<WizardState>({ propertySlug: params.get('property') ?? undefined, moveInDate: params.get('moveInDate') ?? toInputDate(new Date(Date.now() + 7 * 864e5)) });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('UPI');

  const property = useProperty(s.propertySlug);
  const availability = useAvailability(property.data?.id, s.moveInDate);
  const go = (n: number) => { setErr(null); setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  /** Step 4 → 5: ask the backend whether the bed is still free and what it costs. */
  const checkQuote = async () => {
    if (!property.data || !s.room || !s.bed) return;
    setBusy(true); setErr(null);
    try {
      const quote = await api.bookings.quote({ propertyId: property.data.id, roomId: s.room.id, bedId: s.bed.id, moveInDate: s.moveInDate });
      setS((x) => ({ ...x, quote }));
      if (!quote.available) setErr('This bed is not available from the selected date. Choose another date or go back and pick a different bed.');
      else go(4);
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  /** Step 6: create the booking request (idempotent within this wizard), then start payment. */
  const startPayment = async () => {
    if (!property.data || !s.room || !s.bed || !s.details) return;
    setBusy(true); setErr(null);
    try {
      let booking = s.booking;
      if (!booking) {
        const { specialRequests, ...customer } = s.details;
        booking = await api.bookings.create({ propertyId: property.data.id, roomId: s.room.id, bedId: s.bed.id, moveInDate: s.moveInDate, customer, specialRequests, source: 'WEBSITE' });
        setS((x) => ({ ...x, booking }));
        qc.invalidateQueries({ queryKey: qk.bookings });
      }
      const init = await api.payments.initiate(booking.id, method);
      if (init.checkoutUrl) { window.location.assign(init.checkoutUrl); return; } // real gateway redirect
      const payment = await api.payments.get(init.paymentId);
      setS((x) => ({ ...x, payment }));
    } catch (e) {
      setErr(errorMessage(e));
      if (e instanceof Error && /overlapping|just booked/i.test(e.message)) setS((x) => ({ ...x, bed: undefined, quote: undefined }));
    } finally { setBusy(false); }
  };

  const simulate = async (outcome: 'COMPLETED' | 'FAILED') => {
    if (!s.payment || !s.booking) return;
    setBusy(true); setErr(null);
    try {
      const payment = await api.payments.simulateGatewayCompletion(s.payment.id, outcome);
      const booking = await api.bookings.get(s.booking.id);
      setS((x) => ({ ...x, payment, booking }));
      qc.invalidateQueries({ queryKey: qk.bookings });
      qc.invalidateQueries({ queryKey: qk.payments });
      if (outcome === 'COMPLETED') go(6); else setErr('The (simulated) payment failed. You can try again.');
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  const p = property.data;
  return (
    <div>
      <PageHeader title="Book your stay" description="Seven quick steps. Your booking is confirmed only after availability is confirmed and your payment is verified." />
      <Card className="mb-5"><CardContent className="pt-5"><Steps steps={STEPS} current={step} /></CardContent></Card>

      {p && step > 0 && step < 6 && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
          <PropertyImage src={p.images[0]?.url} alt="" className="size-14 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-semibold text-navy-900">{p.name}</p>
            <p className="text-muted">{s.room ? `Room ${s.room.roomNumber} · Bed ${s.bed?.label ?? '—'} · ${SHARING_LABELS[s.room.sharing]}` : `${p.address.locality}, ${p.address.city}`}{step >= 4 && ` · from ${formatDate(s.moveInDate)}`}</p>
          </div>
        </div>
      )}

      {err && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl bg-danger-50 p-3 text-sm text-danger-600"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{err}</div>}

      <Card><CardContent className="pt-5">
        {step === 0 && (<><h2 className="mb-4 text-lg font-bold">1. Select a property</h2><SelectProperty selected={s.propertySlug} onSelect={(slug) => setS((x) => ({ ...x, propertySlug: slug, room: undefined, bed: undefined, quote: undefined }))} /><StepNav onNext={() => go(1)} nextDisabled={!s.propertySlug} /></>)}

        {step === 1 && (
          <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-lg font-bold">2. Select a room and bed</h2>
              <label className="text-sm text-muted">Showing availability from <Input type="date" className="mt-1 h-9 w-44" min={toInputDate(new Date())} value={s.moveInDate} onChange={(e) => setS((x) => ({ ...x, moveInDate: e.target.value, bed: undefined, room: undefined }))} /></label>
            </div>
            {property.isLoading || availability.isLoading ? <PageSkeleton /> : availability.error ? <ErrorState error={availability.error} onRetry={() => availability.refetch()} /> : (
              <BedMap rooms={availability.data ?? []} selectedBedId={s.bed?.id} onSelect={(room, bed) => setS((x) => ({ ...x, room, bed, quote: undefined }))} />
            )}
            <StepNav onBack={() => go(0)} onNext={() => go(2)} nextDisabled={!s.bed} />
          </>
        )}

        {step === 2 && (<><h2 className="mb-4 text-lg font-bold">3. Your details</h2><DetailsForm initial={s.details} onBack={() => go(1)} onSubmit={(details) => { setS((x) => ({ ...x, details })); go(3); }} /></>)}

        {step === 3 && (
          <>
            <h2 className="mb-4 text-lg font-bold">4. Move-in date</h2>
            <div className="max-w-xs"><Field id="w-date" label="Planned move-in date" required><Input id="w-date" type="date" min={toInputDate(new Date())} value={s.moveInDate} onChange={(e) => setS((x) => ({ ...x, moveInDate: e.target.value, quote: undefined }))} /></Field></div>
            <p className="mt-3 text-sm text-muted">We'll check that Room {s.room?.roomNumber}, Bed {s.bed?.label} is free from this date.</p>
            <StepNav onBack={() => go(2)} onNext={checkQuote} nextLabel="Check availability" loading={busy} nextDisabled={!s.moveInDate || s.moveInDate < toInputDate(new Date())} />
          </>
        )}

        {step === 4 && s.quote && s.room && s.details && (
          <>
            <h2 className="mb-4 text-lg font-bold">5. Review your booking</h2>
            <div className="grid gap-6 lg:grid-cols-2">
              <KeyValue items={[
                { label: 'Property', value: p?.name }, { label: 'Room / bed', value: `Room ${s.room.roomNumber} · Bed ${s.bed?.label}` },
                { label: 'Room type', value: `${SHARING_LABELS[s.room.sharing]} · ${ROOM_TIER_LABELS[s.room.tier]}` }, { label: 'Move-in', value: formatDate(s.moveInDate) },
                { label: 'Resident', value: `${s.details.firstName} ${s.details.lastName}` }, { label: 'Contact', value: s.details.phone },
              ]} />
              <div className="rounded-2xl bg-surface p-4">
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt>Monthly rent (per bed)</dt><dd className="font-semibold">{formatMoney(s.quote.monthlyRent)}</dd></div>
                  <div className="flex justify-between"><dt>Refundable deposit</dt><dd className="font-semibold">{formatMoney(s.quote.deposit)}</dd></div>
                  <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">Payable now</dt><dd className="font-bold text-navy-900">{formatMoney(s.quote.bookingAmount)}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-muted">{s.quote.note}</p>
              </div>
            </div>
            <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm">
              <Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} className="mt-0.5" />
              <span>I have read the house rules and booking terms. I understand the booking is <b>confirmed only after availability is confirmed and my payment is verified</b>.</span>
            </label>
            <StepNav onBack={() => go(3)} onNext={() => go(5)} nextDisabled={!agree} nextLabel="Proceed to payment" />
          </>
        )}

        {step === 5 && s.quote && (
          <>
            <h2 className="mb-1 text-lg font-bold">6. Payment</h2>
            <p className="mb-4 text-sm text-muted">Amount: <b className="text-navy-900">{formatMoney(s.quote.bookingAmount)}</b></p>
            {!s.payment ? (
              <>
                <fieldset className="grid gap-2 sm:grid-cols-3">
                  <legend className="mb-2 text-sm font-medium">Payment method</legend>
                  {labelOptions(PAYMENT_METHOD_LABELS).filter((o) => ['UPI', 'CARD', 'NET_BANKING'].includes(o.value)).map((o) => (
                    <label key={o.value} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-medium ${method === o.value ? 'border-brand-600 bg-brand-50' : 'border-line'}`}>
                      <input type="radio" name="method" value={o.value} checked={method === o.value} onChange={() => setMethod(o.value)} className="accent-brand-600" /><CreditCard className="size-4 text-muted" />{o.label}
                    </label>
                  ))}
                </fieldset>
                <p className="mt-3 text-xs text-muted">You'll be redirected to the secure payment gateway. Hostella never sees your card or UPI PIN.</p>
                <StepNav onBack={() => go(4)} onNext={startPayment} loading={busy} nextLabel={s.booking ? 'Retry payment' : 'Create booking & pay'} />
              </>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-warning-500/50 bg-warning-50 p-5">
                <p className="flex items-center gap-2 font-semibold text-warning-600"><FlaskConical className="size-4" /> Payment gateway simulator (development only)</p>
                <p className="mt-1 text-sm text-muted">No real money moves. A successful simulation moves the payment to <b>Awaiting verification</b>. It is never marked verified here. Finance (or a real gateway webhook) verifies it.</p>
                <p className="mt-2 text-sm">Booking <b>{s.booking?.bookingNumber}</b> · Payment <b>{s.payment.paymentNumber}</b> · <StatusBadge status={s.payment.status} /></p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={() => simulate('COMPLETED')} loading={busy}>Simulate completed payment</Button>
                  <Button variant="secondary" onClick={() => simulate('FAILED')} disabled={busy}>Simulate failure</Button>
                  {s.payment.status === 'FAILED' && <Button variant="ghost" onClick={() => setS((x) => ({ ...x, payment: undefined }))}>Choose method again</Button>}
                </div>
                {!env.useMocks && <p className="mt-2 text-xs text-danger-600">Simulator unavailable outside mock mode.</p>}
              </div>
            )}
          </>
        )}

        {step === 6 && s.booking && (
          <div className="py-4 text-center">
            {s.booking.status === 'CONFIRMED' ? <CheckCircle2 className="mx-auto size-12 text-success-600" /> : <Clock className="mx-auto size-12 text-warning-500" />}
            <h2 className="mt-3 text-xl font-bold">{s.booking.status === 'CONFIRMED' ? 'Booking confirmed' : 'Booking request received'}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
              {s.booking.status === 'CONFIRMED' ? 'Your bed is secured. We will guide you through documents and move-in.' : 'Your booking is not confirmed yet. We will notify you as each check completes:'}
            </p>
            {s.booking.status !== 'CONFIRMED' && (
              <ul className="mx-auto mt-4 max-w-sm space-y-2 text-left text-sm">
                <li className="flex items-center justify-between gap-2 rounded-xl bg-surface p-3"><span>Availability</span>{s.booking.availabilityConfirmed ? <StatusBadge status="CONFIRMED" /> : <StatusBadge status="PENDING" label={s.booking.partnerAcknowledgement === 'PENDING' ? 'Awaiting partner' : 'Pending'} />}</li>
                <li className="flex items-center justify-between gap-2 rounded-xl bg-surface p-3"><span>Payment</span><span className="flex items-center gap-1.5">{s.payment?.simulated && <SimulatedBadge />}<StatusBadge status={s.booking.paymentStatus} /></span></li>
              </ul>
            )}
            <p className="mt-4 text-sm">Booking number <b>{s.booking.bookingNumber}</b> · Status: <StatusBadge status={s.booking.status} label={BOOKING_STATUS_LABELS[s.booking.status]} /></p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild><Link to={`/portal/bookings/${s.booking.id}`}>View booking</Link></Button>
              <Button asChild variant="secondary"><Link to="/portal/documents">Upload documents</Link></Button>
            </div>
          </div>
        )}
      </CardContent></Card>
    </div>
  );
}
