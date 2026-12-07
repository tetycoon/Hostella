import { BedDouble } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BOOKING_STATUS_LABELS } from '@/config/catalog';
import { useMyBookings } from '@/features/bookings/queries';
import type { Booking } from '@/types';
import { holdsBed } from '@/utils/bookingRules';
import { formatDate, formatMoney } from '@/utils/format';

function BookingList({ items, empty }: { items: Booking[]; empty: string }) {
  if (!items.length) return <EmptyState icon={<BedDouble />} title={empty} action={<Button asChild><Link to="/portal/book">Book a stay</Link></Button>} />;
  return (
    <ul className="grid gap-3">
      {items.map((b) => (
        <li key={b.id}>
          <Link to={`/portal/bookings/${b.id}`} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-card transition hover:shadow-pop sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-navy-900">{b.propertyName}</span><StatusBadge status={b.status} label={BOOKING_STATUS_LABELS[b.status]} /></div>
              <p className="mt-1 text-sm text-muted">{b.bookingNumber} · Room {b.roomNumber} · Bed {b.bedLabel} · Move-in {formatDate(b.moveInDate)}{b.moveOutDate && ` · Move-out ${formatDate(b.moveOutDate)}`}</p>
            </div>
            <p className="text-sm font-semibold whitespace-nowrap">{formatMoney(b.monthlyRent)}<span className="font-normal text-muted"> /month</span></p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function MyBookingsPage() {
  const { data, isLoading, error, refetch } = useMyBookings();
  if (isLoading) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  const current = (data ?? []).filter((b) => holdsBed(b.status));
  const history = (data ?? []).filter((b) => !holdsBed(b.status));
  return (
    <div>
      <PageHeader title="My bookings" actions={<Button asChild><Link to="/portal/book">New booking</Link></Button>} />
      <Tabs defaultValue="current">
        <TabsList><TabsTrigger value="current">Current ({current.length})</TabsTrigger><TabsTrigger value="history">Booking history ({history.length})</TabsTrigger></TabsList>
        <TabsContent value="current"><BookingList items={current} empty="No current bookings" /></TabsContent>
        <TabsContent value="history"><BookingList items={history} empty="No past bookings" /></TabsContent>
      </Tabs>
    </div>
  );
}
