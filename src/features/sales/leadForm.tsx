import type { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Field, fieldA11y } from '@/components/common/Form';
import { Input, NativeSelect } from '@/components/ui/input';
import { GENDER_LABELS, labelOptions, LEAD_SOURCE_LABELS, SHARING_LABELS } from '@/config/catalog';
import type { leadSchema, LeadForm } from '@/schemas/admin';
import type { LeadInput } from '@/services/contracts';
import type { GenderPolicy, Lead } from '@/types';

export function leadToForm(l: Lead): z.input<typeof leadSchema> {
  const r = l.requirements;
  return { name: l.name, phone: l.phone, email: l.email ?? '', source: l.source, segment: l.segment, organisation: l.organisation ?? '', occupation: r.occupation ?? '',
    preferredCity: r.preferredCity ?? '', preferredLocality: r.preferredLocality ?? '', budgetMin: r.budgetMin ?? '', budgetMax: r.budgetMax ?? '', moveInDate: r.moveInDate ?? '',
    sharing: r.sharing ? String(r.sharing) : '', genderPreference: r.genderPreference ?? '', preferences: r.preferences ?? '' };
}

export function toLeadInput(v: LeadForm): LeadInput {
  return {
    name: v.name, phone: v.phone, email: v.email || undefined, source: v.source, segment: v.segment, organisation: v.organisation || undefined, note: v.note || undefined,
    requirements: {
      budgetMin: v.budgetMin, budgetMax: v.budgetMax, preferredCity: v.preferredCity || undefined, preferredLocality: v.preferredLocality || undefined,
      moveInDate: v.moveInDate || undefined, sharing: v.sharing ? Number(v.sharing) : undefined, genderPreference: (v.genderPreference || undefined) as GenderPolicy | undefined,
      occupation: v.occupation || undefined, preferences: v.preferences || undefined,
    },
  };
}

export function LeadFields({ register, errors }: { register: ReturnType<typeof useForm<z.input<typeof leadSchema>, unknown, LeadForm>>['register']; errors: Partial<Record<keyof LeadForm, { message?: string }>> }) {
  const e = errors;
  return (
    <>
      <Field id="ld-n" label="Name" error={e.name?.message} required><Input {...register('name')} {...fieldA11y('ld-n', e.name?.message)} /></Field>
      <Field id="ld-p" label="Phone" error={e.phone?.message} required><Input type="tel" {...register('phone')} {...fieldA11y('ld-p', e.phone?.message)} /></Field>
      <Field id="ld-e" label="Email" error={e.email?.message}><Input type="email" {...register('email')} {...fieldA11y('ld-e', e.email?.message)} /></Field>
      <Field id="ld-s" label="Source" required><NativeSelect id="ld-s" {...register('source')} options={labelOptions(LEAD_SOURCE_LABELS)} /></Field>
      <Field id="ld-seg" label="Segment" required hint="B2B handling is a pending decision (PD-12)"><NativeSelect id="ld-seg" {...register('segment')} options={[{ value: 'B2C', label: 'Individual (B2C)' }, { value: 'B2B', label: 'Organisation (B2B)' }]} /></Field>
      <Field id="ld-org" label="College / company"><Input id="ld-org" {...register('organisation')} /></Field>
      <Field id="ld-oc" label="Occupation"><NativeSelect id="ld-oc" {...register('occupation')} placeholder="Not captured" options={[{ value: 'STUDENT', label: 'Student' }, { value: 'PROFESSIONAL', label: 'Working professional' }, { value: 'OTHER', label: 'Other' }]} /></Field>
      <Field id="ld-city" label="Preferred city"><Input id="ld-city" {...register('preferredCity')} /></Field>
      <Field id="ld-loc" label="Preferred locality"><Input id="ld-loc" {...register('preferredLocality')} /></Field>
      <Field id="ld-bmin" label="Budget from (₹/month)" error={e.budgetMin?.message}><Input type="number" min={0} step={500} {...register('budgetMin')} {...fieldA11y('ld-bmin', e.budgetMin?.message)} /></Field>
      <Field id="ld-bmax" label="Budget up to (₹/month)" error={e.budgetMax?.message}><Input type="number" min={0} step={500} {...register('budgetMax')} {...fieldA11y('ld-bmax', e.budgetMax?.message)} /></Field>
      <Field id="ld-mi" label="Move-in date"><Input id="ld-mi" type="date" {...register('moveInDate')} /></Field>
      <Field id="ld-sh" label="Sharing"><NativeSelect id="ld-sh" {...register('sharing')} placeholder="Any" options={[1, 2, 3].map((n) => ({ value: String(n), label: SHARING_LABELS[n]! }))} /></Field>
      <Field id="ld-g" label="Gender preference"><NativeSelect id="ld-g" {...register('genderPreference')} placeholder="Not specified" options={labelOptions(GENDER_LABELS).filter((o) => o.value !== 'NOT_SPECIFIED')} /></Field>
      <Field id="ld-pref" label="Other preferences" className="sm:col-span-2"><Input id="ld-pref" {...register('preferences')} placeholder="e.g. near metro, vegetarian meals" /></Field>
    </>
  );
}

