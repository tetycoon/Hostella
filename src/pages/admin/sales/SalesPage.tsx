import { zodResolver } from '@hookform/resolvers/zod';
import { KanbanSquare, List, Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import type { z } from 'zod';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { Field } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { StageBoard, type BoardItem } from '@/components/common/Process';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { NativeSelect, Textarea } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { labelOptions, LEAD_SOURCE_LABELS } from '@/config/catalog';
import { LeadFields, toLeadInput } from '@/features/sales/leadForm';
import { salesProcess, stageLabel } from '@/config/processes';
import { useAuth } from '@/features/auth/AuthProvider';
import { OUTCOME_LABELS } from '@/features/pipeline/PipelineControls';
import { useLeads } from '@/features/sales/queries';
import { useAction } from '@/hooks/useMutationToast';
import { useUrlState } from '@/hooks/useUrlState';
import { leadSchema, type LeadForm } from '@/schemas/admin';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Lead, LeadSource, PipelineOutcome, SalesStage } from '@/types';
import { formatDate, formatMoney, formatRelative } from '@/utils/format';

function NewLeadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors }, reset } = useForm<z.input<typeof leadSchema>, unknown, LeadForm>({ resolver: zodResolver(leadSchema), defaultValues: { source: 'WALK_IN', segment: 'B2C' } });
  const create = useAction((v: LeadForm) => api.sales.create(toLeadInput(v)), { success: 'Lead created', invalidate: [qk.leads], onSuccess: (l) => { reset(); onOpenChange(false); navigate(`/admin/sales/${l.id}`); } });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>New lead</DialogTitle></DialogHeader>
        <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={handleSubmit((v) => create.mutate(v))}>
          <LeadFields register={register} errors={errors} />
          <Field id="ld-note" label="Note" className="sm:col-span-2"><Textarea id="ld-note" rows={2} {...register('note')} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={create.isPending}>Create lead</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const DEFAULTS = { view: 'board', q: '', stage: '', outcome: 'OPEN', source: '', sort: 'updatedAt,desc' };

export default function SalesPage() {
  const { can } = useAuth();
  const [f, set, page] = useUrlState(DEFAULTS);
  const [open, setOpen] = useState(false);
  const board = f.view === 'board';
  const { data, isLoading, error, refetch } = useLeads({ q: f.q || undefined, stage: (f.stage || undefined) as SalesStage | undefined, outcome: (f.outcome || undefined) as PipelineOutcome | undefined, source: (f.source || undefined) as LeadSource | undefined, sort: f.sort, page: board ? 0 : page, size: board ? 300 : 20 });
  const rows = data?.content ?? [];
  const groups = Object.fromEntries(salesProcess.stages.map((s) => [s.key, [] as BoardItem[]])) as Record<SalesStage, BoardItem[]>;
  rows.forEach((l) => groups[l.stage].push({ id: l.id, link: `/admin/sales/${l.id}`, title: l.name, subtitle: [l.requirements.preferredLocality, l.requirements.budgetMax && `≤ ${formatMoney(l.requirements.budgetMax)}`].filter(Boolean).join(' · ') || LEAD_SOURCE_LABELS[l.source],
    meta: <><Badge>{LEAD_SOURCE_LABELS[l.source]}</Badge>{l.assignedTo && <Badge tone="navy">{l.assignedTo.name.split(' ')[0]}</Badge>}{l.followUps.some((x) => !x.done) && <Badge tone="warning">Follow-up</Badge>}</> }));

  const columns: Column<Lead>[] = [
    { key: 'n', header: 'Lead', primary: true, sortKey: 'name', cell: (l) => <div><p className="font-medium">{l.name}</p><p className="text-xs text-muted">{l.code} · {l.phone}</p></div> },
    { key: 'src', header: 'Source', cell: (l) => LEAD_SOURCE_LABELS[l.source] },
    { key: 'req', header: 'Requirement', hideOnMobile: true, cell: (l) => [l.requirements.preferredLocality ?? l.requirements.preferredCity, l.requirements.budgetMax && `≤ ${formatMoney(l.requirements.budgetMax)}`, l.requirements.moveInDate && formatDate(l.requirements.moveInDate)].filter(Boolean).join(' · ') || '—' },
    { key: 'st', header: 'Stage', cell: (l) => <Badge tone="navy">{stageLabel(salesProcess, l.stage)}</Badge> },
    { key: 'o', header: 'Outcome', cell: (l) => <StatusBadge status={l.outcome} label={OUTCOME_LABELS[l.outcome]} /> },
    { key: 'a', header: 'Owner', hideOnMobile: true, cell: (l) => l.assignedTo?.name ?? '—' },
    { key: 'u', header: 'Updated', sortKey: 'updatedAt', hideOnMobile: true, cell: (l) => formatRelative(l.updatedAt) },
  ];

  return (
    <div>
      <PageHeader title="Sales CRM" description="Acquire customers: Lead → Qualify → Match → Present → Visit → Follow-up → Booking → Payment → Confirmation." actions={<>
        <ExportMenu filename="leads" rows={rows} columns={[{ key: 'c', label: 'Code', value: (l) => l.code }, { key: 'n', label: 'Name', value: (l) => l.name }, { key: 'p', label: 'Phone', value: (l) => l.phone }, { key: 's', label: 'Source', value: (l) => LEAD_SOURCE_LABELS[l.source] }, { key: 'st', label: 'Stage', value: (l) => stageLabel(salesProcess, l.stage) }, { key: 'o', label: 'Outcome', value: (l) => l.outcome }, { key: 'a', label: 'Owner', value: (l) => l.assignedTo?.name }, { key: 'cr', label: 'Created', value: (l) => l.createdAt.slice(0, 10) }]} />
        {can('sales:write') && <Button onClick={() => setOpen(true)}><Plus /> New lead</Button>}
      </>} />
      <Toolbar right={<Tabs value={f.view} onValueChange={(view) => set({ view })}><TabsList className="mb-0"><TabsTrigger value="board"><KanbanSquare className="size-4" /> Kanban</TabsTrigger><TabsTrigger value="table"><List className="size-4" /> Table</TabsTrigger></TabsList></Tabs>}>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search name, phone, code" className="w-full sm:w-64" />
        <NativeSelect aria-label="Outcome" className="sm:w-36" value={f.outcome} onChange={(e) => set({ outcome: e.target.value })} placeholder="All outcomes" options={Object.entries(OUTCOME_LABELS).map(([value, label]) => ({ value, label }))} />
        <NativeSelect aria-label="Source" className="sm:w-40" value={f.source} onChange={(e) => set({ source: e.target.value })} placeholder="All sources" options={labelOptions(LEAD_SOURCE_LABELS)} />
        {!board && <NativeSelect aria-label="Stage" className="sm:w-44" value={f.stage} onChange={(e) => set({ stage: e.target.value })} placeholder="All stages" options={salesProcess.stages.map((s) => ({ value: s.key, label: s.label }))} />}
      </Toolbar>
      {board ? (isLoading ? <TableSkeleton /> : error ? <ErrorState error={error} onRetry={() => refetch()} /> : <StageBoard process={salesProcess} groups={groups} />) : (
        <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(l) => l.id} rowLink={(l) => `/admin/sales/${l.id}`} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No leads' }} />
      )}
      <NewLeadDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
