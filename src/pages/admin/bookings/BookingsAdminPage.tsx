import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BOOKING_STATUS_LABELS, labelOptions, PAYMENT_STATUS_LABELS } from '@/config/catalog';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBookings, useRenewals } from '@/features/bookings/queries';
import { useProperties } from '@/features/properties/queries';
import { useAction } from '@/hooks/useMutationToast';
import { useUrlState } from '@/hooks/useUrlState';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Booking, BookingStatus, RenewalRequest } from '@/types';
import { formatDate, formatMoney } from '@/utils/format';

function RenewalsTable({ q, page, onPage }: { q: string; page: number; onPage: (p: number) => void }) {
  const { can } = useAuth();
  const { data, isLoading, error, refetch } = useRenewals({ q: q || undefined, page, size: 20 });
  const decide = useAction(({ id, d, note }: { id: string; d: 'APPROVED' | 'DECLINED'; note?: string }) => api.bookings.decideRenewal(id, d, note), { success: 'Renewal decision saved', invalidate: [qk.renewals, qk.bookings] });
  const columns: Column<RenewalRequest>[] = [
    { key: 'c', header: 'Resident', primary: true, cell: (r) => <div><p className="font-medium">{r.customerName}</p><p className="text-xs text-muted"><Link className="hover:underline" to={`/admin/bookings/${r.bookingId}`}>{r.bookingNumber}</Link> · {r.propertyName}</p></div> },
    { key: 'u', header: 'Extend until', cell: (r) => formatDate(r.requestedUntil) },
    { key: 'n', header: 'Note', hideOnMobile: true, cell: (r) => r.note ?? '—' },
    { key: 'r', header: 'Requested', cell: (r) => formatDate(r.requestedAt) },
    { key: 's', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { key: 'a', header: '', cell: (r) => (can('bookings:write') && ['REQUESTED', 'UNDER_REVIEW'].includes(r.status) ? (
      <span className="flex gap-1">
        <ConfirmDialog trigger={<Button size="sm" variant="secondary">Approve</Button>} title="Approve renewal?" description="The move-out date is extended. Check the bed is free for the extended period first; overlapping bookings are rejected." withNote={{ label: 'Note to resident (terms, rent)' }} onConfirm={(note) => decide.mutateAsync({ id: r.id, d: 'APPROVED', note: note || undefined })} />
        <ConfirmDialog trigger={<Button size="sm" variant="ghost">Decline</Button>} title="Decline renewal?" description="The resident is notified." tone="danger" withNote={{ label: 'Reason', required: true }} onConfirm={(note) => decide.mutateAsync({ id: r.id, d: 'DECLINED', note })} />
      </span>
    ) : null) },
  ];
  return <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(r) => r.id} onPageChange={onPage} empty={{ title: 'No renewal requests' }} />;
}

const DEFAULTS = { tab: 'all', q: '', status: '', propertyId: '', from: '', to: '', sort: 'createdAt,desc' };
const NEEDS_ACTION: Record<string, BookingStatus> = { availability: 'PENDING_AVAILABILITY', verification: 'PAYMENT_UNDER_VERIFICATION', cancellations: 'CANCELLATION_REQUESTED' };

export default function BookingsAdminPage() {
  const { can } = useAuth();
  const [f, set, page] = useUrlState(DEFAULTS);
  const props = useProperties({ size: 100, sort: 'name,asc' });
  const status = (NEEDS_ACTION[f.tab] ?? f.status) || undefined;
  const { data, isLoading, error, refetch } = useBookings({ q: f.q || undefined, status: status as BookingStatus | undefined, propertyId: f.propertyId || undefined, from: f.from || undefined, to: f.to || undefined, sort: f.sort, page, size: 20 });

  const columns: Column<Booking>[] = [
    { key: 'n', header: 'Booking', primary: true, sortKey: 'createdAt', cell: (b) => <div><p className="font-medium">{b.bookingNumber}</p><p className="text-xs text-muted">{b.customerName}</p></div> },
    { key: 'p', header: 'Property / bed', cell: (b) => <div><p>{b.propertyName}</p><p className="text-xs text-muted">Room {b.roomNumber} · Bed {b.bedLabel}</p></div> },
    { key: 'm', header: 'Move-in', sortKey: 'moveInDate', cell: (b) => formatDate(b.moveInDate) },
    { key: 'r', header: 'Rent', hideOnMobile: true, cell: (b) => formatMoney(b.monthlyRent) },
    { key: 'pay', header: 'Payment', cell: (b) => <StatusBadge status={b.paymentStatus} label={PAYMENT_STATUS_LABELS[b.paymentStatus]} /> },
    { key: 's', header: 'Status', cell: (b) => <StatusBadge status={b.status} label={BOOKING_STATUS_LABELS[b.status]} /> },
  ];

  return (
    <div>
      <PageHeader title="Bookings" description="Bed allocation, confirmation checks, cancellations and renewals." actions={<>
        <ExportMenu filename="bookings" rows={data?.content ?? []} columns={[
          { key: 'n', label: 'Booking', value: (b) => b.bookingNumber }, { key: 'c', label: 'Resident', value: (b) => b.customerName }, { key: 'p', label: 'Property', value: (b) => b.propertyName },
          { key: 'r', label: 'Room', value: (b) => b.roomNumber }, { key: 'b', label: 'Bed', value: (b) => b.bedLabel }, { key: 'mi', label: 'Move-in', value: (b) => b.moveInDate }, { key: 'mo', label: 'Move-out', value: (b) => b.moveOutDate },
          { key: 'rent', label: 'Monthly rent', value: (b) => b.monthlyRent }, { key: 'ps', label: 'Payment status', value: (b) => b.paymentStatus }, { key: 's', label: 'Status', value: (b) => b.status }, { key: 'src', label: 'Source', value: (b) => b.source },
        ]} />
        {can('bookings:write') && <Button asChild><Link to="/admin/bookings/new"><Plus /> New booking</Link></Button>}
      </>} />
      <Tabs value={f.tab} onValueChange={(tab) => set({ tab, status: '' })}>
        <TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="availability">Awaiting availability</TabsTrigger><TabsTrigger value="verification">Payment verification</TabsTrigger><TabsTrigger value="cancellations">Cancellation requests</TabsTrigger><TabsTrigger value="renewals">Renewals</TabsTrigger></TabsList>
      </Tabs>
      <Toolbar>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder={f.tab === 'renewals' ? 'Search renewals' : 'Search booking, resident'} className="w-full sm:w-64" />
        {f.tab === 'all' && <NativeSelect aria-label="Status" className="sm:w-48" value={f.status} onChange={(e) => set({ status: e.target.value })} placeholder="All statuses" options={labelOptions(BOOKING_STATUS_LABELS)} />}
        {f.tab !== 'renewals' && <>
          <NativeSelect aria-label="Property" className="sm:w-52" value={f.propertyId} onChange={(e) => set({ propertyId: e.target.value })} placeholder="All properties" options={(props.data?.content ?? []).map((p) => ({ value: p.id, label: p.name }))} />
          <label className="flex items-center gap-1.5 text-xs text-muted">Move-in from<Input type="date" className="w-40" value={f.from} onChange={(e) => set({ from: e.target.value })} /></label>
          <label className="flex items-center gap-1.5 text-xs text-muted">to<Input type="date" className="w-40" value={f.to} onChange={(e) => set({ to: e.target.value })} /></label>
        </>}
      </Toolbar>
      {f.tab === 'renewals' ? <RenewalsTable q={f.q} page={page} onPage={(p) => set({ page: p })} /> : (
        <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(b) => b.id} rowLink={(b) => `/admin/bookings/${b.id}`} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No bookings found' }} />
      )}
    </div>
  );
}
