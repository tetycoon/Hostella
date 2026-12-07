import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type Column } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { BOOKING_STATUS_LABELS, labelOptions } from '@/config/catalog';
import { useBookings } from '@/features/bookings/queries';
import { useAction } from '@/hooks/useMutationToast';
import { useUrlState } from '@/hooks/useUrlState';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Booking, BookingStatus } from '@/types';
import { formatDate, formatMoney } from '@/utils/format';

const DEFAULTS = { q: '', status: '', sort: 'moveInDate,asc' };

export default function PartnerBookingsPage() {
  const [f, set, page] = useUrlState(DEFAULTS);
  const { data, isLoading, error, refetch } = useBookings({ q: f.q || undefined, status: (f.status || undefined) as BookingStatus | undefined, sort: f.sort, page, size: 20 });
  const respond = useAction(({ id, d, note }: { id: string; d: 'ACKNOWLEDGED' | 'DECLINED'; note?: string }) => api.bookings.partnerRespond(id, d, note), { success: (b) => (b.partnerAcknowledgement === 'ACKNOWLEDGED' ? 'Booking acknowledged' : 'Booking declined'), invalidate: [qk.bookings, qk.partners] });
  const columns: Column<Booking>[] = [
    { key: 'n', header: 'Booking', primary: true, cell: (b) => <div><p className="font-medium">{b.bookingNumber}</p><p className="text-xs text-muted">{b.customerName.split(' ')[0]} {b.customerName.split(' ').slice(1).map((s) => `${s[0]}.`).join(' ')}</p></div> },
    { key: 'p', header: 'Property / bed', cell: (b) => <div><p>{b.propertyName}</p><p className="text-xs text-muted">Room {b.roomNumber} · Bed {b.bedLabel}</p></div> },
    { key: 'm', header: 'Move-in', sortKey: 'moveInDate', cell: (b) => <span>{formatDate(b.moveInDate)}{b.moveOutDate && <span className="block text-xs text-muted">until {formatDate(b.moveOutDate)}</span>}</span> },
    { key: 'r', header: 'Rent', hideOnMobile: true, cell: (b) => formatMoney(b.monthlyRent) },
    { key: 's', header: 'Status', cell: (b) => <span className="flex flex-col gap-1"><StatusBadge status={b.status} label={BOOKING_STATUS_LABELS[b.status]} />{b.partnerAcknowledgement === 'PENDING' && <StatusBadge status="PENDING" label="Needs your acknowledgement" />}</span> },
    { key: 'a', header: '', cell: (b) => (b.partnerAcknowledgement === 'PENDING' ? (
      <span className="flex gap-1">
        <ConfirmDialog trigger={<Button size="sm">Acknowledge</Button>} title="Confirm this bed is available?" description={`Room ${b.roomNumber} · Bed ${b.bedLabel} at ${b.propertyName} from ${formatDate(b.moveInDate)}. Hostella confirms the booking once payment is verified.`} confirmLabel="Acknowledge" withNote={{ label: 'Note (optional)' }} onConfirm={(note) => respond.mutateAsync({ id: b.id, d: 'ACKNOWLEDGED', note: note || undefined })} />
        <ConfirmDialog trigger={<Button size="sm" variant="ghost">Decline</Button>} title="Decline this booking?" description="The resident is told the bed is not available. Hostella handles any refund." tone="danger" withNote={{ label: 'Reason', required: true }} onConfirm={(note) => respond.mutateAsync({ id: b.id, d: 'DECLINED', note })} />
      </span>
    ) : null) },
  ];
  return (
    <div>
      <PageHeader title="Bookings" description="Bookings at your properties. Acknowledge new requests promptly; Hostella confirms them once payment is verified." />
      <Toolbar>
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search booking" className="w-full sm:w-60" />
        <NativeSelect aria-label="Status" className="sm:w-48" value={f.status} onChange={(e) => set({ status: e.target.value })} placeholder="All statuses" options={labelOptions(BOOKING_STATUS_LABELS)} />
      </Toolbar>
      <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(b) => b.id} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No bookings yet' }} />
      <p className="mt-3 text-xs text-muted">Resident contact details are shared by Hostella at check-in coordination, not in this list.</p>
    </div>
  );
}
