import { AlertCircle, BedDouble, Building2, CalendarCheck, LifeBuoy, Percent, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ErrorState, PageSkeleton, SampleDataNote } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/misc';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Bars, ChartCard, TrendLine } from '@/features/analytics/charts';
import { useAdminDashboard } from '@/features/analytics/queries';
import { useAuth } from '@/features/auth/AuthProvider';
import { CategoryBadge } from '@/features/properties/components';
import { formatMoney, formatNumber, formatPercent, formatRelative } from '@/utils/format';

export default function AdminDashboard() {
  const { user, can } = useAuth();
  const { data: d, isLoading, error, refetch } = useAdminDashboard();
  if (isLoading) return <PageSkeleton />;
  if (error || !d) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader title={`Good to see you, ${user?.name.split(' ')[0]}`} description="Live operational overview, computed from current records." actions={can('reports:read') ? <Button asChild variant="secondary"><Link to="/admin/reports">Open reports</Link></Button> : undefined} />
      {d.sampleData && <SampleDataNote>Figures are computed from the development dataset, not real operations.</SampleDataNote>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Properties" value={d.totalProperties} hint={`${d.ownedProperties} Within · ${d.partnerProperties} Beyond`} icon={<Building2 />} to="/admin/properties" />
        <StatCard label="Beds" value={formatNumber(d.totalBeds)} hint={`${d.occupiedBeds} occupied · ${d.availableBeds} available · ${d.totalRooms} rooms`} icon={<BedDouble />} />
        <StatCard label="Occupancy" value={formatPercent(d.occupancyRate)} icon={<Percent />} tone="brand" />
        <StatCard label="Active bookings" value={d.activeBookings} hint={`${d.pendingBookings} awaiting confirmation`} icon={<CalendarCheck />} to="/admin/bookings" />
        <StatCard label="Verified revenue (this month)" value={formatMoney(d.monthlyRevenueVerified)} hint="Verified incoming payments only" icon={<Wallet />} to={can('payments:read') ? '/admin/payments' : undefined} />
        <StatCard label="Pending payments" value={formatMoney(d.pendingPayments)} hint="Due, initiated or awaiting verification" to={can('payments:read') ? '/admin/payments?status=AWAITING_VERIFICATION' : undefined} />
        <StatCard label="Open tickets" value={d.openTickets} icon={<LifeBuoy />} to="/admin/support" />
        <StatCard label="Pending tasks" value={d.pendingTasks.reduce((a, t) => a + t.count, 0)} icon={<AlertCircle />} tone="navy" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Occupancy trend" description="Share of beds occupied at month end"><TrendLine data={d.occupancyTrend} xKey="month" series={[{ key: 'occupancyRate', label: 'Occupancy' }]} format="percent" /></ChartCard>
        <Card>
          <CardHeader><CardTitle>Needs attention</CardTitle></CardHeader>
          <CardContent>
            {!d.pendingTasks.length ? <p className="text-sm text-muted">Nothing pending.</p> : (
              <ul className="divide-y divide-line">{d.pendingTasks.map((t) => (
                <li key={t.id}><Link to={t.link} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-brand-700"><span>{t.label}</span><span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">{t.count}</span></Link></li>
              ))}</ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Verified revenue" description="Incoming payments verified per month"><Bars data={d.revenueTrend} xKey="month" series={[{ key: 'revenue', label: 'Revenue' }]} format="money" monthAxis /></ChartCard>
        <ChartCard title="Bookings" description="Requests created vs confirmed"><Bars data={d.bookingTrend} xKey="month" series={[{ key: 'created', label: 'Created' }, { key: 'confirmed', label: 'Confirmed' }]} monthAxis /></ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader><CardTitle>Property performance</CardTitle></CardHeader>
          <div className="hidden sm:block"><Table>
            <THead><TR><TH>Property</TH><TH>Occupancy</TH><TH className="text-right">Verified revenue</TH></TR></THead>
            <TBody>{d.propertyPerformance.map((p) => (
              <TR key={p.propertyId}>
                <TD><Link to={`/admin/properties/${p.propertyId}`} className="font-medium hover:text-brand-700">{p.name}</Link><div className="mt-1"><CategoryBadge category={p.category} /></div></TD>
                <TD className="w-48"><div className="flex items-center gap-2"><Progress value={p.occupancyRate * 100} className="h-2" /><span className="w-10 text-right text-xs tabular-nums">{formatPercent(p.occupancyRate)}</span></div></TD>
                <TD className="text-right font-semibold tabular-nums">{formatMoney(p.revenue)}</TD>
              </TR>
            ))}</TBody>
          </Table></div>
          <ul className="divide-y divide-line px-5 pb-4 sm:hidden">{d.propertyPerformance.map((p) => (
            <li key={p.propertyId} className="py-3"><Link to={`/admin/properties/${p.propertyId}`} className="font-medium">{p.name}</Link><p className="text-xs text-muted">{formatPercent(p.occupancyRate)} occupied · {formatMoney(p.revenue)}</p></li>
          ))}</ul>
        </Card>
        <Card>
          <CardHeader><CardTitle>Recent activity</CardTitle></CardHeader>
          <CardContent>
            {!d.recentActivity.length ? <p className="text-sm text-muted">No recent activity.</p> : (
              <ul className="space-y-3">{d.recentActivity.map((a) => (
                <li key={a.id} className="text-sm">{a.link ? <Link to={a.link} className="hover:text-brand-700">{a.message}</Link> : a.message}<p className="text-xs text-muted">{formatRelative(a.at)}</p></li>
              ))}</ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
