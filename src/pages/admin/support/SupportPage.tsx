import { KanbanSquare, List } from 'lucide-react';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PageHeader } from '@/components/common/PageHeader';
import { StageBoard, type BoardItem } from '@/components/common/Process';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { labelOptions, TICKET_CATEGORY_LABELS, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from '@/config/catalog';
import { customerRelationshipProcess, stageLabel } from '@/config/processes';
import { useProperties } from '@/features/properties/queries';
import { useTickets } from '@/features/support/queries';
import { useUrlState } from '@/hooks/useUrlState';
import type { CrmStage, Ticket, TicketPriority, TicketStatus } from '@/types';
import { formatRelative } from '@/utils/format';

const DEFAULTS = { view: 'table', q: '', status: '', priority: '', propertyId: '', sort: 'createdAt,desc' };

export default function SupportPage() {
  const [f, set, page] = useUrlState(DEFAULTS);
  const board = f.view === 'board';
  const props = useProperties({ size: 100, sort: 'name,asc' });
  const { data, isLoading, error, refetch } = useTickets({ q: f.q || undefined, status: (f.status || undefined) as TicketStatus | undefined, priority: (f.priority || undefined) as TicketPriority | undefined, propertyId: f.propertyId || undefined, sort: f.sort, page: board ? 0 : page, size: board ? 300 : 20 });
  const rows = data?.content ?? [];
  const groups = Object.fromEntries(customerRelationshipProcess.stages.map((s) => [s.key, [] as BoardItem[]])) as Record<CrmStage, BoardItem[]>;
  rows.forEach((t) => groups[t.stage].push({ id: t.id, link: `/admin/support/${t.id}`, title: t.subject, subtitle: `${t.customerName} · ${t.propertyName}`, meta: <><StatusBadge status={t.priority} label={TICKET_PRIORITY_LABELS[t.priority]} /><StatusBadge status={t.status} label={TICKET_STATUS_LABELS[t.status]} /></> }));
  const columns: Column<Ticket>[] = [
    { key: 't', header: 'Ticket', primary: true, sortKey: 'createdAt', cell: (t) => <div><p className="font-medium">{t.subject}</p><p className="text-xs text-muted">{t.ticketNumber} · {formatRelative(t.createdAt)}</p></div> },
    { key: 'c', header: 'Resident / property', cell: (t) => <div><p>{t.customerName}</p><p className="text-xs text-muted">{t.propertyName}{t.partnerInvolved && ' · partner'}</p></div> },
    { key: 'cat', header: 'Category', hideOnMobile: true, cell: (t) => TICKET_CATEGORY_LABELS[t.category] },
    { key: 'p', header: 'Priority', sortKey: 'priority', cell: (t) => <StatusBadge status={t.priority} label={TICKET_PRIORITY_LABELS[t.priority]} /> },
    { key: 's', header: 'Status', cell: (t) => <StatusBadge status={t.status} label={TICKET_STATUS_LABELS[t.status]} /> },
    { key: 'st', header: 'Stage', hideOnMobile: true, cell: (t) => <Badge tone="navy">{stageLabel(customerRelationshipProcess, t.stage)}</Badge> },
    { key: 'o', header: 'Owner', hideOnMobile: true, cell: (t) => t.assignedTo?.name ?? <span className="text-warning-600">Unassigned</span> },
  ];
  return (
    <div>
      <PageHeader title="Support & CRM" description="Customer relationship tickets. Statuses: Open, In Progress, Waiting, Resolved. Response-time targets are pending (PD-18)."
        actions={<ExportMenu filename="tickets" rows={rows} columns={[{ key: 'n', label: 'Ticket', value: (t) => t.ticketNumber }, { key: 's', label: 'Subject', value: (t) => t.subject }, { key: 'c', label: 'Resident', value: (t) => t.customerName }, { key: 'p', label: 'Property', value: (t) => t.propertyName }, { key: 'cat', label: 'Category', value: (t) => TICKET_CATEGORY_LABELS[t.category] }, { key: 'pr', label: 'Priority', value: (t) => t.priority }, { key: 'st', label: 'Status', value: (t) => t.status }, { key: 'o', label: 'Owner', value: (t) => t.assignedTo?.name }, { key: 'cr', label: 'Created', value: (t) => t.createdAt }, { key: 'r', label: 'Resolved', value: (t) => t.resolvedAt }, { key: 'csat', label: 'Rating', value: (t) => t.feedback?.rating }]} />} />
      <Toolbar right={<Tabs value={f.view} onValueChange={(view) => set({ view })}><TabsList className="mb-0"><TabsTrigger value="table"><List className="size-4" /> Table</TabsTrigger><TabsTrigger value="board"><KanbanSquare className="size-4" /> Stages</TabsTrigger></TabsList></Tabs>}>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search tickets" className="w-full sm:w-60" />
        <NativeSelect aria-label="Status" className="sm:w-36" value={f.status} onChange={(e) => set({ status: e.target.value })} placeholder="All statuses" options={labelOptions(TICKET_STATUS_LABELS)} />
        <NativeSelect aria-label="Priority" className="sm:w-36" value={f.priority} onChange={(e) => set({ priority: e.target.value })} placeholder="All priorities" options={labelOptions(TICKET_PRIORITY_LABELS)} />
        <NativeSelect aria-label="Property" className="sm:w-48" value={f.propertyId} onChange={(e) => set({ propertyId: e.target.value })} placeholder="All properties" options={(props.data?.content ?? []).map((p) => ({ value: p.id, label: p.name }))} />
      </Toolbar>
      {board ? (isLoading ? <TableSkeleton /> : error ? <ErrorState error={error} onRetry={() => refetch()} /> : <StageBoard process={customerRelationshipProcess} groups={groups} />) : (
        <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(t) => t.id} rowLink={(t) => `/admin/support/${t.id}`} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No tickets' }} />
      )}
    </div>
  );
}
