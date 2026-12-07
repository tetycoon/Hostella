import { BedDouble, CalendarClock, FileText, LifeBuoy, Percent, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { SampleDataNote } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartCard, TrendLine } from '@/features/analytics/charts';
import { useBookings } from '@/features/bookings/queries';
import { usePartnerIssues, usePartnerPerformance } from '@/features/partners/queries';
import { WithPartner } from '@/features/partners/WithPartner';
import { useStatements } from '@/features/payments/queries';
import type { Partner } from '@/types';
import { formatDate, formatMoney, formatMonth, formatPercent } from '@/utils/format';

function Dashboard({ p }: { p: Partner }) {
  const perf = usePartnerPerformance(p.id);
  const pending = useBookings({ status: 'PENDING_AVAILABILITY', size: 5, sort: 'moveInDate,asc' });
  const statements = useStatements({ status: 'SHARED', size: 5 });
  const issues = usePartnerIssues(p.id);
  const d = perf.data;
  const awaiting = (pending.data?.content ?? []).filter((b) => b.partnerAcknowledgement === 'PENDING');
  return (
    <div className="space-y-5">
      <PageHeader title={p.displayName} description={`Partner ${p.code} · ${p.city}`} eyebrow={<StatusBadge status={p.status} />} />
      <SampleDataNote>Figures are computed from the development dataset.</SampleDataNote>
      {d && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Occupancy" value={formatPercent(d.occupancyRate)} hint={`${d.occupiedBeds} of ${d.totalBeds} beds`} icon={<Percent />} tone="brand" to="/partner/performance" />
          <StatCard label="Available beds" value={d.availableBeds} hint={`${d.totalProperties} properties · ${d.totalRooms} rooms`} icon={<BedDouble />} to="/partner/availability" />
          <StatCard label="Booking requests" value={d.pendingBookingRequests} hint="Waiting for your acknowledgement" icon={<CalendarClock />} to="/partner/bookings" />
          <StatCard label="Pending payouts" value={formatMoney(d.pendingPayouts)} icon={<Wallet />} to="/partner/statements" />
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Booking requests to acknowledge</CardTitle><Button asChild size="sm" variant="ghost"><Link to="/partner/bookings">All bookings</Link></Button></CardHeader><CardContent>
          {!awaiting.length ? <p className="text-sm text-muted">Nothing waiting for you.</p> : (
            <ul className="divide-y divide-line">{awaiting.map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span><b>{b.propertyName}</b> · Room {b.roomNumber} · Bed {b.bedLabel}<span className="block text-xs text-muted">{b.bookingNumber} · move-in {formatDate(b.moveInDate)}</span></span><Button asChild size="sm"><Link to="/partner/bookings">Respond</Link></Button></li>)}</ul>
          )}
        </CardContent></Card>
        <div className="grid gap-4">
          <StatCard label="Statements to review" value={statements.data?.totalElements ?? 0} hint={statements.data?.content[0] ? `Latest: ${formatMonth(statements.data.content[0].period)}` : undefined} icon={<FileText />} to="/partner/statements" />
          <StatCard label="Open issues" value={(issues.data ?? []).filter((i) => i.status !== 'RESOLVED').length} icon={<LifeBuoy />} to="/partner/support" />
        </div>
      </div>
      {d && <ChartCard title="Occupancy trend"><TrendLine data={d.monthly} xKey="month" series={[{ key: 'occupancyRate', label: 'Occupancy' }]} format="percent" /></ChartCard>}
    </div>
  );
}

export default function PartnerDashboard() {
  return <WithPartner>{(p) => <Dashboard p={p} />}</WithPartner>;
}
