import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { NativeSelect } from '@/components/ui/input';
import { usePartners } from '@/features/partners/queries';
import { useUrlState } from '@/hooks/useUrlState';
import type { Partner } from '@/types';
import { formatDate, humanize } from '@/utils/format';

const DEFAULTS = { q: '', status: '', sort: 'displayName,asc' };

export default function PartnersPage() {
  const [f, set, page] = useUrlState(DEFAULTS);
  const { data, isLoading, error, refetch } = usePartners({ q: f.q || undefined, status: (f.status || undefined) as Partner['status'] | undefined, sort: f.sort, page, size: 20 });
  const columns: Column<Partner>[] = [
    { key: 'name', header: 'Partner', primary: true, sortKey: 'displayName', cell: (p) => <div><p className="font-medium">{p.displayName}</p><p className="text-xs text-muted">{p.code} · {p.city}</p></div> },
    { key: 'status', header: 'Status', cell: (p) => <StatusBadge status={p.status} /> },
    { key: 'props', header: 'Properties', cell: (p) => p.propertyIds.length },
    { key: 'agreement', header: 'Agreement', cell: (p) => (p.agreement ? <span className="flex flex-col"><StatusBadge status={p.agreement.status} /><span className="text-xs text-muted">ends {formatDate(p.agreement.endDate)}</span></span> : '—') },
    { key: 'renewal', header: 'Renewal', hideOnMobile: true, cell: (p) => humanize(p.renewal.status) },
    { key: 'contact', header: 'Primary contact', hideOnMobile: true, cell: (p) => p.contacts.find((c) => c.isPrimary)?.name ?? '—' },
  ];
  return (
    <div>
      <PageHeader title="Partners" description="Partner relationship life cycle for Beyond (Circle / Collective) properties. New partners come from Partner Onboarding."
        actions={<ExportMenu filename="partners" rows={data?.content ?? []} columns={[{ key: 'code', label: 'Code', value: (p) => p.code }, { key: 'n', label: 'Name', value: (p) => p.displayName }, { key: 'c', label: 'City', value: (p) => p.city }, { key: 's', label: 'Status', value: (p) => p.status }, { key: 'pr', label: 'Properties', value: (p) => p.propertyIds.length }, { key: 'a', label: 'Agreement end', value: (p) => p.agreement?.endDate }]} />} />
      <Toolbar>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search partners" className="w-full sm:w-64" />
        <NativeSelect aria-label="Status" className="sm:w-40" value={f.status} onChange={(e) => set({ status: e.target.value })} placeholder="All statuses" options={['ONBOARDING', 'ACTIVE', 'PAUSED', 'TERMINATED'].map((s) => ({ value: s, label: humanize(s) }))} />
      </Toolbar>
      <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(p) => p.id} rowLink={(p) => `/admin/partners/${p.id}`} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No partners found' }} />
    </div>
  );
}
