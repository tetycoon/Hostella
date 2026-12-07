import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { KeyValue, StarRating } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { ActivityTimeline } from '@/components/common/Process';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { customerOnboardingProcess } from '@/config/processes';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBooking } from '@/features/bookings/queries';
import { useOnboardingCase } from '@/features/onboarding/queries';
import { ActivityComposer, AssignControl, StageWorkspace } from '@/features/pipeline/PipelineControls';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { OnboardingCase } from '@/types';
import { formatDate, formatDateTime } from '@/utils/format';

const inv = [qk.onboarding, qk.bookings, qk.properties, qk.dashboard];

function WelcomeInfoForm({ c, editable }: { c: OnboardingCase; editable: boolean }) {
  const [v, setV] = useState({ wifiNetwork: '', accessInstructions: '', contactPerson: '', notes: '', ...c.welcomeInfo });
  const save = useAction(() => api.onboarding.saveWelcomeInfo(c.id, v), { success: 'Welcome information saved', invalidate: inv });
  return (
    <Card><CardHeader><CardTitle>Welcome information</CardTitle><span className="text-xs text-muted">Shown to the resident under Check-in Info</span></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1"><Label htmlFor="wi-w">Wi-Fi network name</Label><Input id="wi-w" disabled={!editable} value={v.wifiNetwork} onChange={(e) => setV({ ...v, wifiNetwork: e.target.value })} /><p className="text-xs text-muted">Share passwords in person, not here.</p></div>
      <div className="space-y-1"><Label htmlFor="wi-c">On-site contact</Label><Input id="wi-c" disabled={!editable} value={v.contactPerson} onChange={(e) => setV({ ...v, contactPerson: e.target.value })} placeholder="Name · role" /></div>
      <div className="space-y-1 sm:col-span-2"><Label htmlFor="wi-a">Access instructions</Label><Textarea id="wi-a" rows={2} disabled={!editable} value={v.accessInstructions} onChange={(e) => setV({ ...v, accessInstructions: e.target.value })} /></div>
      <div className="space-y-1 sm:col-span-2"><Label htmlFor="wi-n">Other notes</Label><Textarea id="wi-n" rows={2} disabled={!editable} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></div>
      {editable && <Button size="sm" className="justify-self-start" onClick={() => save.mutate(undefined)} loading={save.isPending}>Save</Button>}
    </CardContent></Card>
  );
}

function CheckInDialog({ c, open, onOpenChange }: { c: OnboardingCase; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [identityVerified, setIdentity] = useState(false);
  const [handoverNotes, setNotes] = useState('');
  const rec = useAction(() => api.onboarding.recordCheckIn(c.id, { identityVerified, handoverNotes: handoverNotes || undefined }), { success: 'Check-in recorded', invalidate: inv, onSuccess: () => onOpenChange(false) });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
      <DialogHeader><DialogTitle>Record check-in</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <label className="flex items-start gap-2 text-sm"><Checkbox checked={identityVerified} onCheckedChange={(v) => setIdentity(v === true)} className="mt-0.5" />I have verified the resident's identity in person against the KYC on file.</label>
        <div className="space-y-1"><Label htmlFor="ci-n">Handover notes</Label><Textarea id="ci-n" rows={3} value={handoverNotes} onChange={(e) => setNotes(e.target.value)} placeholder="Keys/cards issued, room condition, meter reading…" /></div>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!identityVerified} loading={rec.isPending} onClick={() => rec.mutate(undefined)}>Record check-in</Button></div>
      </div>
    </DialogContent></Dialog>
  );
}

export default function OnboardingDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [checkInOpen, setCheckInOpen] = useState(false);
  const { data: c, isLoading, error, refetch } = useOnboardingCase(id);
  const booking = useBooking(c?.bookingId);
  const advance = useAction(() => api.onboarding.advance(id!), { success: 'Stage completed', invalidate: inv });
  const toggle = useAction(({ stage, itemId, done }: { stage: OnboardingCase['currentStage']; itemId: string; done: boolean }) => api.onboarding.toggleChecklist(id!, stage, itemId, done), { invalidate: inv });
  const kyc = useAction(({ docId, status, note }: { docId: string; status: 'VERIFIED' | 'REJECTED'; note?: string }) => api.onboarding.setKycStatus(id!, docId, status, note), { success: 'Document updated', invalidate: [...inv, qk.customers] });
  const activity = useAction((a: Parameters<typeof api.onboarding.addActivity>[1]) => api.onboarding.addActivity(id!, a), { success: 'Activity logged', invalidate: inv });
  const assign = useAction((emp: string) => api.onboarding.assign(id!, emp), { success: 'Assigned', invalidate: inv });

  if (isLoading) return <PageSkeleton />;
  if (error || !c) return <ErrorState error={error} onRetry={() => refetch()} />;
  const editable = can('onboarding:write');
  const lastStage = customerOnboardingProcess.stages.at(-1)!.key;
  const finished = c.currentStage === lastStage && c.stages.at(-1)?.status === 'COMPLETED';

  return (
    <div>
      <PageHeader back={{ to: '/admin/onboarding', label: 'Customer Onboarding' }} title={c.customerName} description={`${c.code} · ${c.propertyName} · move-in ${formatDate(c.moveInDate)}`}
        eyebrow={<span className="flex gap-1.5">{booking.data && <StatusBadge status={booking.data.status} />}{c.checkIn && <Badge tone="success">Checked in</Badge>}{finished && <Badge tone="success">Onboarding complete</Badge>}</span>}
        actions={editable && c.currentStage === 'CHECK_IN' && !c.checkIn ? <Button onClick={() => setCheckInOpen(true)}>Record check-in</Button> : undefined} />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <StageWorkspace process={customerOnboardingProcess} current={c.currentStage} stages={c.stages} editable={editable && !finished} allowBack={false} moving={advance.isPending}
            onMove={() => advance.mutateAsync(undefined)} onToggle={(stage, itemId, done) => toggle.mutate({ stage, itemId, done })}
            footer={(stage) => (editable && stage === lastStage && stage === c.currentStage && !finished ? <ConfirmDialog trigger={<Button>Complete onboarding</Button>} title="Complete onboarding?" description="Requires every review item to be ticked. The resident moves to Customer Relationship (support)." onConfirm={() => advance.mutateAsync(undefined)} /> : null)} />
          <Card><CardHeader><CardTitle>KYC documents</CardTitle><span className="text-xs text-muted">Required list pending confirmation (PD-09)</span></CardHeader><CardContent>
            {!c.kycDocuments.length ? <p className="text-sm text-muted">No documents requested.</p> : (
              <ul className="divide-y divide-line">{c.kycDocuments.map((d) => (
                <li key={d.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="font-medium">{d.category}</p><p className="text-xs text-muted">{d.status === 'REQUIRED' ? 'Awaiting upload from resident' : d.name}{d.uploadedAt && ` · ${formatDateTime(d.uploadedAt)}`}{d.verifiedBy && ` · verified by ${d.verifiedBy}`}{d.note && ` · ${d.note}`}</p></div>
                  <div className="flex items-center gap-2"><StatusBadge status={d.status} />
                    {editable && d.status === 'SUBMITTED' && <>
                      <Button size="sm" variant="secondary" onClick={() => kyc.mutate({ docId: d.id, status: 'VERIFIED' })}>Verify</Button>
                      <ConfirmDialog trigger={<Button size="sm" variant="ghost">Reject</Button>} title="Reject document?" description="The resident is asked to upload it again." tone="danger" withNote={{ label: 'Reason (shown to resident)', required: true }} onConfirm={(note) => kyc.mutateAsync({ docId: d.id, status: 'REJECTED', note })} />
                    </>}
                  </div>
                </li>
              ))}</ul>
            )}
            <p className="mt-3 text-xs text-muted">Document files are opened through short-lived links issued by the backend. They are never cached in the browser.</p>
          </CardContent></Card>
          <WelcomeInfoForm c={c} editable={editable} />
        </div>
        <div className="space-y-5">
          <Card><CardHeader><CardTitle>Case</CardTitle></CardHeader><CardContent className="space-y-3">
            <KeyValue cols={1} items={[
              { label: 'Booking', value: <Link className="text-brand-700 hover:underline" to={`/admin/bookings/${c.bookingId}`}>{c.bookingNumber}</Link> },
              { label: 'Room / bed', value: booking.data ? `Room ${booking.data.roomNumber} · Bed ${booking.data.bedLabel}` : '—' },
              { label: 'Payment', value: booking.data ? <StatusBadge status={booking.data.paymentStatus} /> : '—' },
              { label: 'Check-in', value: c.checkIn ? `${formatDateTime(c.checkIn.at)} by ${c.checkIn.by}` : 'Not yet' },
              ...(c.checkIn?.handoverNotes ? [{ label: 'Handover notes', value: c.checkIn.handoverNotes }] : []),
            ]} />
            <div className="space-y-1"><Label>Owner</Label><AssignControl value={c.assignedTo} disabled={!editable} onChange={(e) => assign.mutate(e)} /></div>
          </CardContent></Card>
          {c.feedback && <Card><CardHeader><CardTitle>Resident feedback</CardTitle></CardHeader><CardContent><StarRating value={c.feedback.rating} /><p className="mt-2 text-sm">{c.feedback.comment ?? 'No comment'}</p><p className="text-xs text-muted">{formatDate(c.feedback.at)}</p></CardContent></Card>}
          <Card><CardHeader><CardTitle>Activity</CardTitle></CardHeader><CardContent className="space-y-5">
            {editable && <ActivityComposer busy={activity.isPending} onSubmit={(a) => activity.mutateAsync(a)} />}
            <ActivityTimeline items={c.activities} />
          </CardContent></Card>
        </div>
      </div>
      {checkInOpen && <CheckInDialog c={c} open={checkInOpen} onOpenChange={setCheckInOpen} />}
    </div>
  );
}
