import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ErrorState, PageSkeleton, SampleDataNote } from '@/components/common/States';
import { Bars, ChartCard, TrendLine } from '@/features/analytics/charts';
import { usePartnerPerformance } from '@/features/partners/queries';
import { WithPartner } from '@/features/partners/WithPartner';
import { formatMoney, formatPercent } from '@/utils/format';

function Performance({ id }: { id: string }) {
  const { data: d, isLoading, error, refetch } = usePartnerPerformance(id);
  if (isLoading) return <PageSkeleton />;
  if (error || !d) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div className="space-y-5">
      <SampleDataNote>Computed from the development dataset.</SampleDataNote>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Occupancy" value={formatPercent(d.occupancyRate)} hint={`${d.occupiedBeds}/${d.totalBeds} beds`} tone="brand" />
        <StatCard label="Bookings this month" value={d.bookingsThisMonth} />
        <StatCard label="Avg. acknowledgement time" value={d.avgAcknowledgementHours != null ? `${d.avgAcknowledgementHours.toFixed(1)} h` : '—'} hint="From request to your response" />
        <StatCard label="Resident rating" value={d.averageTicketRating != null ? `${d.averageTicketRating.toFixed(1)} / 5` : '—'} hint="Average support feedback" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Occupancy"><TrendLine data={d.monthly} xKey="month" series={[{ key: 'occupancyRate', label: 'Occupancy' }]} format="percent" /></ChartCard>
        <ChartCard title="Bookings"><Bars data={d.monthly} xKey="month" series={[{ key: 'bookings', label: 'Bookings' }]} monthAxis /></ChartCard>
        <ChartCard title="Verified collections" className="lg:col-span-2" description={`Pending payouts ${formatMoney(d.pendingPayouts)}`}><Bars data={d.monthly} xKey="month" series={[{ key: 'collections', label: 'Collections' }]} format="money" monthAxis /></ChartCard>
      </div>
    </div>
  );
}

export default function PartnerPerformancePage() {
  return <div><PageHeader title="Performance" description="Occupancy, bookings, response time and resident feedback across your properties." /><WithPartner>{(p) => <Performance id={p.id} />}</WithPartner></div>;
}
