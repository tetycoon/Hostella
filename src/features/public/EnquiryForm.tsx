import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Field, fieldA11y } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, Textarea } from '@/components/ui/input';
import { errorMessage } from '@/hooks/useMutationToast';
import { enquirySchema, type EnquiryForm as Form } from '@/schemas/public';
import { api } from '@/services';
import type { EnquiryType } from '@/types';
import { toInputDate } from '@/utils/format';

export function EnquiryForm({ type, propertyId, onDone }: { type: EnquiryType; propertyId?: string; onDone?: () => void }) {
  const [reference, setReference] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { type, name: '', phone: '', email: '', message: '', consent: undefined as unknown as true },
  });
  const onSubmit = handleSubmit(async (v) => {
    setServerError(null);
    try {
      const parsed = enquirySchema.parse(v);
      const r = await api.public.submitEnquiry({ ...parsed, email: parsed.email || undefined, propertyId });
      setReference(r.reference);
    } catch (e) {
      setServerError(errorMessage(e));
    }
  });

  if (reference) {
    return (
      <div className="rounded-2xl bg-success-50 p-6 text-center" role="status">
        <CheckCircle2 className="mx-auto size-10 text-success-600" />
        <p className="mt-2 font-semibold text-navy-900">{type === 'VISIT_REQUEST' ? 'Visit request received' : 'Thanks — we have your enquiry'}</p>
        <p className="mt-1 text-sm text-muted">Our team will contact you shortly{type === 'VISIT_REQUEST' ? ' to confirm the visit time' : ''}. Reference: <span className="font-semibold text-navy-900">{reference}</span></p>
        {onDone && <Button variant="secondary" className="mt-4" onClick={onDone}>Close</Button>}
      </div>
    );
  }

  const min = toInputDate(new Date());
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field id="enq-name" label="Full name" required error={errors.name?.message}><Input {...register('name')} {...fieldA11y('enq-name', errors.name?.message)} autoComplete="name" /></Field>
      <Field id="enq-phone" label="Phone" required error={errors.phone?.message}><Input {...register('phone')} {...fieldA11y('enq-phone', errors.phone?.message)} type="tel" autoComplete="tel" placeholder="+91" /></Field>
      <Field id="enq-email" label="Email" error={errors.email?.message}><Input {...register('email')} {...fieldA11y('enq-email', errors.email?.message)} type="email" autoComplete="email" /></Field>
      {type === 'VISIT_REQUEST' ? (
        <Field id="enq-visit" label="Preferred visit date" required error={errors.preferredDate?.message}><Input {...register('preferredDate')} {...fieldA11y('enq-visit', errors.preferredDate?.message)} type="date" min={min} /></Field>
      ) : (
        <Field id="enq-movein" label="Planned move-in" error={errors.moveInDate?.message}><Input {...register('moveInDate')} id="enq-movein" type="date" min={min} /></Field>
      )}
      {type !== 'CONTACT' && <Field id="enq-budget" label="Monthly budget (₹)" error={errors.budget?.message as string | undefined}><Input {...register('budget')} id="enq-budget" type="number" inputMode="numeric" min={0} step={500} /></Field>}
      <Field id="enq-msg" label={type === 'CONTACT' ? 'How can we help?' : 'Anything we should know?'} className="sm:col-span-2"><Textarea {...register('message')} id="enq-msg" rows={3} /></Field>
      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
          <Checkbox checked={watch('consent') === true} onCheckedChange={(v) => setValue('consent', (v === true) as true, { shouldValidate: true })} aria-invalid={!!errors.consent} className="mt-0.5" />
          I agree to be contacted by Hostella about my enquiry. My details are used only for this purpose.
        </label>
        {errors.consent && <p role="alert" className="mt-1 text-xs font-medium text-danger-600">{errors.consent.message}</p>}
      </div>
      {serverError && <p role="alert" className="text-sm text-danger-600 sm:col-span-2">{serverError}</p>}
      <div className="sm:col-span-2"><Button type="submit" size="lg" className="w-full sm:w-auto" loading={isSubmitting}>{type === 'VISIT_REQUEST' ? 'Request a visit' : 'Send enquiry'}</Button></div>
    </form>
  );
}
