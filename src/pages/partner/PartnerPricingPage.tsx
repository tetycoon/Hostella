import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ROOM_TIER_LABELS, SHARING_LABELS } from '@/config/catalog';
import { WithPartner } from '@/features/partners/WithPartner';
import { useProperties, useProperty } from '@/features/properties/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Room } from '@/types';
import { formatMoney } from '@/utils/format';

function RoomPrice({ partnerId, propertyId, room }: { partnerId: string; propertyId: string; room: Room }) {
  const [value, setValue] = useState(String(room.monthlyRent));
  const save = useAction(() => api.partners.updateRoomPrice(partnerId, propertyId, room.id, Number(value)), { success: `Room ${room.roomNumber} price updated`, invalidate: [qk.properties] });
  const changed = Number(value) !== room.monthlyRent;
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="text-sm font-medium">Room {room.roomNumber}</p><p className="text-xs text-muted">{SHARING_LABELS[room.sharing]} · {ROOM_TIER_LABELS[room.tier]} · current {formatMoney(room.monthlyRent)}/bed</p></div>
      <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (changed) save.mutate(undefined); }}>
        <label className="sr-only" htmlFor={`pr-${room.id}`}>Monthly rent per bed</label>
        <span className="text-sm text-muted">₹</span><Input id={`pr-${room.id}`} type="number" min={1000} step={100} className="w-32" value={value} onChange={(e) => setValue(e.target.value)} />
        <Button type="submit" size="sm" variant="secondary" disabled={!changed || !value} loading={save.isPending}>Save</Button>
      </form>
    </li>
  );
}

function PropertyPricing({ partnerId, propertyId }: { partnerId: string; propertyId: string }) {
  const { data } = useProperty(propertyId);
  if (!data) return <PageSkeleton />;
  return (
    <Card><CardHeader><CardTitle>{data.name}</CardTitle></CardHeader><CardContent>
      {!data.rooms.length ? <p className="text-sm text-muted">No rooms listed.</p> : <ul className="divide-y divide-line">{data.rooms.map((r) => <RoomPrice key={r.id} partnerId={partnerId} propertyId={propertyId} room={r} />)}</ul>}
    </CardContent></Card>
  );
}

function Pricing({ partnerId }: { partnerId: string }) {
  const { data, isLoading } = useProperties({ partnerId, size: 50 });
  if (isLoading) return <PageSkeleton />;
  if (!data?.content.length) return <EmptyState title="No properties" />;
  return <div className="space-y-5">{data.content.map((p) => <PropertyPricing key={p.id} partnerId={partnerId} propertyId={p.id} />)}</div>;
}

export default function PartnerPricingPage() {
  return (
    <div>
      <PageHeader title="Pricing" description="All-inclusive monthly rent per bed. New prices apply to new bookings; existing bookings keep their agreed rent. Hostella is notified of every change." />
      <WithPartner>{(p) => <Pricing partnerId={p.id} />}</WithPartner>
    </div>
  );
}
