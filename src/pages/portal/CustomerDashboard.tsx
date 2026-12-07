import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BedDouble, CalendarDays, CreditCard, LifeBuoy, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { PropertyImage } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { StageStepper } from '@/components/common/Process';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BOOKING_STATUS_LABELS } from '@/config/catalog';
import { customerOnboardingProcess } from '@/config/processes';
import { useAuth } from '@/features/auth/AuthProvider';
import { useMyBookings } from '@/features/bookings/queries';
import { useMyOnboarding } from '@/features/onboarding/queries';
import { PayBookingPanel } from '@/features/payments/PayBookingPanel';
import { useMyPayments } from '@/features/payments/queries';
import { useProperty } from '@/features/properties/queries';
import { useMyTickets } from '@/features/support/queries';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import { holdsBed } from '@/utils/bookingRules';
import { formatDate, formatMoney, formatRelative } from '@/utils/format';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const bookings = useMyBookings();
  const payments = useMyPayments();
  const tickets = useMyTickets();
  const onboarding = useMyOnboarding();
  const notifications = useQuery({ queryKey: qk.notifications, queryFn: () => api.notifications.list() });
  const current = bookings.data?.find((b) => b.status === 'CHECKED_IN') ?? bookings.data?.find((b) => holdsBed(b.status));
  const property = useProperty(current?.propertyId);

  if (bookings.isLoading) return <PageSkeleton />;
  const verified = (payments.data ?? []).filter((p) => p.direction === 'INCOMING' && p.status === 'VERIFIED').reduce((a, p) => a + p.amount, 0);
  const due = (payments.data ?? []).filter((p) => p.direction === 'INCOMING' && ['DUE', 'INITIATED'].includes(p.status)).reduce((a, p) => a + p.amount, 0);
  const openTickets = (tickets.data ?? []).filter((t) => t.status !== 'RESOLVED');
  const ob = onboarding.data?.find((c) => c.bookingId === current?.id);
  const needsPayment = current && ['PENDING_PAYMENT', 'PENDING_AVAILABILITY'].includes(current.status) && ['NOT_INITIATED', 'INITIATED', 'FAILED'].includes(current.paymentStatus);

  return (
    <div>
      <PageHeader title={`Hello, ${user?.name.split(' ')[0]}`} description="Everything about your stay, in one place." actions={<Button asChild><Link to="/spaces">Explore spaces</Link></Button>} />
      {!current ? (
        <EmptyState icon={<BedDouble />} title="No active booking" description="Find a space that suits you and book it online in a few steps." action={<Button asChild><Link to="/portal/book">Start a booking</Link></Button>} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="overflow-hidden lg:col-span-2">
            <div className="grid sm:grid-cols-[220px_1fr]">
              <PropertyImage src={property.data?.images[0]?.url} alt={current.propertyName} className="h-44 w-full sm:h-full" />
              <div className="p-5">
                <div className="flex flex-wrap items-center gap-2"><StatusBadge status={current.status} label={BOOKING_STATUS_LABELS[current.status]} /><span className="text-xs text-muted">{current.bookingNumber}</span></div>
                <h2 className="mt-2 text-xl font-bold">{current.propertyName}</h2>
                {property.data && <p className="mt-0.5 flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5" />{property.data.address.locality}, {property.data.address.city}</p>}
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <div><dt className="text-xs text-muted">Room / bed</dt><dd className="font-semibold">{current.roomNumber} · {current.bedLabel}</dd></div>
                  <div><dt className="text-xs text-muted">{current.status === 'CHECKED_IN' ? 'Moved in' : 'Move-in'}</dt><dd className="font-semibold">{formatDate(current.moveInDate)}</dd></div>
                  <div><dt className="text-xs text-muted">Monthly rent</dt><dd className="font-semibold">{formatMoney(current.monthlyRent)}</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2"><Button asChild size="sm" variant="secondary"><Link to={`/portal/bookings/${current.id}`}>Booking details</Link></Button><Button asChild size="sm" variant="ghost"><Link to="/portal/check-in">Check-in info <ArrowRight /></Link></Button></div>
              </div>
            </div>
            {needsPayment && <div className="border-t border-line p-4"><PayBookingPanel booking={current} /></div>}
            {ob && (
              <div className="border-t border-line p-5">
                <p className="mb-3 text-sm font-semibold">Move-in progress</p>
                <StageStepper process={customerOnboardingProcess} current={ob.currentStage} stages={ob.stages} />
              </div>
            )}
          </Card>
          <div className="grid gap-4">
            <StatCard label="Verified payments" value={formatMoney(verified)} icon={<CreditCard />} hint={due ? `${formatMoney(due)} due` : 'Nothing due'} to="/portal/payments" />
            <StatCard label="Open requests" value={openTickets.length} icon={<LifeBuoy />} hint="Support tickets in progress" to="/portal/support" />
            {current.status !== 'CHECKED_IN' && <StatCard label="Move-in date" value={formatDate(current.moveInDate)} icon={<CalendarDays />} tone="brand" />}
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Support requests</CardTitle><Button asChild size="sm" variant="ghost"><Link to="/portal/support">View all</Link></Button></CardHeader>
          <CardContent>
            {!tickets.data?.length ? <p className="text-sm text-muted">No requests yet.</p> : (
              <ul className="divide-y divide-line">{tickets.data.slice(0, 4).map((t) => (
                <li key={t.id}><Link to={`/portal/support/${t.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand-700"><span className="min-w-0"><span className="block truncate text-sm font-medium">{t.subject}</span><span className="text-xs text-muted">{t.ticketNumber} · {formatRelative(t.createdAt)}</span></span><StatusBadge status={t.status} /></Link></li>
              ))}</ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Notifications</CardTitle></CardHeader>
          <CardContent>
            {!notifications.data?.length ? <p className="text-sm text-muted">You're all caught up.</p> : (
              <ul className="space-y-3">{notifications.data.slice(0, 4).map((n) => (
                <li key={n.id} className="flex gap-3"><span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-navy-100' : 'bg-brand-600'}`} /><div><p className="text-sm font-medium">{n.title}</p><p className="text-xs text-muted">{n.body} · {formatRelative(n.at)}</p></div></li>
              ))}</ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
