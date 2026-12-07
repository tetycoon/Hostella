import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { Field, fieldA11y, FormSection } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { BedMap } from '@/features/properties/components';
import { useAvailability, useProperties } from '@/features/properties/queries';
import { useLead } from '@/features/sales/queries';
import { useAction } from '@/hooks/useMutationToast';
import { customerDetailsSchema, type CustomerDetailsForm } from '@/schemas/portal';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Bed, BookingSource, Room } from '@/types';
import { formatMoney, toInputDate } from '@/utils/format';

export default function BookingCreatePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const leadId = params.get('leadId') ?? undefined;
  const lead = useLead(leadId);
  const props = useProperties({ status: 'ACTIVE', size: 100, sort: 'name,asc' });
  const [propertyId, setPropertyId] = useState('');
  const [moveInDate, setMoveInDate] = useState(toInputDate(new Date()));
  const [sel, setSel] = useState<{ room: Room; bed: Bed } | null>(null);
  const [source, setSource] = useState<BookingSource>(leadId ? 'SALES' : 'WALK_IN');
  const rooms = useAvailability(propertyId || undefined, moveInDate);
  const quote = useQuery({ queryKey: ['quote', propertyId, sel?.bed.id, moveInDate], queryFn: () => api.bookings.quote({ propertyId, roomId: sel!.room.id, bedId: sel!.bed.id, moveInDate }), enabled: !!sel });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CustomerDetailsForm>({ resolver: zodResolver(customerDetailsSchema), defaultValues: { occupation: 'STUDENT' } });
  useEffect(() => {
    const l = lead.data;
    if (!l) return;
    const [firstName, ...rest] = l.name.split(' ');
    reset({ firstName, lastName: rest.join(' '), email: l.email ?? '', phone: l.phone, occupation: l.requirements.occupation ?? 'STUDENT', organisation: l.organisation ?? '', emergencyContactName: '', emergencyContactPhone: '' });
    if (l.requirements.moveInDate && l.requirements.moveInDate >= toInputDate(new Date())) setMoveInDate(l.requirements.moveInDate);
    const preferred = l.presentedPropertyIds[0] ?? l.matchedPropertyIds[0];
    if (preferred) setPropertyId(preferred);
  }, [lead.data, reset]);

  const create = useAction((v: CustomerDetailsForm) => {
    const { specialRequests, ...customer } = v;
    return api.bookings.create({ propertyId, roomId: sel!.room.id, bedId: sel!.bed.id, moveInDate, customer: { ...customer, organisation: customer.organisation || undefined }, specialRequests: specialRequests || undefined, source, leadId });
  }, { success: (b) => `Booking ${b.bookingNumber} created`, invalidate: [qk.bookings, qk.leads, qk.properties], onSuccess: (b) => navigate(`/admin/bookings/${b.id}`) });

  const e = errors;
  return (
    <div>
      <PageHeader back={{ to: leadId ? `/admin/sales/${leadId}` : '/admin/bookings', label: leadId ? 'Lead' : 'Bookings' }} title="New booking" description={lead.data ? `For lead ${lead.data.code} · ${lead.data.name}` : 'Walk-in or sales-assisted booking.'} />
      <form noValidate onSubmit={handleSubmit((v) => create.mutate(v))}>
        <Card><CardContent className="pt-6">
          <FormSection title="Stay" description="Pick the property, move-in date and a free bed. Overlapping beds are rejected by the server.">
            <Field id="bc-prop" label="Property" required><NativeSelect id="bc-prop" value={propertyId} onChange={(ev) => { setPropertyId(ev.target.value); setSel(null); }} placeholder="Choose property" options={(props.data?.content ?? []).map((p) => ({ value: p.id, label: `${p.name}${p.salesReady ? '' : ' (not sales-ready)'}` }))} /></Field>
            <Field id="bc-date" label="Move-in date" required><Input id="bc-date" type="date" min={toInputDate(new Date())} value={moveInDate} onChange={(ev) => { setMoveInDate(ev.target.value); setSel(null); }} /></Field>
            <Field id="bc-src" label="Source" required><NativeSelect id="bc-src" value={source} onChange={(ev) => setSource(ev.target.value as BookingSource)} options={[{ value: 'SALES', label: 'Sales' }, { value: 'WALK_IN', label: 'Walk-in' }, { value: 'WEBSITE', label: 'Website (assisted)' }]} /></Field>
            <div className="sm:col-span-2">
              {!propertyId ? <p className="text-sm text-muted">Choose a property to see beds.</p> : rooms.isLoading ? <p className="text-sm text-muted">Loading beds…</p> : rooms.data && <BedMap rooms={rooms.data} selectedBedId={sel?.bed.id} onSelect={(room, bed) => setSel({ room, bed })} />}
            </div>
            {sel && (
              <div className="rounded-xl border border-line bg-surface p-3 text-sm sm:col-span-2">
                <p className="font-semibold">Room {sel.room.roomNumber} · Bed {sel.bed.label}</p>
                {quote.isLoading ? <p className="text-muted">Getting quote…</p> : quote.data && (
                  <p className="text-muted">Rent {formatMoney(quote.data.monthlyRent)}/month · deposit {formatMoney(quote.data.deposit)} · amount to secure {formatMoney(quote.data.bookingAmount)}{!quote.data.available && <b className="text-danger-600"> · not available on this date</b>}<span className="block text-xs">{quote.data.note}</span></p>
                )}
              </div>
            )}
          </FormSection>
          <FormSection title="Resident" description="An existing resident with the same email is reused.">
            <Field id="bc-fn" label="First name" error={e.firstName?.message} required><Input {...register('firstName')} {...fieldA11y('bc-fn', e.firstName?.message)} /></Field>
            <Field id="bc-ln" label="Last name" error={e.lastName?.message} required><Input {...register('lastName')} {...fieldA11y('bc-ln', e.lastName?.message)} /></Field>
            <Field id="bc-em" label="Email" error={e.email?.message} required><Input type="email" {...register('email')} {...fieldA11y('bc-em', e.email?.message)} /></Field>
            <Field id="bc-ph" label="Phone" error={e.phone?.message} required><Input type="tel" {...register('phone')} {...fieldA11y('bc-ph', e.phone?.message)} /></Field>
            <Field id="bc-oc" label="Occupation" required><NativeSelect id="bc-oc" {...register('occupation')} options={[{ value: 'STUDENT', label: 'Student' }, { value: 'PROFESSIONAL', label: 'Working professional' }, { value: 'OTHER', label: 'Other' }]} /></Field>
            <Field id="bc-org" label="College / company"><Input id="bc-org" {...register('organisation')} /></Field>
            <Field id="bc-ecn" label="Emergency contact" error={e.emergencyContactName?.message} required><Input {...register('emergencyContactName')} {...fieldA11y('bc-ecn', e.emergencyContactName?.message)} /></Field>
            <Field id="bc-ecp" label="Emergency phone" error={e.emergencyContactPhone?.message} required><Input type="tel" {...register('emergencyContactPhone')} {...fieldA11y('bc-ecp', e.emergencyContactPhone?.message)} /></Field>
            <Field id="bc-sr" label="Special requests" className="sm:col-span-2"><Textarea id="bc-sr" rows={2} {...register('specialRequests')} /></Field>
          </FormSection>
        </CardContent></Card>
        <div className="sticky bottom-0 z-10 mt-4 flex items-center justify-end gap-3 border-t border-line bg-surface/95 py-3 backdrop-blur">
          <p className="mr-auto hidden text-xs text-muted sm:block">The booking starts as a request. It is confirmed only once availability is confirmed and payment is verified.</p>
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" disabled={!sel || quote.data?.available === false} loading={create.isPending}>Create booking request</Button>
        </div>
      </form>
    </div>
  );
}
