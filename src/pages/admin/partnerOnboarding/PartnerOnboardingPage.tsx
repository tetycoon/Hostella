import { zodResolver } from '@hookform/resolvers/zod';
import { KanbanSquare, List, Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import type { z } from 'zod';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { Field, fieldA11y } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { StageBoard, type BoardItem } from '@/components/common/Process';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { partnerOnboardingProcess, stageLabel } from '@/config/processes';
import { useAuth } from '@/features/auth/AuthProvider';
import { usePartnerLeads } from '@/features/partnerOnboarding/queries';
import { OUTCOME_LABELS } from '@/features/pipeline/PipelineControls';
import { useAction } from '@/hooks/useMutationToast';
import { useUrlState } from '@/hooks/useUrlState';
import { partnerLeadSchema, type PartnerLeadForm } from '@/schemas/admin';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { PartnerLead, PartnerOnboardingStage, PipelineOutcome } from '@/types';
import { formatDate, formatRelative } from '@/utils/format';

function NewPartnerLeadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors }, reset } = useForm<z.input<typeof partnerLeadSchema>, unknown, PartnerLeadForm>({ resolver: zodResolver(partnerLeadSchema), defaultValues: { source: 'Field visit', propertyType: 'PG / hostel', proposedCategory: '' } });
  const create = useAction((v: PartnerLeadForm) => api.partnerOnboarding.create({ ...v, email: v.email || undefined, proposedCategory: v.proposedCategory || undefined }), {
    success: 'Partner lead created', invalidate: [qk.partnerLeads], onSuccess: (l) => { reset(); onOpenChange(false); navigate(`/admin/partner-onboarding/${l.id}`); },
  });
  const e = errors;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>New partner lead</DialogTitle></DialogHeader>
        <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={handleSubmit((v) => create.mutate(v))}>
          <Field id="pl-bn" label="Business / property name" error={e.businessName?.message} required className="sm:col-span-2"><Input {...register('businessName')} {...fieldA11y('pl-bn', e.businessName?.message)} /></Field>
          <Field id="pl-cn" label="Contact name" error={e.contactName?.message} required><Input {...register('contactName')} {...fieldA11y('pl-cn', e.contactName?.message)} /></Field>
          <Field id="pl-ph" label="Phone" error={e.phone?.message} required><Input type="tel" {...register('phone')} {...fieldA11y('pl-ph', e.phone?.message)} /></Field>
          <Field id="pl-em" label="Email" error={e.email?.message}><Input type="email" {...register('email')} {...fieldA11y('pl-em', e.email?.message)} /></Field>
          <Field id="pl-src" label="Source" error={e.source?.message} required><Input {...register('source')} {...fieldA11y('pl-src', e.source?.message)} /></Field>
          <Field id="pl-city" label="City" error={e.city?.message} required><Input {...register('city')} {...fieldA11y('pl-city', e.city?.message)} /></Field>
          <Field id="pl-loc" label="Locality" error={e.locality?.message} required><Input {...register('locality')} {...fieldA11y('pl-loc', e.locality?.message)} /></Field>
          <Field id="pl-pt" label="Property type" error={e.propertyType?.message} required><Input {...register('propertyType')} {...fieldA11y('pl-pt', e.propertyType?.message)} /></Field>
          <Field id="pl-cat" label="Proposed category"><NativeSelect id="pl-cat" {...register('proposedCategory')} placeholder="Not decided" options={[{ value: 'CIRCLE', label: 'Hostella Circle' }, { value: 'COLLECTIVE', label: 'Hostella Collective' }]} /></Field>
          <Field id="pl-beds" label="Estimated beds" error={e.estimatedBeds?.message}><Input type="number" min={1} {...register('estimatedBeds')} {...fieldA11y('pl-beds', e.estimatedBeds?.message)} /></Field>
          <Field id="pl-notes" label="Notes" className="sm:col-span-2"><Textarea id="pl-notes" rows={3} {...register('notes')} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={create.isPending}>Create lead</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const DEFAULTS = { view: 'board', q: '', stage: '', outcome: 'OPEN', sort: 'updatedAt,desc' };

export default function PartnerOnboardingPage() {
  const { can } = useAuth();
  const [f, set, page] = useUrlState(DEFAULTS);
  const [open, setOpen] = useState(false);
  const board = f.view === 'board';
  const { data, isLoading, error, refetch } = usePartnerLeads({ q: f.q || undefined, stage: (f.stage || undefined) as PartnerOnboardingStage | undefined, outcome: (f.outcome || undefined) as PipelineOutcome | undefined, sort: f.sort, page: board ? 0 : page, size: board ? 200 : 20 });
  const rows = data?.content ?? [];

  const groups = Object.fromEntries(partnerOnboardingProcess.stages.map((s) => [s.key, [] as BoardItem[]])) as Record<PartnerOnboardingStage, BoardItem[]>;
  rows.forEach((l) => groups[l.currentStage].push({ id: l.id, link: `/admin/partner-onboarding/${l.id}`, title: l.businessName, subtitle: `${l.locality}, ${l.city}`,
    meta: <>{l.proposedCategory && <Badge tone="brand">{l.proposedCategory === 'CIRCLE' ? 'Circle' : 'Collective'}</Badge>}{l.assignedTo && <Badge>{l.assignedTo.name.split(' ')[0]}</Badge>}{l.followUpDate && <Badge tone="warning">Follow up {formatDate(l.followUpDate)}</Badge>}</> }));

  const columns: Column<PartnerLead>[] = [
    { key: 'name', header: 'Partner lead', primary: true, sortKey: 'businessName', cell: (l) => <div><p className="font-medium">{l.businessName}</p><p className="text-xs text-muted">{l.code} · {l.contactName}</p></div> },
    { key: 'loc', header: 'Location', cell: (l) => `${l.locality}, ${l.city}` },
    { key: 'stage', header: 'Stage', cell: (l) => <Badge tone="navy">{stageLabel(partnerOnboardingProcess, l.currentStage)}</Badge> },
    { key: 'outcome', header: 'Outcome', cell: (l) => <StatusBadge status={l.outcome} label={OUTCOME_LABELS[l.outcome]} /> },
    { key: 'owner', header: 'Owner', hideOnMobile: true, cell: (l) => l.assignedTo?.name ?? '—' },
    { key: 'updated', header: 'Updated', sortKey: 'updatedAt', hideOnMobile: true, cell: (l) => formatRelative(l.updatedAt) },
  ];

  return (
    <div>
      <PageHeader title="Partner Onboarding" description="Acquire supply: Identify → Connect → Qualify → Evaluate → Commercials → Agreement → Onboard → Sales-Ready." actions={<>
        <ExportMenu filename="partner-leads" rows={rows} columns={[{ key: 'code', label: 'Code', value: (l) => l.code }, { key: 'b', label: 'Business', value: (l) => l.businessName }, { key: 'c', label: 'Contact', value: (l) => l.contactName }, { key: 'city', label: 'City', value: (l) => l.city }, { key: 's', label: 'Stage', value: (l) => stageLabel(partnerOnboardingProcess, l.currentStage) }, { key: 'o', label: 'Outcome', value: (l) => l.outcome }, { key: 'a', label: 'Owner', value: (l) => l.assignedTo?.name }]} />
        {can('partnerOnboarding:write') && <Button onClick={() => setOpen(true)}><Plus /> New partner lead</Button>}
      </>} />
      <Toolbar right={<Tabs value={f.view} onValueChange={(view) => set({ view })}><TabsList className="mb-0"><TabsTrigger value="board"><KanbanSquare className="size-4" /> Board</TabsTrigger><TabsTrigger value="table"><List className="size-4" /> Table</TabsTrigger></TabsList></Tabs>}>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search partner leads" className="w-full sm:w-64" />
        <NativeSelect aria-label="Outcome" className="sm:w-36" value={f.outcome} onChange={(e) => set({ outcome: e.target.value })} placeholder="All outcomes" options={Object.entries(OUTCOME_LABELS).map(([value, label]) => ({ value, label }))} />
        {!board && <NativeSelect aria-label="Stage" className="sm:w-44" value={f.stage} onChange={(e) => set({ stage: e.target.value })} placeholder="All stages" options={partnerOnboardingProcess.stages.map((s) => ({ value: s.key, label: s.label }))} />}
      </Toolbar>
      {board ? (isLoading ? <TableSkeleton /> : error ? <ErrorState error={error} onRetry={() => refetch()} /> : <StageBoard process={partnerOnboardingProcess} groups={groups} />) : (
        <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(l) => l.id} rowLink={(l) => `/admin/partner-onboarding/${l.id}`} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No partner leads' }} />
      )}
      <NewPartnerLeadDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
