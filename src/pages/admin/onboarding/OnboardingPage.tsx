import { KanbanSquare, List } from 'lucide-react';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PageHeader } from '@/components/common/PageHeader';
import { StageBoard, type BoardItem } from '@/components/common/Process';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { customerOnboardingProcess, stageLabel } from '@/config/processes';
import { useOnboardingCases } from '@/features/onboarding/queries';
import { useProperties } from '@/features/properties/queries';
import { useUrlState } from '@/hooks/useUrlState';
import type { CustomerOnboardingStage, OnboardingCase } from '@/types';
import { formatDate } from '@/utils/format';

const DEFAULTS = { view: 'board', q: '', stage: '', propertyId: '', sort: 'moveInDate,asc' };

export default function OnboardingPage() {
  const [f, set, page] = useUrlState(DEFAULTS);
  const board = f.view === 'board';
  const props = useProperties({ size: 100, sort: 'name,asc' });
  const { data, isLoading, error, refetch } = useOnboardingCases({ q: f.q || undefined, stage: (f.stage || undefined) as CustomerOnboardingStage | undefined, propertyId: f.propertyId || undefined, sort: f.sort, page: board ? 0 : page, size: board ? 300 : 20 });
  const rows = data?.content ?? [];
  const kycPending = (c: OnboardingCase) => c.kycDocuments.filter((d) => d.status !== 'VERIFIED').length;
  const groups = Object.fromEntries(customerOnboardingProcess.stages.map((s) => [s.key, [] as BoardItem[]])) as Record<CustomerOnboardingStage, BoardItem[]>;
  rows.forEach((c) => groups[c.currentStage].push({ id: c.id, link: `/admin/onboarding/${c.id}`, title: c.customerName, subtitle: `${c.propertyName} · move-in ${formatDate(c.moveInDate)}`,
    meta: <>{kycPending(c) > 0 && <Badge tone="warning">{kycPending(c)} KYC pending</Badge>}{c.checkIn && <Badge tone="success">Checked in</Badge>}{c.assignedTo && <Badge>{c.assignedTo.name.split(' ')[0]}</Badge>}</> }));
  const columns: Column<OnboardingCase>[] = [
    { key: 'c', header: 'Resident', primary: true, cell: (c) => <div><p className="font-medium">{c.customerName}</p><p className="text-xs text-muted">{c.code} · {c.bookingNumber}</p></div> },
    { key: 'p', header: 'Property', cell: (c) => c.propertyName },
    { key: 'm', header: 'Move-in', sortKey: 'moveInDate', cell: (c) => formatDate(c.moveInDate) },
    { key: 's', header: 'Stage', cell: (c) => <Badge tone="navy">{stageLabel(customerOnboardingProcess, c.currentStage)}</Badge> },
    { key: 'k', header: 'KYC', cell: (c) => (kycPending(c) ? <Badge tone="warning">{kycPending(c)} pending</Badge> : <Badge tone="success">Complete</Badge>) },
    { key: 'a', header: 'Owner', hideOnMobile: true, cell: (c) => c.assignedTo?.name ?? '—' },
  ];
  return (
    <div>
      <PageHeader title="Customer Onboarding" description="From confirmed booking to a settled resident: Booking → Allocation → Payment → Documentation → Preparation → Check-in → Orientation → Review."
        actions={<ExportMenu filename="onboarding" rows={rows} columns={[{ key: 'c', label: 'Case', value: (c) => c.code }, { key: 'r', label: 'Resident', value: (c) => c.customerName }, { key: 'b', label: 'Booking', value: (c) => c.bookingNumber }, { key: 'p', label: 'Property', value: (c) => c.propertyName }, { key: 'm', label: 'Move-in', value: (c) => c.moveInDate }, { key: 's', label: 'Stage', value: (c) => stageLabel(customerOnboardingProcess, c.currentStage) }]} />} />
      <Toolbar right={<Tabs value={f.view} onValueChange={(view) => set({ view })}><TabsList className="mb-0"><TabsTrigger value="board"><KanbanSquare className="size-4" /> Board</TabsTrigger><TabsTrigger value="table"><List className="size-4" /> Table</TabsTrigger></TabsList></Tabs>}>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search resident, booking" className="w-full sm:w-64" />
        <NativeSelect aria-label="Property" className="sm:w-52" value={f.propertyId} onChange={(e) => set({ propertyId: e.target.value })} placeholder="All properties" options={(props.data?.content ?? []).map((p) => ({ value: p.id, label: p.name }))} />
        {!board && <NativeSelect aria-label="Stage" className="sm:w-44" value={f.stage} onChange={(e) => set({ stage: e.target.value })} placeholder="All stages" options={customerOnboardingProcess.stages.map((s) => ({ value: s.key, label: s.label }))} />}
      </Toolbar>
      {board ? (isLoading ? <TableSkeleton /> : error ? <ErrorState error={error} onRetry={() => refetch()} /> : <StageBoard process={customerOnboardingProcess} groups={groups} />) : (
        <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(c) => c.id} rowLink={(c) => `/admin/onboarding/${c.id}`} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No onboarding cases', description: 'Cases open automatically when a booking is confirmed.' }} />
      )}
    </div>
  );
}
