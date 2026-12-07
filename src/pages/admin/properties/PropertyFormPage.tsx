import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import type { z } from 'zod';
import { Field, fieldA11y, FormSection } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { AMENITIES, CATEGORIES, CATEGORIES_BY_OWNERSHIP, GENDER_LABELS, labelOptions, OWNERSHIP_LABELS, PROPERTY_STATUS_LABELS } from '@/config/catalog';
import { usePartners } from '@/features/partners/queries';
import { useProperty } from '@/features/properties/queries';
import { useAction } from '@/hooks/useMutationToast';
import { propertySchema, type PropertyForm } from '@/schemas/admin';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { OwnershipType, PropertyDetail, PropertyInput } from '@/types';

const split = (s?: string) => (s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);

function toForm(p?: PropertyDetail): PropertyForm {
  return {
    name: p?.name ?? '', ownershipType: p?.ownershipType ?? 'WITHIN', category: p?.category ?? 'SELECT', status: p?.status ?? 'DRAFT',
    partnerId: p?.partnerId ?? '', managerName: p?.managerName ?? '', shortDescription: p?.shortDescription ?? '', description: p?.description ?? '',
    line1: p?.address.line1 ?? '', line2: p?.address.line2 ?? '', locality: p?.address.locality ?? '', city: p?.address.city ?? '', state: p?.address.state ?? '', pincode: p?.address.pincode ?? '',
    genderPolicy: p?.genderPolicy ?? 'NOT_SPECIFIED', amenities: p?.amenities ?? [],
    facilities: (p?.facilities ?? []).join('\n'), houseRules: (p?.houseRules ?? []).join('\n'),
    landmarks: (p?.nearbyLandmarks ?? []).map((l) => `${l.name} | ${l.distance}`).join('\n'),
    imageUrls: (p?.images ?? []).map((i) => i.url).join('\n'),
  };
}

function toInput(v: PropertyForm, existing?: PropertyDetail): PropertyInput {
  const urls = split(v.imageUrls);
  return {
    name: v.name, ownershipType: v.ownershipType, category: v.category, status: v.status,
    partnerId: v.ownershipType === 'BEYOND' ? v.partnerId : undefined, managerName: v.managerName || undefined,
    shortDescription: v.shortDescription, description: v.description,
    address: { line1: v.line1, line2: v.line2 || undefined, locality: v.locality, city: v.city, state: v.state, pincode: v.pincode, lat: existing?.address.lat, lng: existing?.address.lng },
    genderPolicy: v.genderPolicy, amenities: v.amenities, facilities: split(v.facilities), houseRules: split(v.houseRules),
    nearbyLandmarks: split(v.landmarks).map((l) => { const [name, distance] = l.split('|').map((x) => x.trim()); return { name: name ?? l, distance: distance ?? '' }; }),
    images: urls.map((url, i) => existing?.images.find((im) => im.url === url) ?? { id: `img-${i}-${url.length}`, url, isCover: i === 0 }),
  };
}

function PropertyFormView({ existing }: { existing?: PropertyDetail }) {
  const navigate = useNavigate();
  const partners = usePartners({ page: 0, size: 100 });
  const { register, handleSubmit, watch, setValue, control, formState: { errors, isDirty } } = useForm<z.input<typeof propertySchema>, unknown, PropertyForm>({ resolver: zodResolver(propertySchema), defaultValues: toForm(existing) });
  const ownership = watch('ownershipType') as OwnershipType;
  const save = useAction((v: PropertyForm) => (existing ? api.properties.update(existing.id, toInput(v, existing)) : api.properties.create(toInput(v))), {
    success: existing ? 'Property updated' : 'Property created', invalidate: [qk.properties, qk.dashboard],
    onSuccess: (p) => navigate(`/admin/properties/${p.id}`),
  });
  const e = errors;

  return (
    <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
      <Card><CardContent className="pt-6">
        <FormSection title="Classification" description="Within = Hostella-owned and operated. Beyond = partner property under a Hostella brand.">
          <Field id="pf-name" label="Property name" error={e.name?.message} required className="sm:col-span-2"><Input {...register('name')} {...fieldA11y('pf-name', e.name?.message)} /></Field>
          <Field id="pf-own" label="Ownership" required>
            <NativeSelect id="pf-own" {...register('ownershipType', { onChange: (ev) => setValue('category', CATEGORIES_BY_OWNERSHIP[ev.target.value as OwnershipType][0]!) })} options={labelOptions(OWNERSHIP_LABELS)} />
          </Field>
          <Field id="pf-cat" label="Category" error={e.category?.message} required>
            <NativeSelect {...register('category')} {...fieldA11y('pf-cat', e.category?.message)} options={CATEGORIES_BY_OWNERSHIP[ownership].map((c) => ({ value: c, label: `${CATEGORIES[c].label} · ${CATEGORIES[c].tier}` }))} />
          </Field>
          {ownership === 'BEYOND' && (
            <Field id="pf-partner" label="Partner" error={e.partnerId?.message} required>
              <NativeSelect {...register('partnerId')} {...fieldA11y('pf-partner', e.partnerId?.message)} placeholder="Choose partner" options={(partners.data?.content ?? []).map((p) => ({ value: p.id, label: `${p.displayName} (${p.code})` }))} />
            </Field>
          )}
          <Field id="pf-status" label="Status" required hint="Sales-ready is set separately once the property is listed"><NativeSelect id="pf-status" {...register('status')} options={labelOptions(PROPERTY_STATUS_LABELS)} /></Field>
          <Field id="pf-mgr" label="Property manager"><Input id="pf-mgr" {...register('managerName')} /></Field>
          <Field id="pf-gender" label="Gender policy" hint="Only where applicable"><NativeSelect id="pf-gender" {...register('genderPolicy')} options={labelOptions(GENDER_LABELS)} /></Field>
        </FormSection>
        <FormSection title="Description">
          <Field id="pf-short" label="Short description" error={e.shortDescription?.message} required className="sm:col-span-2"><Input {...register('shortDescription')} {...fieldA11y('pf-short', e.shortDescription?.message)} maxLength={200} /></Field>
          <Field id="pf-desc" label="Full description" error={e.description?.message} required className="sm:col-span-2"><Textarea rows={5} {...register('description')} {...fieldA11y('pf-desc', e.description?.message)} /></Field>
        </FormSection>
        <FormSection title="Address">
          <Field id="pf-l1" label="Address line 1" error={e.line1?.message} required className="sm:col-span-2"><Input {...register('line1')} {...fieldA11y('pf-l1', e.line1?.message)} /></Field>
          <Field id="pf-l2" label="Address line 2" className="sm:col-span-2"><Input id="pf-l2" {...register('line2')} /></Field>
          <Field id="pf-loc" label="Locality" error={e.locality?.message} required><Input {...register('locality')} {...fieldA11y('pf-loc', e.locality?.message)} /></Field>
          <Field id="pf-city" label="City" error={e.city?.message} required><Input {...register('city')} {...fieldA11y('pf-city', e.city?.message)} /></Field>
          <Field id="pf-state" label="State" error={e.state?.message} required><Input {...register('state')} {...fieldA11y('pf-state', e.state?.message)} /></Field>
          <Field id="pf-pin" label="PIN code" error={e.pincode?.message} required><Input inputMode="numeric" {...register('pincode')} {...fieldA11y('pf-pin', e.pincode?.message)} /></Field>
        </FormSection>
        <FormSection title="Amenities & rules" description="One item per line for facilities and house rules.">
          <Controller control={control} name="amenities" render={({ field }) => (
            <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-medium">Amenities</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{AMENITIES.map((a) => (
                <label key={a} className="flex cursor-pointer items-center gap-2 text-sm"><Checkbox checked={field.value?.includes(a)} onCheckedChange={(c) => field.onChange(c ? [...(field.value ?? []), a] : (field.value ?? []).filter((x) => x !== a))} />{a}</label>
              ))}</div>
            </fieldset>
          )} />
          <Field id="pf-fac" label="Facilities" className="sm:col-span-2"><Textarea id="pf-fac" rows={4} {...register('facilities')} /></Field>
          <Field id="pf-rules" label="House rules" className="sm:col-span-2"><Textarea id="pf-rules" rows={4} {...register('houseRules')} /></Field>
          <Field id="pf-lm" label="Nearby landmarks" hint="Format: Name | distance (e.g. Metro station | 600 m)" className="sm:col-span-2"><Textarea id="pf-lm" rows={3} {...register('landmarks')} /></Field>
        </FormSection>
        <FormSection title="Photos" description="Paste image links (https), one per line. The first is the cover. Direct upload needs the backend media endpoint.">
          <Field id="pf-img" label="Image links" error={e.imageUrls?.message} className="sm:col-span-2"><Textarea rows={4} {...register('imageUrls')} {...fieldA11y('pf-img', e.imageUrls?.message)} placeholder="https://…" /></Field>
        </FormSection>
      </CardContent></Card>
      <div className="sticky bottom-0 z-10 mt-4 flex justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur">
        <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
        <Button type="submit" loading={save.isPending} disabled={!!existing && !isDirty}>{existing ? 'Save changes' : 'Create property'}</Button>
      </div>
    </form>
  );
}

export default function PropertyFormPage() {
  const { id } = useParams();
  const { data, isLoading, error, refetch } = useProperty(id);
  if (id && isLoading) return <PageSkeleton />;
  if (id && (error || !data)) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div>
      <PageHeader back={{ to: id ? `/admin/properties/${id}` : '/admin/properties', label: id ? 'Property' : 'Properties' }} title={id ? `Edit ${data?.name}` : 'Add property'} description={id ? undefined : 'Rooms and beds are added after the property is created.'} />
      <PropertyFormView key={data?.id ?? 'new'} existing={data} />
    </div>
  );
}
