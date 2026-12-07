import { Building2 } from 'lucide-react';
import { Link } from 'react-router';
import { PropertyImage } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { CardGridSkeleton, EmptyState } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { PROPERTY_STATUS_LABELS } from '@/config/catalog';
import { WithPartner } from '@/features/partners/WithPartner';
import { CategoryBadge } from '@/features/properties/components';
import { useProperties } from '@/features/properties/queries';
import { formatMoney } from '@/utils/format';

function List({ partnerId }: { partnerId: string }) {
  const { data, isLoading } = useProperties({ partnerId, size: 50, sort: 'name,asc' });
  if (isLoading) return <CardGridSkeleton count={3} />;
  if (!data?.content.length) return <EmptyState icon={<Building2 />} title="No properties yet" description="Hostella adds your properties after onboarding." />;
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.content.map((p) => (
      <Link key={p.id} to={`/partner/properties/${p.id}`} className="overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:shadow-pop">
        <PropertyImage src={p.images[0]?.url} alt={p.name} className="h-40 w-full" />
        <div className="p-4">
          <div className="flex flex-wrap gap-1.5"><CategoryBadge category={p.category} /><StatusBadge status={p.status} label={PROPERTY_STATUS_LABELS[p.status]} />{p.salesReady && <Badge tone="success">Live</Badge>}</div>
          <p className="mt-2 font-semibold">{p.name}</p>
          <p className="text-sm text-muted">{p.address.locality}, {p.address.city}</p>
          <p className="mt-2 text-sm">{p.availableBeds} of {p.totalBeds} beds free · from {p.startingPrice ? formatMoney(p.startingPrice) : '—'}</p>
        </div>
      </Link>
    ))}</div>
  );
}

export default function PartnerPropertiesPage() {
  return <div><PageHeader title="My properties" description="Listed under Hostella Circle or Collective." /><WithPartner>{(p) => <List partnerId={p.id} />}</WithPartner></div>;
}
