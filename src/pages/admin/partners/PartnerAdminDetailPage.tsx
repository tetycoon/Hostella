import { CheckCircle2, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { DataTable, type Column } from '@/components/common/DataTable';
import { KeyValue, StarRating } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { StagePanel } from '@/components/common/Process';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BOOKING_STATUS_LABELS, labelOptions, TICKET_PRIORITY_LABELS } from '@/config/catalog';
import { partnerRelationshipProcess } from '@/config/processes';
import { ChartCard, TrendLine } from '@/features/analytics/charts';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBookings } from '@/features/bookings/queries';
import { useAvailabilityUpdates, usePartner, usePartnerIssues, usePartnerPerformance } from '@/features/partners/queries';
import { useStatements } from '@/features/payments/queries';
import { useProperties } from '@/features/properties/queries';
import { CategoryBadge } from '@/features/properties/components';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Booking, CommissionStatement, Partner, PartnerIssue, PartnerRelationshipStage, PartnerRenewalStatus, TicketPriority } from '@/types';
import { cn } from '@/utils/cn';
import { formatDate, formatDateTime, formatMoney, formatMonth, formatPercent, humanize } from '@/utils/format';

const inv = [qk.partners];

function LifecycleTab({ p, editable }: { p: Partner; editable: boolean }) {
  const [sel, setSel] = useState<PartnerRelationshipStage>('ACTIVE_PARTNER');
  const toggle = useAction(({ itemId, done }: { itemId: string; done: boolean }) => api.partners.toggleRelationshipChecklist(p.id, sel, itemId, done), { invalidate: inv });
  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <nav aria-label="Relationship stages" className="flex gap-1 overflow-x-auto lg:flex-col">
        {partnerRelationshipProcess.stages.map((s, i) => {
          const st = p.relationshipStages.find((x) => x.stage === s.key);
          const done = st?.checklist.length ? st.checklist.every((c) => c.done) : false;
          return (
            <button key={s.key} type="button" onClick={() => setSel(s.key)} className={cn('flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm', sel === s.key ? 'bg-navy-900 text-white' : 'hover:bg-navy-50')}>
              <span className={cn('grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold', done ? 'bg-success-500 text-white' : sel === s.key ? 'bg-white/15' : 'bg-navy-100 text-navy-700')}>{done ? <CheckCircle2 className="size-3.5" /> : i + 1}</span>{s.label}
            </button>
          );
        })}
      </nav>
      <StagePanel process={partnerRelationshipProcess} stageKey={sel} progress={p.relationshipStages.find((x) => x.stage === sel)} disabled={!editable} onToggle={(itemId, done) => toggle.mutate({ itemId, done })} />
    </div>
  );
}

function IssueDialog({ partnerId, propertyOptions, open, onOpenChange }: { partnerId: string; propertyOptions: { value: string; label: string }[]; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [v, setV] = useState({ propertyId: propertyOptions[0]?.value ?? '', title: '', description: '', priority: 'MEDIUM' as TicketPriority });
  const create = useAction(() => api.partners.createIssue(partnerId, v), { success: 'Escalation logged', invalidate: inv, onSuccess: () => { onOpenChange(false); setV({ ...v, title: '', description: '' }); } });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
      <DialogHeader><DialogTitle>Log escalation</DialogTitle></DialogHeader>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); create.mutate(undefined); }}>
        <div className="space-y-1"><Label htmlFor="is-p">Property</Label><NativeSelect id="is-p" value={v.propertyId} onChange={(e) => setV({ ...v, propertyId: e.target.value })} options={propertyOptions} /></div>
        <div className="space-y-1"><Label htmlFor="is-t">Issue</Label><Input id="is-t" required maxLength={120} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></div>
        <div className="space-y-1"><Label htmlFor="is-d">Details</Label><Textarea id="is-d" required rows={3} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></div>
        <div className="space-y-1"><Label htmlFor="is-pr">Priority</Label><NativeSelect id="is-pr" value={v.priority} onChange={(e) => setV({ ...v, priority: e.target.value as TicketPriority })} options={labelOptions(TICKET_PRIORITY_LABELS)} /></div>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" disabled={!v.title.trim() || !v.description.trim() || !v.propertyId} loading={create.isPending}>Log escalation</Button></div>
      </form>
    </DialogContent></Dialog>
  );
}

function IssueRow({ partnerId, i, editable }: { partnerId: string; i: PartnerIssue; editable: boolean }) {
  const [resolution, setResolution] = useState('');
  const update = useAction((input: Parameters<typeof api.partners.updateIssue>[2]) => api.partners.updateIssue(partnerId, i.id, input), { success: 'Issue updated', invalidate: inv });
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-medium">{i.title} <span className="text-xs font-normal text-muted">· {i.code}</span></p><p className="text-xs text-muted">{i.propertyName} · raised by {humanize(i.raisedBy)} {formatDate(i.raisedAt)} · owner {i.owner}{i.ticketId && <> · <Link className="underline" to={`/admin/support/${i.ticketId}`}>ticket</Link></>}</p></div>
        <span className="flex gap-1.5"><StatusBadge status={i.priority} label={TICKET_PRIORITY_LABELS[i.priority]} /><StatusBadge status={i.status} /></span>
      </div>
      <p className="mt-1 text-sm">{i.description}</p>
      {i.resolution && <p className="mt-1 rounded-lg bg-success-50 p-2 text-sm">Resolution: {i.resolution}</p>}
      {editable && i.status !== 'RESOLVED' && (
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          {i.status === 'OPEN' && <Button size="sm" variant="secondary" onClick={() => update.mutate({ status: 'IN_PROGRESS' })}>Start corrective action</Button>}
          <Input aria-label="Resolution" className="sm:flex-1" value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Resolution confirmed with partner…" />
          <Button size="sm" disabled={!resolution.trim()} onClick={() => update.mutate({ status: 'RESOLVED', resolution })}>Mark resolved</Button>
        </div>
      )}
    </li>
  );
}

function ReviewForm({ p }: { p: Partner }) {
  const [v, setV] = useState({ period: '', rating: 0, summary: '' });
  const add = useAction(() => api.partners.addReview(p.id, v), { success: 'Review recorded', invalidate: inv, onSuccess: () => setV({ period: '', rating: 0, summary: '' }) });
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); add.mutate(undefined); }}>
      <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label htmlFor="rv-p">Period</Label><Input id="rv-p" placeholder="e.g. Q3 2026" value={v.period} onChange={(e) => setV({ ...v, period: e.target.value })} /></div><div className="space-y-1"><Label>Rating</Label><StarRating value={v.rating} onChange={(rating) => setV({ ...v, rating })} /></div></div>
      <Textarea aria-label="Summary" rows={3} placeholder="Performance, issues, feedback, commercials and opportunities" value={v.summary} onChange={(e) => setV({ ...v, summary: e.target.value })} />
      <Button type="submit" size="sm" className="justify-self-start" disabled={!v.period || !v.rating || !v.summary.trim()} loading={add.isPending}>Record review</Button>
    </form>
  );
}

function RenewalForm({ p, editable }: { p: Partner; editable: boolean }) {
  const [v, setV] = useState({ status: p.renewal.status, reminderDate: p.renewal.reminderDate?.slice(0, 10) ?? '', notes: p.renewal.notes ?? '' });
  const save = useAction(() => api.partners.updateRenewal(p.id, { status: v.status, reminderDate: v.reminderDate || undefined, notes: v.notes || undefined }), { success: 'Renewal updated', invalidate: inv });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1"><Label htmlFor="rn-s">Renewal status</Label><NativeSelect id="rn-s" disabled={!editable} value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as PartnerRenewalStatus })} options={['NOT_DUE', 'DUE_SOON', 'IN_NEGOTIATION', 'RENEWED', 'NOT_RENEWING'].map((s) => ({ value: s, label: humanize(s) }))} /></div>
      <div className="space-y-1"><Label htmlFor="rn-d">Reminder date</Label><Input id="rn-d" type="date" disabled={!editable} value={v.reminderDate} onChange={(e) => setV({ ...v, reminderDate: e.target.value })} /></div>
      <Textarea aria-label="Renewal notes" disabled={!editable} className="sm:col-span-2" rows={3} placeholder="Renegotiation points, expansion opportunities" value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
      {editable && <Button size="sm" className="justify-self-start" onClick={() => save.mutate(undefined)} loading={save.isPending}>Save renewal</Button>}
    </div>
  );
}

export default function PartnerAdminDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'lifecycle';
  const [issueOpen, setIssueOpen] = useState(false);
  const { data: p, isLoading, error, refetch } = usePartner(id);
  const perf = usePartnerPerformance(id);
  const props = useProperties({ partnerId: id, size: 50 }, !!id);
  const avail = useAvailabilityUpdates(id);
  const issues = usePartnerIssues(id);
  const statements = useStatements({ partnerId: id, size: 24 });
  const bookings = useBookings({ partnerId: id, size: 20, sort: 'createdAt,desc' });
  const verify = useAction((updateId: string) => api.partners.verifyAvailability(id!, updateId), { success: 'Availability verified', invalidate: inv });

  if (isLoading) return <PageSkeleton />;
  if (error || !p) return <ErrorState error={error} onRetry={() => refetch()} />;
  const editable = can('partners:write');
  const propOptions = (props.data?.content ?? []).map((x) => ({ value: x.id, label: x.name }));
  const bookingCols: Column<Booking>[] = [
    { key: 'n', header: 'Booking', primary: true, cell: (b) => <div><p className="font-medium">{b.bookingNumber}</p><p className="text-xs text-muted">{b.customerName}</p></div> },
    { key: 'p', header: 'Property', cell: (b) => `${b.propertyName} · ${b.roomNumber}/${b.bedLabel}` },
    { key: 'm', header: 'Move-in', cell: (b) => formatDate(b.moveInDate) },
    { key: 'a', header: 'Partner ack.', cell: (b) => (b.partnerAcknowledgement ? <StatusBadge status={b.partnerAcknowledgement} /> : '—') },
    { key: 's', header: 'Status', cell: (b) => <StatusBadge status={b.status} label={BOOKING_STATUS_LABELS[b.status]} /> },
  ];
  const stmtCols: Column<CommissionStatement>[] = [
    { key: 'n', header: 'Statement', primary: true, cell: (s) => <div><p className="font-medium">{formatMonth(s.period)}</p><p className="text-xs text-muted">{s.statementNumber}</p></div> },
    { key: 'b', header: 'Bookings', cell: (s) => s.bookingsCount },
    { key: 'g', header: 'Collections', cell: (s) => formatMoney(s.grossCollections) },
    { key: 'c', header: 'Commission', cell: (s) => formatMoney(s.commissionAmount) },
    { key: 'p', header: 'Payout', cell: (s) => formatMoney(s.payoutAmount) },
    { key: 's', header: 'Status', cell: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div>
      <PageHeader back={{ to: '/admin/partners', label: 'Partners' }} title={p.displayName} description={`${p.code} · ${p.city}`} eyebrow={<StatusBadge status={p.status} />} />
      {perf.data && (
        <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Occupancy" value={formatPercent(perf.data.occupancyRate)} hint={`${perf.data.occupiedBeds}/${perf.data.totalBeds} beds · ${perf.data.totalProperties} properties`} tone="brand" />
          <StatCard label="Pending booking requests" value={perf.data.pendingBookingRequests} hint={perf.data.avgAcknowledgementHours != null ? `Avg. acknowledgement ${perf.data.avgAcknowledgementHours.toFixed(1)} h` : undefined} />
          <StatCard label="Pending payouts" value={formatMoney(perf.data.pendingPayouts)} />
          <StatCard label="Open escalations" value={perf.data.openIssues} hint={perf.data.averageTicketRating != null ? `Avg. ticket rating ${perf.data.averageTicketRating.toFixed(1)}/5` : undefined} />
        </div>
      )}
      <Tabs value={tab} onValueChange={(t) => setParams({ tab: t }, { replace: true })}>
        <TabsList>
          {[['lifecycle', 'Life cycle'], ['profile', 'Profile & agreement'], ['properties', 'Properties'], ['availability', 'Availability'], ['bookings', 'Bookings'], ['payments', 'Payments'], ['performance', 'Performance'], ['escalations', 'Escalations'], ['review', 'Review & renewal']].map(([v, l]) => <TabsTrigger key={v} value={v!}>{l}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="lifecycle"><LifecycleTab p={p} editable={editable} /></TabsContent>
        <TabsContent value="profile">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card><CardHeader><CardTitle>Contacts</CardTitle></CardHeader><CardContent><ul className="divide-y divide-line">{p.contacts.map((c) => (
              <li key={c.id} className="py-2.5 text-sm"><p className="font-medium">{c.name} {c.isPrimary && <Badge tone="brand">Primary</Badge>}</p><p className="text-muted">{c.role} · <a href={`tel:${c.phone}`} className="text-brand-700">{c.phone}</a>{c.email && ` · ${c.email}`}</p></li>
            ))}</ul><p className="mt-3 text-xs text-muted">Bank details on file: {p.bankDetailsOnFile ? 'Yes' : 'No'} (held by the backend, never shown in full).</p></CardContent></Card>
            <Card><CardHeader><CardTitle>Agreement</CardTitle>{p.agreement && <StatusBadge status={p.agreement.status} />}</CardHeader><CardContent>
              {!p.agreement ? <p className="text-sm text-muted">No agreement recorded.</p> : (
                <><KeyValue items={[{ label: 'Reference', value: p.agreement.reference }, { label: 'Term', value: `${formatDate(p.agreement.startDate)} – ${formatDate(p.agreement.endDate)}` }, { label: 'Commercial terms', value: p.agreement.commercialTerms }]} cols={1} />
                  {p.agreement.documents.map((d) => <p key={d.id} className="mt-2 flex items-center justify-between text-sm">{d.name}<StatusBadge status={d.status} /></p>)}</>
              )}
              {p.onboardingLeadId && <p className="mt-3 text-sm"><Link className="text-brand-700 hover:underline" to={`/admin/partner-onboarding/${p.onboardingLeadId}`}>View onboarding record</Link></p>}
            </CardContent></Card>
          </div>
        </TabsContent>
        <TabsContent value="properties">
          {!props.data?.content.length ? <EmptyState title="No properties linked" description="Add a Beyond property under Properties and link it to this partner." action={can('property:write') ? <Button asChild><Link to="/admin/properties/new">Add property</Link></Button> : undefined} /> : (
            <div className="grid gap-3 md:grid-cols-2">{props.data.content.map((x) => (
              <Link key={x.id} to={`/admin/properties/${x.id}`} className="rounded-2xl border border-line bg-white p-4 shadow-card hover:shadow-pop"><div className="flex items-center justify-between gap-2"><p className="font-semibold">{x.name}</p><CategoryBadge category={x.category} /></div><p className="mt-1 text-sm text-muted">{x.address.locality} · {x.availableBeds}/{x.totalBeds} beds free · <StatusBadge status={x.status} /></p></Link>
            ))}</div>
          )}
        </TabsContent>
        <TabsContent value="availability">
          <Card><CardHeader><CardTitle>Availability updates from partner</CardTitle></CardHeader><CardContent>
            {!avail.data?.length ? <p className="text-sm text-muted">No updates submitted.</p> : (
              <ul className="divide-y divide-line">{avail.data.map((a) => (
                <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="font-medium">{a.propertyName}: {a.availableBeds} beds available</p><p className="text-xs text-muted">{a.submittedBy} · {formatDateTime(a.submittedAt)}{a.note && ` · “${a.note}”`}</p></div>
                  {a.verified ? <Badge tone="success">Verified</Badge> : editable ? <Button size="sm" variant="secondary" onClick={() => verify.mutate(a.id)}>Mark verified</Button> : <Badge tone="warning">Not verified</Badge>}
                </li>
              ))}</ul>
            )}
            <p className="mt-3 text-xs text-muted">Verifying confirms the figures were checked against the bed map. Bed statuses themselves change only through bookings or property management.</p>
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="bookings"><DataTable columns={bookingCols} data={bookings.data} isLoading={bookings.isLoading} error={bookings.error} rowKey={(b) => b.id} rowLink={(b) => `/admin/bookings/${b.id}`} empty={{ title: 'No bookings yet' }} /></TabsContent>
        <TabsContent value="payments"><DataTable columns={stmtCols} data={statements.data} isLoading={statements.isLoading} error={statements.error} rowKey={(s) => s.id} empty={{ title: 'No commission statements' }} />
          <p className="mt-2 text-xs text-muted">Statement amounts follow a sample basis until the commission model is decided (PD-06). Payouts are recorded under Payments.</p></TabsContent>
        <TabsContent value="performance">
          {perf.data && <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Occupancy"><TrendLine data={perf.data.monthly} xKey="month" series={[{ key: 'occupancyRate', label: 'Occupancy' }]} format="percent" /></ChartCard>
            <ChartCard title="Collections (verified)"><TrendLine data={perf.data.monthly} xKey="month" series={[{ key: 'collections', label: 'Collections' }]} format="money" /></ChartCard>
          </div>}
        </TabsContent>
        <TabsContent value="escalations">
          <Card><CardHeader><CardTitle>Issue log</CardTitle>{editable && <Button size="sm" onClick={() => setIssueOpen(true)} disabled={!propOptions.length}><Plus /> Log escalation</Button>}</CardHeader><CardContent>
            {!issues.data?.length ? <p className="text-sm text-muted">No escalations.</p> : <ul className="divide-y divide-line">{issues.data.map((i) => <IssueRow key={i.id} partnerId={p.id} i={i} editable={editable} />)}</ul>}
          </CardContent></Card>
          {issueOpen && <IssueDialog partnerId={p.id} propertyOptions={propOptions} open={issueOpen} onOpenChange={setIssueOpen} />}
        </TabsContent>
        <TabsContent value="review">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card><CardHeader><CardTitle>Partner reviews</CardTitle></CardHeader><CardContent className="space-y-5">
              {editable && <ReviewForm p={p} />}
              {!p.reviews.length ? <p className="text-sm text-muted">No reviews yet.</p> : <ul className="divide-y divide-line">{p.reviews.map((r) => <li key={r.id} className="py-3"><div className="flex items-center justify-between"><p className="font-medium">{r.period}</p><StarRating size="sm" value={r.rating} /></div><p className="text-sm">{r.summary}</p><p className="text-xs text-muted">{r.reviewedBy} · {formatDate(r.at)}</p></li>)}</ul>}
            </CardContent></Card>
            <Card><CardHeader><CardTitle>Renew / expand</CardTitle></CardHeader><CardContent><RenewalForm p={p} editable={editable} /></CardContent></Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
