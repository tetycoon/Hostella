import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Field, fieldA11y, FormSection } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { useMe } from '@/features/customers/queries';
import { useAction } from '@/hooks/useMutationToast';
import { profileSchema, type ProfileForm } from '@/schemas/portal';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Customer } from '@/types';

function ProfileFormView({ me }: { me: Customer }) {
  const { register, handleSubmit, formState: { errors, isDirty }, reset } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: me.firstName, lastName: me.lastName, phone: me.phone, occupation: me.occupation, organisation: me.organisation ?? '',
      emergencyContactName: me.emergencyContactName ?? '', emergencyContactPhone: me.emergencyContactPhone ?? '',
    },
  });
  const save = useAction((v: ProfileForm) => api.customers.updateMe({ ...v, organisation: v.organisation || undefined, emergencyContactName: v.emergencyContactName || undefined, emergencyContactPhone: v.emergencyContactPhone || undefined }),
    { success: 'Profile updated', invalidate: [qk.customers], onSuccess: (c) => reset({ ...c, organisation: c.organisation ?? '', emergencyContactName: c.emergencyContactName ?? '', emergencyContactPhone: c.emergencyContactPhone ?? '' }) });
  const e = errors;
  return (
    <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
      <FormSection title="Personal details" description="Used for your bookings and receipts.">
        <Field id="p-fn" label="First name" error={e.firstName?.message} required><Input {...register('firstName')} {...fieldA11y('p-fn', e.firstName?.message)} autoComplete="given-name" /></Field>
        <Field id="p-ln" label="Last name" error={e.lastName?.message} required><Input {...register('lastName')} {...fieldA11y('p-ln', e.lastName?.message)} autoComplete="family-name" /></Field>
        <Field id="p-em" label="Email" hint="Contact support to change your login email"><Input id="p-em" value={me.email} disabled readOnly /></Field>
        <Field id="p-ph" label="Phone" error={e.phone?.message} required><Input type="tel" {...register('phone')} {...fieldA11y('p-ph', e.phone?.message)} autoComplete="tel" /></Field>
        <Field id="p-oc" label="Occupation" required><NativeSelect id="p-oc" {...register('occupation')} options={[{ value: 'STUDENT', label: 'Student' }, { value: 'PROFESSIONAL', label: 'Working professional' }, { value: 'OTHER', label: 'Other' }]} /></Field>
        <Field id="p-org" label="College / company" error={e.organisation?.message}><Input {...register('organisation')} {...fieldA11y('p-org', e.organisation?.message)} /></Field>
      </FormSection>
      <FormSection title="Emergency contact" description="Only used by the property team in an emergency.">
        <Field id="p-ecn" label="Name" error={e.emergencyContactName?.message}><Input {...register('emergencyContactName')} {...fieldA11y('p-ecn', e.emergencyContactName?.message)} /></Field>
        <Field id="p-ecp" label="Phone" error={e.emergencyContactPhone?.message}><Input type="tel" {...register('emergencyContactPhone')} {...fieldA11y('p-ecp', e.emergencyContactPhone?.message)} /></Field>
      </FormSection>
      <div className="flex justify-end gap-2 pt-4"><Button type="button" variant="secondary" disabled={!isDirty} onClick={() => reset()}>Discard</Button><Button type="submit" disabled={!isDirty} loading={save.isPending}>Save changes</Button></div>
    </form>
  );
}

export default function ProfilePage() {
  const { data, isLoading, error, refetch } = useMe();
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div>
      <PageHeader title="My profile" />
      <Card><CardContent className="pt-6"><ProfileFormView me={data} /></CardContent></Card>
      <p className="mt-4 text-xs text-muted">Password changes and account deletion are handled through Hostella's authentication service once it is connected.</p>
    </div>
  );
}
