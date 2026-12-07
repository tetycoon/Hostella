import { Link, useParams } from 'react-router';
import { KeyValue } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GENDER_LABELS } from '@/config/catalog';
import { ChartCard, TrendLine } from '@/features/analytics/charts';
import { BedMap, CategoryBadge } from '@/features/properties/components';
import { useProperty, usePropertyPerformance } from '@/features/properties/queries';
import { formatMoney, formatPercent } from '@/utils/format';

export default function PartnerPropertyDetailPage() {
  const { id } = useParams();
  const { data: p, isLoading, error, refetch } = useProperty(id);
  const perf = usePropertyPerformance(id);
  if (isLoading) return <PageSkeleton />;
  if (error || !p) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div className="space-y-5">
      <PageHeader back={{ to: '/partner/properties', label: 'My properties' }} title={p.name} description={`${p.address.line1}, ${p.address.locality}, ${p.address.city}`}
        eyebrow={<span className="flex gap-1.5"><CategoryBadge category={p.category} />{p.salesReady && <Badge tone="success">Live on Hostella</Badge>}</span>}
        actions={<><Button asChild variant="secondary"><Link to="/partner/availability">Update availability</Link></Button><Button asChild variant="secondary"><Link to="/partner/pricing">Pricing</Link></Button></>} />
      {perf.data && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Occupancy" value={formatPercent(perf.data.occupancyRate)} hint={`${perf.data.occupiedBeds}/${perf.data.totalBeds} beds`} tone="brand" />
        <StatCard label="Active bookings" value={perf.data.activeBookings} />
        <StatCard label="Verified collections" value={formatMoney(perf.data.revenueVerified)} />
        <StatCard label="Open tickets" value={perf.data.openTickets} />
      </div>}
      <Card><CardHeader><CardTitle>Rooms & beds</CardTitle><span className="text-xs text-muted">Bed status is updated from Hostella bookings</span></CardHeader><CardContent><BedMap rooms={p.rooms} /></CardContent></Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Listing details</CardTitle></CardHeader><CardContent>
          <KeyValue cols={1} items={[{ label: 'Gender policy', value: GENDER_LABELS[p.genderPolicy] }, { label: 'Amenities', value: p.amenities.join(', ') || '—' }, { label: 'House rules', value: p.houseRules.join(' · ') || '—' }]} />
          <p className="mt-3 text-xs text-muted">To change listing details or photos, raise a request with Hostella under Support.</p>
        </CardContent></Card>
        {perf.data && <ChartCard title="Occupancy"><TrendLine data={perf.data.monthly} xKey="month" series={[{ key: 'occupancyRate', label: 'Occupancy' }]} format="percent" /></ChartCard>}
      </div>
    </div>
  );
}
