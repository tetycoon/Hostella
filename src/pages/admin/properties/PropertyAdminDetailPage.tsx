import { Archive, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { KeyValue, PropertyImage } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState, ErrorState, PageSkeleton, SampleDataNote } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CATEGORIES, GENDER_LABELS, OWNERSHIP_LABELS, PROPERTY_STATUS_LABELS, ROOM_TIER_LABELS, SHARING_LABELS } from '@/config/catalog';
import { ChartCard, TrendLine } from '@/features/analytics/charts';
import { useAuth } from '@/features/auth/AuthProvider';
import { CategoryBadge } from '@/features/properties/components';
import { useProperty, usePropertyPerformance } from '@/features/properties/queries';
import { RoomDialog } from '@/features/properties/RoomDialog';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { BedStatus, DocumentStatus, PropertyDetail, Room } from '@/types';
import { cn } from '@/utils/cn';
import { formatDate, formatMoney, formatPercent } from '@/utils/format';

const BED_TONE: Record<BedStatus, string> = {
  AVAILABLE: 'border-success-500/40 bg-success-50 text-success-700', RESERVED: 'border-warning-500/40 bg-warning-50 text-warning-600',
  OCCUPIED: 'border-navy-300 bg-navy-50 text-navy-800', MAINTENANCE: 'border-danger-500/30 bg-danger-50 text-danger-600', BLOCKED: 'border-line bg-surface text-muted',
};

function RoomsTab({ p, editable }: { p: PropertyDetail; editable: boolean }) {
  const [dialog, setDialog] = useState<{ open: boolean; room?: Room }>({ open: false });
  const inv = [qk.properties];
  const setBed = useAction(({ bedId, status }: { bedId: string; status: BedStatus }) => api.properties.setBedStatus(p.id, bedId, status), { success: 'Bed updated', invalidate: inv });
  const addBed = useAction((room: Room) => api.properties.addBed(p.id, room.id, String.fromCharCode(65 + room.beds.length)), { success: 'Bed added', invalidate: inv });
  const delRoom = useAction((room: Room) => api.properties.deleteRoom(p.id, room.id), { success: 'Room deleted', invalidate: inv });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">{(Object.keys(BED_TONE) as BedStatus[]).map((s) => <span key={s} className={cn('rounded-md border px-2 py-0.5', BED_TONE[s])}>{s.toLowerCase()}</span>)}</div>
        {editable && <Button size="sm" onClick={() => setDialog({ open: true })}><Plus /> Add room</Button>}
      </div>
      {!p.rooms.length ? <EmptyState title="No rooms yet" description="Add rooms and beds to make this property bookable." /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{p.rooms.map((r) => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-semibold">Room {r.roomNumber} <span className="font-normal text-muted">· Floor {r.floor}</span></p><p className="text-xs text-muted">{SHARING_LABELS[r.sharing]} · {ROOM_TIER_LABELS[r.tier]} · {formatMoney(r.monthlyRent)}/bed{r.deposit ? ` · deposit ${formatMoney(r.deposit)}` : ''}</p></div>
              {editable && (
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" aria-label={`Edit room ${r.roomNumber}`} onClick={() => setDialog({ open: true, room: r })}><Pencil /></Button>
                  <ConfirmDialog trigger={<Button size="icon" variant="ghost" aria-label={`Delete room ${r.roomNumber}`}><Trash2 /></Button>} title={`Delete room ${r.roomNumber}?`} description="Rooms with active bookings cannot be deleted." tone="danger" confirmLabel="Delete" onConfirm={() => delRoom.mutateAsync(r)} />
                </div>
              )}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2">{r.beds.map((b) => (
              <li key={b.id}>
                {editable && !['OCCUPIED', 'RESERVED'].includes(b.status) ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><button type="button" className={cn('w-full cursor-pointer rounded-lg border px-2.5 py-2 text-left text-xs font-semibold', BED_TONE[b.status])}>Bed {b.label}<span className="block font-normal capitalize">{b.status.toLowerCase()}</span></button></DropdownMenuTrigger>
                    <DropdownMenuContent align="start">{(['AVAILABLE', 'MAINTENANCE', 'BLOCKED'] as const).filter((s) => s !== b.status).map((s) => <DropdownMenuItem key={s} onSelect={() => setBed.mutate({ bedId: b.id, status: s })}>Mark {s.toLowerCase()}</DropdownMenuItem>)}</DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <div className={cn('rounded-lg border px-2.5 py-2 text-xs font-semibold', BED_TONE[b.status])}>Bed {b.label}<span className="block font-normal capitalize">{b.status.toLowerCase()}{b.availableFrom && ` · free ${formatDate(b.availableFrom)}`}</span>
                    {b.currentBookingId && <Link to={`/admin/bookings/${b.currentBookingId}`} className="font-normal underline">booking</Link>}</div>
                )}
              </li>
            ))}
              {editable && r.beds.length < r.sharing && <li><button type="button" onClick={() => addBed.mutate(r)} className="w-full cursor-pointer rounded-lg border border-dashed border-line px-2.5 py-2 text-xs text-muted hover:border-brand-400 hover:text-brand-700">+ Add bed</button></li>}
            </ul>
          </Card>
        ))}</div>
      )}
      <RoomDialog propertyId={p.id} room={dialog.room} open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}

function PerformanceTab({ id }: { id: string }) {
  const { data, isLoading, error } = usePropertyPerformance(id);
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} />;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Occupancy" value={formatPercent(data.occupancyRate)} hint={`${data.occupiedBeds}/${data.totalBeds} beds`} tone="brand" />
        <StatCard label="Active bookings" value={data.activeBookings} />
        <StatCard label="Verified revenue" value={formatMoney(data.revenueVerified)} hint="All time, verified payments" />
        <StatCard label="Open tickets" value={data.openTickets} to={`/admin/support`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Occupancy"><TrendLine data={data.monthly} xKey="month" series={[{ key: 'occupancyRate', label: 'Occupancy' }]} format="percent" /></ChartCard>
        <ChartCard title="Verified revenue"><TrendLine data={data.monthly} xKey="month" series={[{ key: 'revenue', label: 'Revenue' }]} format="money" /></ChartCard>
      </div>
    </div>
  );
}

export default function PropertyAdminDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { can } = useAuth();
  const { data: p, isLoading, error, refetch } = useProperty(id);
  const inv = [qk.properties, qk.dashboard];
  const salesReady = useAction((v: boolean) => api.properties.setSalesReady(id!, v), { success: (r) => (r.salesReady ? 'Property is now sales-ready' : 'Removed from sales'), invalidate: inv });
  const archive = useAction(() => api.properties.archive(id!), { success: 'Property archived', invalidate: inv });
  const remove = useAction(() => api.properties.remove(id!), { success: 'Property deleted', invalidate: inv, onSuccess: () => navigate('/admin/properties') });
  const docStatus = useAction(({ docId, status }: { docId: string; status: DocumentStatus }) => api.properties.updateDocumentStatus(id!, docId, status), { success: 'Document updated', invalidate: inv });

  if (isLoading) return <PageSkeleton />;
  if (error || !p) return <ErrorState error={error} onRetry={() => refetch()} />;
  const editable = can('property:write') && p.status !== 'ARCHIVED';
  const tab = params.get('tab') ?? 'overview';

  return (
    <div>
      <PageHeader back={{ to: '/admin/properties', label: 'Properties' }} title={p.name} description={`${p.address.locality}, ${p.address.city}`}
        eyebrow={<span className="flex flex-wrap gap-1.5"><CategoryBadge category={p.category} /><StatusBadge status={p.status} label={PROPERTY_STATUS_LABELS[p.status]} />{p.salesReady && <Badge tone="success">Sales-ready</Badge>}</span>}
        actions={<>
          {p.salesReady && <Button asChild variant="ghost"><Link to={`/spaces/${p.slug}`} target="_blank">Public page <ExternalLink /></Link></Button>}
          {editable && <Button asChild variant="secondary"><Link to={`/admin/properties/${p.id}/edit`}><Pencil /> Edit</Link></Button>}
          {can('property:archive') && p.status !== 'ARCHIVED' && <ConfirmDialog trigger={<Button variant="secondary"><Archive /> Archive</Button>} title="Archive this property?" description="It will be hidden from customers. Properties with active bookings cannot be archived." confirmLabel="Archive" onConfirm={() => archive.mutateAsync()} />}
          {can('property:archive') && <ConfirmDialog trigger={<Button variant="ghost" aria-label="Delete property"><Trash2 /></Button>} title="Delete this property?" description="Only properties without any booking history can be deleted. This cannot be undone." tone="danger" confirmLabel="Delete" onConfirm={() => remove.mutateAsync()} />}
        </>} />
      {p.isSample && <SampleDataNote className="mb-4" />}
      <Tabs value={tab} onValueChange={(t) => setParams({ tab: t }, { replace: true })}>
        <TabsList><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="rooms">Rooms & beds ({p.totalBeds})</TabsTrigger><TabsTrigger value="documents">Documents</TabsTrigger><TabsTrigger value="performance">Performance</TabsTrigger></TabsList>
        <TabsContent value="overview">
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <Card><CardHeader><CardTitle>Details</CardTitle></CardHeader><CardContent>
                <KeyValue items={[
                  { label: 'Ownership', value: OWNERSHIP_LABELS[p.ownershipType] }, { label: 'Category', value: `${CATEGORIES[p.category].label} · ${CATEGORIES[p.category].tier}` },
                  { label: 'Partner', value: p.partnerId ? <Link className="text-brand-700 hover:underline" to={`/admin/partners/${p.partnerId}`}>View partner</Link> : '—' },
                  { label: 'Manager', value: p.managerName ?? '—' }, { label: 'Gender policy', value: GENDER_LABELS[p.genderPolicy] },
                  { label: 'Rooms / beds', value: `${p.totalRooms} rooms · ${p.totalBeds} beds · ${p.availableBeds} available` },
                  { label: 'Starting price', value: p.startingPrice ? formatMoney(p.startingPrice) : '—' }, { label: 'Address', value: `${p.address.line1}, ${p.address.locality}, ${p.address.city} ${p.address.pincode}` },
                ]} />
                <p className="mt-5 text-sm whitespace-pre-line text-ink">{p.description}</p>
              </CardContent></Card>
              <Card><CardHeader><CardTitle>Amenities & house rules</CardTitle></CardHeader><CardContent className="grid gap-5 sm:grid-cols-2">
                <div><p className="mb-2 text-xs font-semibold text-muted uppercase">Amenities</p><div className="flex flex-wrap gap-1.5">{p.amenities.map((a) => <Badge key={a}>{a}</Badge>)}</div></div>
                <div><p className="mb-2 text-xs font-semibold text-muted uppercase">House rules</p><ul className="list-disc space-y-1 pl-4 text-sm">{p.houseRules.map((r) => <li key={r}>{r}</li>)}</ul></div>
              </CardContent></Card>
            </div>
            <div className="space-y-5">
              <Card><CardHeader><CardTitle>Sales readiness</CardTitle></CardHeader><CardContent>
                <label className="flex items-center justify-between gap-3 text-sm font-medium">Visible to customers<Switch checked={p.salesReady} disabled={!editable || salesReady.isPending} onCheckedChange={(v) => salesReady.mutate(v)} /></label>
                <p className="mt-2 text-xs text-muted">Requires an active status, rooms with beds and approved photos (Partner Onboarding stage 8).</p>
              </CardContent></Card>
              <Card className="overflow-hidden"><div className="grid grid-cols-2 gap-1 p-1">{p.images.slice(0, 4).map((im) => <PropertyImage key={im.id} src={im.url} alt={im.caption ?? p.name} className="h-24 rounded-lg" />)}</div>{!p.images.length && <p className="p-4 text-sm text-muted">No photos yet.</p>}</Card>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="rooms"><RoomsTab p={p} editable={editable} /></TabsContent>
        <TabsContent value="documents">
          <Card><CardContent className="pt-4">
            {!p.documents.length ? <p className="py-6 text-center text-sm text-muted">No documents recorded for this property.</p> : (
              <ul className="divide-y divide-line">{p.documents.map((d) => (
                <li key={d.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="font-medium">{d.name}</p><p className="text-xs text-muted">{d.category}{d.uploadedAt && ` · uploaded ${formatDate(d.uploadedAt)}`}{d.verifiedBy && ` · verified by ${d.verifiedBy}`}</p></div>
                  <div className="flex items-center gap-2"><StatusBadge status={d.status} />
                    {editable && d.status === 'SUBMITTED' && <><Button size="sm" variant="secondary" onClick={() => docStatus.mutate({ docId: d.id, status: 'VERIFIED' })}>Verify</Button><Button size="sm" variant="ghost" onClick={() => docStatus.mutate({ docId: d.id, status: 'REJECTED' })}>Reject</Button></>}
                  </div>
                </li>
              ))}</ul>
            )}
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="performance"><PerformanceTab id={p.id} /></TabsContent>
      </Tabs>
    </div>
  );
}
