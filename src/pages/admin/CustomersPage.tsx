import { DataTable, type Column } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/input';
import { useCustomers } from '@/features/customers/queries';
import { useUrlState } from '@/hooks/useUrlState';
import type { Customer, CustomerSegment } from '@/types';
import { formatDate } from '@/utils/format';

const DEFAULTS = { q: '', segment: '', sort: 'createdAt,desc' };

export default function CustomersPage() {
  const [f, set, page] = useUrlState(DEFAULTS);
  const { data, isLoading, error, refetch } = useCustomers({ q: f.q || undefined, segment: (f.segment || undefined) as CustomerSegment | undefined, sort: f.sort, page, size: 20 });
  const columns: Column<Customer>[] = [
    { key: 'n', header: 'Resident', primary: true, sortKey: 'firstName', cell: (c) => <div><p className="font-medium">{c.firstName} {c.lastName}</p><p className="text-xs text-muted">{c.email}</p></div> },
    { key: 'p', header: 'Phone', cell: (c) => c.phone },
    { key: 'o', header: 'Occupation', hideOnMobile: true, cell: (c) => `${c.occupation.charAt(0)}${c.occupation.slice(1).toLowerCase()}${c.organisation ? ` · ${c.organisation}` : ''}` },
    { key: 's', header: 'Segment', cell: (c) => <Badge tone={c.segment === 'B2B' ? 'navy' : 'neutral'}>{c.segment}</Badge> },
    { key: 'k', header: 'KYC', cell: (c) => { const pending = c.documents.filter((d) => d.status !== 'VERIFIED').length; return c.documents.length ? (pending ? <Badge tone="warning">{pending} pending</Badge> : <Badge tone="success">Verified</Badge>) : '—'; } },
    { key: 'c', header: 'Since', sortKey: 'createdAt', hideOnMobile: true, cell: (c) => formatDate(c.createdAt) },
  ];
  return (
    <div>
      <PageHeader title="Customers" description="Resident records. Contact details are shown to staff with booking access only; KYC files are not displayed here." />
      <Toolbar>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search name, email, phone" className="w-full sm:w-64" />
        <NativeSelect aria-label="Segment" className="sm:w-36" value={f.segment} onChange={(e) => set({ segment: e.target.value })} placeholder="All segments" options={[{ value: 'B2C', label: 'B2C' }, { value: 'B2B', label: 'B2B' }]} />
      </Toolbar>
      <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(c) => c.id} rowLink={(c) => `/admin/bookings?q=${encodeURIComponent(`${c.firstName} ${c.lastName}`)}`} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No customers found' }} />
    </div>
  );
}
