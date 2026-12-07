import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PropertyImage } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CATEGORIES, CATEGORIES_BY_OWNERSHIP, labelOptions, PROPERTY_STATUS_LABELS } from '@/config/catalog';
import { useAuth } from '@/features/auth/AuthProvider';
import { CategoryBadge } from '@/features/properties/components';
import { useLocations, useProperties } from '@/features/properties/queries';
import { useUrlState } from '@/hooks/useUrlState';
import type { OwnershipType, PropertyCategory, PropertyStatus, PropertySummary } from '@/types';
import { formatMoney, formatPercent } from '@/utils/format';

const DEFAULTS = { q: '', ownershipType: '', category: '', status: '', city: '', sort: 'name,asc' };

export default function PropertiesPage() {
  const { can } = useAuth();
  const [f, set, page] = useUrlState(DEFAULTS);
  const locations = useLocations();
  const { data, isLoading, error, refetch } = useProperties({
    q: f.q || undefined, ownershipType: (f.ownershipType || undefined) as OwnershipType | undefined, category: (f.category || undefined) as PropertyCategory | undefined,
    status: (f.status || undefined) as PropertyStatus | undefined, city: f.city || undefined, sort: f.sort, page, size: 20,
  });
  const cats = f.ownershipType ? CATEGORIES_BY_OWNERSHIP[f.ownershipType as OwnershipType] : (Object.keys(CATEGORIES) as PropertyCategory[]);

  const columns: Column<PropertySummary>[] = [
    { key: 'name', header: 'Property', sortKey: 'name', primary: true, cell: (p) => (
      <div className="flex items-center gap-3"><PropertyImage src={p.images[0]?.url} alt="" className="hidden size-11 shrink-0 rounded-lg sm:block" /><div className="min-w-0"><p className="truncate font-medium text-navy-900">{p.name}</p><p className="text-xs text-muted">{p.address.locality}, {p.address.city}</p></div></div>
    ) },
    { key: 'category', header: 'Category', cell: (p) => <CategoryBadge category={p.category} /> },
    { key: 'status', header: 'Status', cell: (p) => <span className="flex flex-wrap gap-1"><StatusBadge status={p.status} label={PROPERTY_STATUS_LABELS[p.status]} />{p.salesReady && <Badge tone="success">Sales-ready</Badge>}</span> },
    { key: 'beds', header: 'Beds', sortKey: 'availableBeds', cell: (p) => <span className="tabular-nums">{p.availableBeds} free / {p.totalBeds}</span> },
    { key: 'occ', header: 'Occupancy', hideOnMobile: true, cell: (p) => (p.totalBeds ? formatPercent(p.occupiedBeds / p.totalBeds) : '—') },
    { key: 'price', header: 'From', sortKey: 'startingPrice', hideOnMobile: true, cell: (p) => (p.startingPrice ? formatMoney(p.startingPrice) : '—') },
  ];

  return (
    <div>
      <PageHeader title="Properties" description="Within (Hostella-owned) and Beyond (partner) inventory." actions={<>
        <ExportMenu filename="properties" rows={data?.content ?? []} columns={[
          { key: 'name', label: 'Name', value: (p) => p.name }, { key: 'cat', label: 'Category', value: (p) => CATEGORIES[p.category].label },
          { key: 'own', label: 'Ownership', value: (p) => p.ownershipType }, { key: 'city', label: 'City', value: (p) => p.address.city },
          { key: 'status', label: 'Status', value: (p) => p.status }, { key: 'beds', label: 'Total beds', value: (p) => p.totalBeds }, { key: 'free', label: 'Available beds', value: (p) => p.availableBeds },
        ]} />
        {can('property:write') && <Button asChild><Link to="/admin/properties/new"><Plus /> Add property</Link></Button>}
      </>} />
      <Tabs value={f.ownershipType || 'ALL'} onValueChange={(v) => set({ ownershipType: v === 'ALL' ? '' : v, category: '' })}>
        <TabsList><TabsTrigger value="ALL">All</TabsTrigger><TabsTrigger value="WITHIN">Within</TabsTrigger><TabsTrigger value="BEYOND">Beyond</TabsTrigger></TabsList>
      </Tabs>
      <Toolbar>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search properties" className="w-full sm:w-64" />
        <NativeSelect aria-label="Category" className="sm:w-44" value={f.category} onChange={(e) => set({ category: e.target.value })} placeholder="All categories" options={cats.map((c) => ({ value: c, label: CATEGORIES[c].label }))} />
        <NativeSelect aria-label="Status" className="sm:w-40" value={f.status} onChange={(e) => set({ status: e.target.value })} placeholder="All statuses" options={labelOptions(PROPERTY_STATUS_LABELS)} />
        <NativeSelect aria-label="City" className="sm:w-40" value={f.city} onChange={(e) => set({ city: e.target.value })} placeholder="All cities" options={(locations.data ?? []).map((l) => ({ value: l.city, label: l.city }))} />
      </Toolbar>
      <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(p) => p.id} rowLink={(p) => `/admin/properties/${p.id}`}
        sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })}
        empty={{ title: 'No properties found', description: 'Adjust the filters or add a property.' }} />
    </div>
  );
}
