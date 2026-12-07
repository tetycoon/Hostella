import { ArrowRight, Siren } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { KeyValue, StarRating } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { ActivityTimeline, StageStepper } from '@/components/common/Process';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TICKET_CATEGORY_LABELS, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from '@/config/catalog';
import { customerRelationshipProcess } from '@/config/processes';
import { useAuth } from '@/features/auth/AuthProvider';
import { ActivityComposer, AssignControl } from '@/features/pipeline/PipelineControls';
import { useTicket } from '@/features/support/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { CrmStage, Ticket, TicketStatus } from '@/types';
import { formatDateTime } from '@/utils/format';

const inv = [qk.tickets, qk.dashboard, qk.partners];

function EscalateDialog({ t, open, onOpenChange }: { t: Ticket; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [to, setTo] = useState(t.partnerInvolved ? 'Partner' : 'Operations Manager');
  const [reason, setReason] = useState('');
  const esc = useAction(() => api.tickets.escalate(t.id, to, reason), { success: 'Escalated', invalidate: inv, onSuccess: () => onOpenChange(false) });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
      <DialogHeader><DialogTitle>Escalate ticket</DialogTitle></DialogHeader>
      <div className="grid gap-3">
        <div className="space-y-1"><Label htmlFor="es-to">Escalate to</Label><Input id="es-to" list="es-options" value={to} onChange={(e) => setTo(e.target.value)} /><datalist id="es-options">{['Property Manager', 'Operations Manager', 'Partner', 'Admin'].map((o) => <option key={o} value={o} />)}</datalist>
          <p className="text-xs text-muted">The escalation matrix is not yet defined (PD-18). Escalating to “Partner” also logs an issue with the partner.</p></div>
        <div className="space-y-1"><Label htmlFor="es-r">Reason</Label><Textarea id="es-r" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!to.trim() || !reason.trim()} loading={esc.isPending} onClick={() => esc.mutate(undefined)}>Escalate</Button></div>
      </div>
    </DialogContent></Dialog>
  );
}

export default function TicketAdminDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [escOpen, setEscOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const { data: t, isLoading, error, refetch } = useTicket(id);
  const status = useAction((s: TicketStatus) => api.tickets.setStatus(id!, s), { success: 'Status updated', invalidate: inv });
  const stage = useAction((s: CrmStage) => api.tickets.moveStage(id!, s), { success: 'Stage updated', invalidate: inv });
  const assign = useAction((e: string) => api.tickets.assign(id!, e), { success: 'Assigned', invalidate: inv });
  const resolve = useAction(() => api.tickets.resolve(id!, notes), { success: 'Ticket resolved; resident notified', invalidate: inv, onSuccess: () => setNotes('') });
  const activity = useAction((a: Parameters<typeof api.tickets.addActivity>[1]) => api.tickets.addActivity(id!, a), { success: 'Logged', invalidate: inv });

  if (isLoading) return <PageSkeleton />;
  if (error || !t) return <ErrorState error={error} onRetry={() => refetch()} />;
  const editable = can('tickets:write');
  const idx = customerRelationshipProcess.stages.findIndex((s) => s.key === t.stage);
  const next = customerRelationshipProcess.stages[idx + 1];
  const resolved = t.status === 'RESOLVED';

  return (
    <div>
      <PageHeader back={{ to: '/admin/support', label: 'Support & CRM' }} title={t.subject} description={`${t.ticketNumber} · raised ${formatDateTime(t.createdAt)}`}
        eyebrow={<span className="flex gap-1.5"><StatusBadge status={t.status} label={TICKET_STATUS_LABELS[t.status]} /><StatusBadge status={t.priority} label={TICKET_PRIORITY_LABELS[t.priority]} />{t.partnerInvolved && <Badge tone="brand">Partner property</Badge>}</span>}
        actions={editable && !resolved ? <Button variant="secondary" onClick={() => setEscOpen(true)}><Siren /> Escalate</Button> : undefined} />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card><CardContent className="pt-5">
            <StageStepper process={customerRelationshipProcess} current={t.stage} />
            {editable && next && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <Button size="sm" variant="secondary" loading={stage.isPending} onClick={() => stage.mutate(next.key)}>Move to {next.label} <ArrowRight /></Button>
                <span className="text-xs text-muted">Checkpoint: {customerRelationshipProcess.stages[idx]!.checkpoint}{customerRelationshipProcess.stages[idx]!.proposed && ' (proposed, PD-03)'}</span>
              </div>
            )}
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Request</CardTitle></CardHeader><CardContent>
            <p className="text-sm whitespace-pre-line">{t.description}</p>
            {t.resolutionNotes && <div className="mt-4 rounded-xl bg-success-50 p-3 text-sm"><b className="block text-success-700">Resolution · {t.resolvedAt && formatDateTime(t.resolvedAt)}</b>{t.resolutionNotes}</div>}
            {editable && !resolved && (
              <form className="mt-4 space-y-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); resolve.mutate(undefined); }}>
                <Label htmlFor="rs-n">Resolve with notes</Label>
                <Textarea id="rs-n" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What was done to fix it" />
                <Button type="submit" size="sm" disabled={!notes.trim()} loading={resolve.isPending}>Mark resolved</Button>
              </form>
            )}
          </CardContent></Card>
          {t.escalations.length > 0 && <Card><CardHeader><CardTitle>Escalations</CardTitle></CardHeader><CardContent><ul className="space-y-2">{t.escalations.map((e) => <li key={e.id} className="text-sm"><Badge tone="danger">L{e.level}</Badge> <b>{e.to}</b> · {e.reason} <span className="text-xs text-muted">· {formatDateTime(e.at)}</span></li>)}</ul></CardContent></Card>}
          <Card><CardHeader><CardTitle>Activity & customer messages</CardTitle></CardHeader><CardContent className="space-y-5">
            {editable && <ActivityComposer busy={activity.isPending} onSubmit={(a) => activity.mutateAsync(a)} />}
            <ActivityTimeline items={t.activities} />
          </CardContent></Card>
        </div>
        <div className="space-y-5">
          <Card><CardHeader><CardTitle>Details</CardTitle></CardHeader><CardContent className="space-y-3">
            <KeyValue cols={1} items={[
              { label: 'Resident', value: t.customerName }, { label: 'Property', value: <Link className="text-brand-700 hover:underline" to={`/admin/properties/${t.propertyId}`}>{t.propertyName}</Link> },
              { label: 'Booking', value: t.bookingId ? <Link className="text-brand-700 hover:underline" to={`/admin/bookings/${t.bookingId}`}>View booking</Link> : '—' },
              { label: 'Category', value: TICKET_CATEGORY_LABELS[t.category] },
            ]} />
            <div className="space-y-1"><Label>Owner</Label><AssignControl value={t.assignedTo} disabled={!can('tickets:assign')} onChange={(e) => assign.mutate(e)} /></div>
            <div className="space-y-1"><Label htmlFor="tk-st">Status</Label><NativeSelect id="tk-st" disabled={!editable} value={t.status} onChange={(e) => status.mutate(e.target.value as TicketStatus)} options={(['OPEN', 'IN_PROGRESS', 'WAITING', 'RESOLVED'] as const).map((s) => ({ value: s, label: TICKET_STATUS_LABELS[s] }))} /><p className="text-xs text-muted">Use “Waiting” while waiting on the resident or partner.</p></div>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Feedback</CardTitle></CardHeader><CardContent>
            {t.feedback ? <><StarRating value={t.feedback.rating} /><p className="mt-2 text-sm">{t.feedback.comment ?? 'No comment'}</p></> : <p className="text-sm text-muted">{resolved ? 'Waiting for the resident to rate the resolution.' : 'Requested after resolution.'}</p>}
          </CardContent></Card>
        </div>
      </div>
      {escOpen && <EscalateDialog t={t} open={escOpen} onOpenChange={setEscOpen} />}
    </div>
  );
}
