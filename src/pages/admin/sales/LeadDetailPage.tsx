import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarPlus, Pencil, Send } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router';
import type { z } from 'zod';
import { KeyValue } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { ActivityTimeline } from '@/components/common/Process';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BOOKING_STATUS_LABELS, GENDER_LABELS, LEAD_SOURCE_LABELS, SHARING_LABELS } from '@/config/catalog';
import { salesProcess } from '@/config/processes';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBooking } from '@/features/bookings/queries';
import { ActivityComposer, AssignControl, OutcomeControl, OUTCOME_LABELS, StageWorkspace } from '@/features/pipeline/PipelineControls';
import { CategoryBadge } from '@/features/properties/components';
import { LeadFields, leadToForm, toLeadInput } from '@/features/sales/leadForm';
import { useLead, useLeadMatches } from '@/features/sales/queries';
import { useAction } from '@/hooks/useMutationToast';
import { leadSchema, type LeadForm } from '@/schemas/admin';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Lead, SalesStage, VisitStatus } from '@/types';
import { formatDate, formatDateTime, formatMoney } from '@/utils/format';

const inv = [qk.leads];

function EditLeadDialog({ lead, open, onOpenChange }: { lead: Lead; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<z.input<typeof leadSchema>, unknown, LeadForm>({ resolver: zodResolver(leadSchema), values: leadToForm(lead) });
  const save = useAction((v: LeadForm) => { const { note: _n, ...input } = toLeadInput(v); return api.sales.update(lead.id, input); }, { success: 'Lead updated', invalidate: inv, onSuccess: () => onOpenChange(false) });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="sm:max-w-2xl">
      <DialogHeader><DialogTitle>Edit lead & requirements</DialogTitle></DialogHeader>
      <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
        <LeadFields register={register} errors={errors} />
        <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={save.isPending}>Save</Button></div>
      </form>
    </DialogContent></Dialog>
  );
}

function MatchPanel({ lead, editable }: { lead: Lead; editable: boolean }) {
  const matches = useLeadMatches(lead.id);
  const [picked, setPicked] = useState<string[]>(lead.presentedPropertyIds);
  const [channel, setChannel] = useState('WhatsApp');
  const present = useAction(() => api.sales.presentProperties(lead.id, picked, channel), { success: 'Presentation logged', invalidate: inv });
  return (
    <Card><CardHeader><CardTitle>Matching properties</CardTitle><span className="text-xs text-muted">Sales-ready, within budget, with a free bed</span></CardHeader><CardContent>
      {matches.isLoading ? <p className="text-sm text-muted">Finding matches…</p> : !matches.data?.length ? <p className="text-sm text-muted">No properties match the current requirements. Widen the budget or location.</p> : (
        <ul className="divide-y divide-line">{matches.data.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5">
            <Checkbox aria-label={`Select ${p.name}`} disabled={!editable} checked={picked.includes(p.id)} onCheckedChange={(v) => setPicked(v ? [...picked, p.id] : picked.filter((x) => x !== p.id))} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium"><Link to={`/spaces/${p.slug}`} target="_blank" className="hover:text-brand-700">{p.name}</Link></p><p className="text-xs text-muted">{p.address.locality} · from {p.startingPrice ? formatMoney(p.startingPrice) : '—'} · {p.availableBeds} beds free</p></div>
            <CategoryBadge category={p.category} />{lead.presentedPropertyIds.includes(p.id) && <Badge tone="success">Presented</Badge>}
          </li>
        ))}</ul>
      )}
      {editable && !!matches.data?.length && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <NativeSelect aria-label="Channel" className="sm:w-40" value={channel} onChange={(e) => setChannel(e.target.value)} options={['WhatsApp', 'Email', 'Call', 'In person'].map((c) => ({ value: c, label: c }))} />
          <Button size="sm" disabled={!picked.length} loading={present.isPending} onClick={() => present.mutate(undefined)}><Send /> Log presentation ({picked.length})</Button>
        </div>
      )}
    </CardContent></Card>
  );
}

function VisitsPanel({ lead, editable }: { lead: Lead; editable: boolean }) {
  const options = lead.presentedPropertyIds.length ? lead.presentedPropertyIds : lead.matchedPropertyIds;
  const matches = useLeadMatches(lead.id);
  const names = new Map((matches.data ?? []).map((p) => [p.id, p.name]));
  const [v, setV] = useState({ propertyId: options[0] ?? '', at: '' });
  const schedule = useAction(() => api.sales.scheduleVisit(lead.id, v.propertyId, new Date(v.at).toISOString()), { success: 'Visit scheduled', invalidate: inv, onSuccess: () => setV({ ...v, at: '' }) });
  const update = useAction(({ visitId, status, feedback }: { visitId: string; status: VisitStatus; feedback?: string }) => api.sales.updateVisit(lead.id, visitId, status, feedback), { success: 'Visit updated', invalidate: inv });
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  return (
    <Card><CardHeader><CardTitle>Visits</CardTitle></CardHeader><CardContent className="space-y-4">
      {!lead.visits.length ? <p className="text-sm text-muted">No visits yet.</p> : (
        <ul className="divide-y divide-line">{lead.visits.map((x) => (
          <li key={x.id} className="py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">{x.propertyName} · {formatDateTime(x.scheduledAt)}</p><StatusBadge status={x.status} /></div>
            {x.feedback && <p className="text-sm text-muted">Response: {x.feedback}</p>}
            {editable && x.status === 'SCHEDULED' && (
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <Input aria-label="Customer response" className="sm:flex-1" value={feedback[x.id] ?? ''} onChange={(e) => setFeedback({ ...feedback, [x.id]: e.target.value })} placeholder="Customer response after the visit" />
                <Button size="sm" variant="secondary" onClick={() => update.mutate({ visitId: x.id, status: 'COMPLETED', feedback: feedback[x.id] })}>Completed</Button>
                <Button size="sm" variant="ghost" onClick={() => update.mutate({ visitId: x.id, status: 'NO_SHOW' })}>No-show</Button>
                <Button size="sm" variant="ghost" onClick={() => update.mutate({ visitId: x.id, status: 'CANCELLED' })}>Cancel</Button>
              </div>
            )}
          </li>
        ))}</ul>
      )}
      {editable && (
        options.length ? (
          <form className="flex flex-col gap-2 border-t border-line pt-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); schedule.mutate(undefined); }}>
            <NativeSelect aria-label="Property" className="sm:flex-1" value={v.propertyId} onChange={(e) => setV({ ...v, propertyId: e.target.value })} options={options.map((id) => ({ value: id, label: names.get(id) ?? id }))} />
            <Input aria-label="Visit time" type="datetime-local" className="sm:w-56" value={v.at} onChange={(e) => setV({ ...v, at: e.target.value })} />
            <Button size="sm" type="submit" disabled={!v.propertyId || !v.at} loading={schedule.isPending}><CalendarPlus /> Schedule</Button>
          </form>
        ) : <p className="text-xs text-muted">Match or present properties before scheduling a visit.</p>
      )}
    </CardContent></Card>
  );
}

function FollowUpsPanel({ lead, editable }: { lead: Lead; editable: boolean }) {
  const [v, setV] = useState({ dueAt: '', note: '' });
  const add = useAction(() => api.sales.addFollowUp(lead.id, new Date(v.dueAt).toISOString(), v.note), { success: 'Follow-up scheduled', invalidate: inv, onSuccess: () => setV({ dueAt: '', note: '' }) });
  const done = useAction((fid: string) => api.sales.completeFollowUp(lead.id, fid), { success: 'Follow-up completed', invalidate: inv });
  return (
    <Card><CardHeader><CardTitle>Follow-ups</CardTitle></CardHeader><CardContent className="space-y-3">
      {!lead.followUps.length ? <p className="text-sm text-muted">No follow-ups scheduled.</p> : (
        <ul className="space-y-2">{lead.followUps.map((x) => (
          <li key={x.id} className="flex items-center gap-3 text-sm"><Checkbox aria-label="Done" checked={x.done} disabled={x.done || !editable} onCheckedChange={() => done.mutate(x.id)} /><span className={x.done ? 'text-muted line-through' : ''}>{formatDateTime(x.dueAt)} · {x.note}</span></li>
        ))}</ul>
      )}
      {editable && (
        <form className="flex flex-col gap-2 border-t border-line pt-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); add.mutate(undefined); }}>
          <Input aria-label="Due" type="datetime-local" className="sm:w-56" value={v.dueAt} onChange={(e) => setV({ ...v, dueAt: e.target.value })} />
          <Input aria-label="Follow-up note" className="sm:flex-1" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} placeholder="Objection / next step" />
          <Button size="sm" type="submit" disabled={!v.dueAt || !v.note.trim()} loading={add.isPending}>Add</Button>
        </form>
      )}
    </CardContent></Card>
  );
}

function BookingPanel({ lead, editable }: { lead: Lead; editable: boolean }) {
  const { data: b } = useBooking(lead.bookingId);
  return (
    <Card><CardHeader><CardTitle>Booking</CardTitle></CardHeader><CardContent>
      {lead.bookingId ? (
        b ? <div className="flex flex-wrap items-center justify-between gap-2"><div><Link to={`/admin/bookings/${b.id}`} className="font-medium text-brand-700 hover:underline">{b.bookingNumber}</Link><p className="text-xs text-muted">{b.propertyName} · Room {b.roomNumber} · Bed {b.bedLabel} · move-in {formatDate(b.moveInDate)}</p></div><span className="flex gap-1.5"><StatusBadge status={b.status} label={BOOKING_STATUS_LABELS[b.status]} /><StatusBadge status={b.paymentStatus} /></span></div> : <p className="text-sm text-muted">Loading booking…</p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted">Create the booking with the selected property, room/bed and move-in date. It is confirmed only after availability is confirmed and payment is verified.</p>
          {editable && <Button asChild size="sm"><Link to={`/admin/bookings/new?leadId=${lead.id}`}>Create booking</Link></Button>}</div>
      )}
    </CardContent></Card>
  );
}

export default function LeadDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const { data: l, isLoading, error, refetch } = useLead(id);
  const move = useAction((stage: SalesStage) => api.sales.moveStage(id!, stage), { success: 'Stage updated', invalidate: inv });
  const toggle = useAction(({ stage, itemId, done }: { stage: SalesStage; itemId: string; done: boolean }) => api.sales.toggleChecklist(id!, stage, itemId, done), { invalidate: inv });
  const activity = useAction((a: Parameters<typeof api.sales.addActivity>[1]) => api.sales.addActivity(id!, a), { success: 'Activity logged', invalidate: inv });
  const assign = useAction((emp: string) => api.sales.assign(id!, emp), { success: 'Lead assigned', invalidate: inv });
  const outcome = useAction(({ o, r }: { o: Lead['outcome']; r?: string }) => api.sales.setOutcome(id!, o, r), { success: 'Outcome updated', invalidate: inv });

  if (isLoading) return <PageSkeleton />;
  if (error || !l) return <ErrorState error={error} onRetry={() => refetch()} />;
  const editable = can('sales:write') && (l.outcome === 'OPEN' || l.outcome === 'ON_HOLD');
  const idx = salesProcess.stages.findIndex((s) => s.key === l.stage);
  const reached = (k: SalesStage) => idx >= salesProcess.stages.findIndex((s) => s.key === k);
  const r = l.requirements;

  return (
    <div>
      <PageHeader back={{ to: '/admin/sales', label: 'Sales CRM' }} title={l.name} description={`${l.code} · ${LEAD_SOURCE_LABELS[l.source]} · created ${formatDate(l.createdAt)}`}
        eyebrow={<StatusBadge status={l.outcome} label={OUTCOME_LABELS[l.outcome]} />}
        actions={editable ? <Button variant="secondary" onClick={() => setEditOpen(true)}><Pencil /> Edit</Button> : undefined} />
      {l.outcome === 'LOST' && l.lostReason && <p className="mb-4 rounded-xl bg-danger-50 p-3 text-sm text-danger-600">Lost: {l.lostReason}</p>}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <StageWorkspace process={salesProcess} current={l.stage} stages={l.stages} editable={editable} moving={move.isPending} onMove={(s) => move.mutateAsync(s)} onToggle={(stage, itemId, done) => toggle.mutate({ stage, itemId, done })} />
          {reached('MATCH') && <MatchPanel lead={l} editable={editable} />}
          {reached('VISIT') && <VisitsPanel lead={l} editable={editable} />}
          {reached('FOLLOW_UP') && <FollowUpsPanel lead={l} editable={editable} />}
          {reached('BOOKING') && <BookingPanel lead={l} editable={editable} />}
        </div>
        <div className="space-y-5">
          <Card><CardHeader><CardTitle>Contact & requirement</CardTitle></CardHeader><CardContent>
            <KeyValue cols={1} items={[
              { label: 'Phone', value: <a href={`tel:${l.phone}`} className="text-brand-700">{l.phone}</a> }, { label: 'Email', value: l.email ?? '—' },
              { label: 'Segment', value: `${l.segment}${l.organisation ? ` · ${l.organisation}` : ''}` },
              { label: 'Budget', value: r.budgetMin || r.budgetMax ? `${r.budgetMin ? formatMoney(r.budgetMin) : ''} – ${r.budgetMax ? formatMoney(r.budgetMax) : ''}` : '—' },
              { label: 'Location', value: [r.preferredLocality, r.preferredCity].filter(Boolean).join(', ') || '—' }, { label: 'Move-in', value: r.moveInDate ? formatDate(r.moveInDate) : '—' },
              { label: 'Sharing', value: r.sharing ? SHARING_LABELS[r.sharing] : '—' }, { label: 'Gender preference', value: r.genderPreference ? GENDER_LABELS[r.genderPreference] : '—' },
              { label: 'Preferences', value: r.preferences ?? '—' },
            ]} />
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Owner & outcome</CardTitle></CardHeader><CardContent className="space-y-3">
            <div className="space-y-1"><Label>Assigned to</Label><AssignControl value={l.assignedTo} disabled={!can('sales:assign')} onChange={(e) => assign.mutate(e)} /></div>
            {can('sales:write') && l.outcome !== 'WON' && <OutcomeControl value={l.outcome} onChange={(o, reason) => outcome.mutateAsync({ o, r: reason })} />}
            <p className="text-xs text-muted">A lead is marked won automatically when its booking is confirmed.</p>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Activity</CardTitle></CardHeader><CardContent className="space-y-5">
            {can('sales:write') && <ActivityComposer busy={activity.isPending} onSubmit={(a) => activity.mutateAsync(a)} />}
            <ActivityTimeline items={l.activities} />
          </CardContent></Card>
        </div>
      </div>
      {editOpen && <EditLeadDialog lead={l} open={editOpen} onOpenChange={setEditOpen} />}
    </div>
  );
}
