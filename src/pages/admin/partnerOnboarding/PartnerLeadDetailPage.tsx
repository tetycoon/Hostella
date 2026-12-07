import { CheckCircle2, Store } from 'lucide-react';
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
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { partnerOnboardingProcess } from '@/config/processes';
import { useAuth } from '@/features/auth/AuthProvider';
import { usePartnerLead } from '@/features/partnerOnboarding/queries';
import { ActivityComposer, AssignControl, OutcomeControl, OUTCOME_LABELS, StageWorkspace } from '@/features/pipeline/PipelineControls';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { PartnerLead } from '@/types';
import { formatDate } from '@/utils/format';

type Agreement = NonNullable<PartnerLead['agreement']>;
const inv = [qk.partnerLeads];

function QualificationForm({ l, editable }: { l: PartnerLead; editable: boolean }) {
  const [q, setQ] = useState(l.qualification ?? { commercialFit: false, propertyFit: false, operatorFit: false, notes: '' });
  const save = useAction(() => api.partnerOnboarding.saveQualification(l.id, q), { success: 'Qualification saved', invalidate: inv });
  return (
    <Card><CardHeader><CardTitle>Partner qualification form</CardTitle></CardHeader><CardContent className="space-y-3">
      {(['commercialFit', 'propertyFit', 'operatorFit'] as const).map((k) => (
        <label key={k} className="flex items-center gap-2 text-sm"><Checkbox disabled={!editable} checked={q[k]} onCheckedChange={(v) => setQ({ ...q, [k]: v === true })} />{{ commercialFit: 'Commercial criteria met', propertyFit: 'Property criteria met', operatorFit: 'Operator criteria met' }[k]}</label>
      ))}
      <Textarea aria-label="Qualification notes" disabled={!editable} rows={2} value={q.notes ?? ''} onChange={(e) => setQ({ ...q, notes: e.target.value })} placeholder="Notes" />
      {editable && <Button size="sm" variant="secondary" onClick={() => save.mutate(undefined)} loading={save.isPending}>Save qualification</Button>}
    </CardContent></Card>
  );
}

function AssessmentForm({ l, editable }: { l: PartnerLead; editable: boolean }) {
  const criteria = partnerOnboardingProcess.stages.find((s) => s.key === 'EVALUATE')!.checklist;
  const [scores, setScores] = useState<Record<string, number>>(l.assessment?.scores ?? {});
  const [notes, setNotes] = useState(l.assessment?.notes ?? '');
  const save = useAction(() => api.partnerOnboarding.saveAssessment(l.id, { scores, notes: notes || undefined }), { success: 'Assessment saved', invalidate: inv });
  const scored = criteria.filter((c) => scores[c]);
  const avg = scored.length ? scored.reduce((a, c) => a + scores[c]!, 0) / scored.length : 0;
  return (
    <Card><CardHeader><CardTitle>Property assessment checklist</CardTitle>{avg > 0 && <Badge tone="navy">Average {avg.toFixed(1)} / 5</Badge>}</CardHeader><CardContent className="space-y-2">
      {criteria.map((c) => <div key={c} className="flex items-center justify-between gap-3 text-sm"><span>{c}</span><StarRating size="sm" value={scores[c] ?? 0} onChange={editable ? (v) => setScores({ ...scores, [c]: v }) : undefined} /></div>)}
      <Textarea aria-label="Assessment notes" disabled={!editable} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observations" />
      <p className="text-xs text-muted">Scoring scale and pass mark are not defined in the source documents; scores are recorded for review only.</p>
      {editable && <Button size="sm" variant="secondary" onClick={() => save.mutate(undefined)} loading={save.isPending}>Save assessment</Button>}
    </CardContent></Card>
  );
}

function CommercialsForm({ l, editable }: { l: PartnerLead; editable: boolean }) {
  const [c, setC] = useState(l.commercials ?? { terms: '', pricingNotes: '', paymentTerms: '', responsibilities: '', agreed: false });
  const save = useAction(() => api.partnerOnboarding.saveCommercials(l.id, c), { success: 'Commercials saved', invalidate: inv });
  return (
    <Card><CardHeader><CardTitle>Commercial proposal</CardTitle></CardHeader><CardContent className="grid gap-3">
      <p className="rounded-lg bg-warning-50 p-2.5 text-xs text-warning-600">The commission model is a pending business decision (PD-06). Record the negotiated terms as text.</p>
      {([['terms', 'Commission / commercial terms'], ['pricingNotes', 'Pricing'], ['paymentTerms', 'Payment terms'], ['responsibilities', 'Responsibilities']] as const).map(([k, label]) => (
        <div key={k} className="space-y-1"><Label htmlFor={`cm-${k}`}>{label}</Label><Textarea id={`cm-${k}`} disabled={!editable} rows={2} value={c[k] ?? ''} onChange={(e) => setC({ ...c, [k]: e.target.value })} /></div>
      ))}
      <label className="flex items-center gap-2 text-sm font-medium"><Checkbox disabled={!editable} checked={c.agreed} onCheckedChange={(v) => setC({ ...c, agreed: v === true })} />Both parties have agreed these terms</label>
      {editable && <Button size="sm" variant="secondary" disabled={!c.terms.trim()} onClick={() => save.mutate(undefined)} loading={save.isPending}>Save commercials</Button>}
    </CardContent></Card>
  );
}

function AgreementForm({ l, editable }: { l: PartnerLead; editable: boolean }) {
  const [status, setStatus] = useState<Agreement['status']>(l.agreement?.status ?? 'NOT_SENT');
  const [ref, setRef] = useState(l.agreement?.reference ?? '');
  const save = useAction(() => api.partnerOnboarding.setAgreementStatus(l.id, status, ref || undefined), { success: 'Agreement status updated', invalidate: inv });
  return (
    <Card><CardHeader><CardTitle>Partner agreement</CardTitle>{l.agreement && <StatusBadge status={l.agreement.status} />}</CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1"><Label htmlFor="ag-st">Status</Label><NativeSelect id="ag-st" disabled={!editable} value={status} onChange={(e) => setStatus(e.target.value as Agreement['status'])} options={[{ value: 'NOT_SENT', label: 'Not sent' }, { value: 'SENT', label: 'Sent to partner' }, { value: 'SIGNED', label: 'Signed' }, { value: 'APPROVED', label: 'Approved internally' }]} /></div>
      <div className="space-y-1"><Label htmlFor="ag-ref">Document reference</Label><Input id="ag-ref" disabled={!editable} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. e-sign envelope ID" /></div>
      {l.agreement?.signedAt && <p className="text-xs text-muted sm:col-span-2">Signed {formatDate(l.agreement.signedAt)}</p>}
      {editable && <div className="sm:col-span-2"><Button size="sm" variant="secondary" onClick={() => save.mutate(undefined)} loading={save.isPending}>Update agreement</Button></div>}
    </CardContent></Card>
  );
}

export default function PartnerLeadDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const { data: l, isLoading, error, refetch } = usePartnerLead(id);
  const move = useAction((stage: PartnerLead['currentStage']) => api.partnerOnboarding.moveStage(id!, stage), { success: 'Stage updated', invalidate: inv });
  const toggle = useAction(({ stage, itemId, done }: { stage: PartnerLead['currentStage']; itemId: string; done: boolean }) => api.partnerOnboarding.toggleChecklist(id!, stage, itemId, done), { invalidate: inv });
  const activity = useAction((a: Parameters<typeof api.partnerOnboarding.addActivity>[1]) => api.partnerOnboarding.addActivity(id!, a), { success: 'Activity logged', invalidate: inv });
  const assign = useAction((emp: string) => api.partnerOnboarding.assign(id!, emp), { success: 'Assigned', invalidate: inv });
  const outcome = useAction(({ o, r }: { o: PartnerLead['outcome']; r?: string }) => api.partnerOnboarding.setOutcome(id!, o, r), { success: 'Outcome updated', invalidate: inv });
  const followUp = useAction((d: string | null) => api.partnerOnboarding.setFollowUpDate(id!, d), { success: 'Follow-up updated', invalidate: inv });
  const decisionMaker = useAction((v: boolean) => api.partnerOnboarding.update(id!, { decisionMakerIdentified: v }), { invalidate: inv });
  const convert = useAction(() => api.partnerOnboarding.convertToPartner(id!), { success: (p) => `Partner ${p.code} created`, invalidate: [...inv, qk.partners] });

  if (isLoading) return <PageSkeleton />;
  if (error || !l) return <ErrorState error={error} onRetry={() => refetch()} />;
  const editable = can('partnerOnboarding:write') && (l.outcome === 'OPEN' || l.outcome === 'ON_HOLD');
  const idx = partnerOnboardingProcess.stages.findIndex((s) => s.key === l.currentStage);
  const reached = (k: PartnerLead['currentStage']) => idx >= partnerOnboardingProcess.stages.findIndex((s) => s.key === k);

  return (
    <div>
      <PageHeader back={{ to: '/admin/partner-onboarding', label: 'Partner Onboarding' }} title={l.businessName} description={`${l.code} · ${l.locality}, ${l.city}`}
        eyebrow={<span className="flex gap-1.5"><StatusBadge status={l.outcome} label={OUTCOME_LABELS[l.outcome]} />{l.proposedCategory && <Badge tone="brand">{l.proposedCategory === 'CIRCLE' ? 'Hostella Circle' : 'Hostella Collective'}</Badge>}</span>}
        actions={l.partnerId ? <Button asChild variant="secondary"><Link to={`/admin/partners/${l.partnerId}`}><Store /> View partner</Link></Button>
          : can('partnerOnboarding:write') && reached('ONBOARD') ? <ConfirmDialog trigger={<Button><Store /> Create partner record</Button>} title="Create partner record?" description="Creates the partner account for relationship management. Properties are then added and linked under Properties." confirmLabel="Create partner" onConfirm={() => convert.mutateAsync()} /> : undefined} />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <StageWorkspace process={partnerOnboardingProcess} current={l.currentStage} stages={l.stages} editable={editable} moving={move.isPending}
            onMove={(s) => move.mutateAsync(s)} onToggle={(stage, itemId, done) => toggle.mutate({ stage, itemId, done })} />
          {reached('QUALIFY') && <QualificationForm l={l} editable={editable} />}
          {reached('EVALUATE') && <AssessmentForm l={l} editable={editable} />}
          {reached('COMMERCIALS') && <CommercialsForm l={l} editable={editable} />}
          {reached('AGREEMENT') && <AgreementForm l={l} editable={editable} />}
        </div>
        <div className="space-y-5">
          <Card><CardHeader><CardTitle>Contact</CardTitle></CardHeader><CardContent>
            <KeyValue cols={1} items={[
              { label: 'Contact', value: l.contactName }, { label: 'Phone', value: <a className="text-brand-700" href={`tel:${l.phone}`}>{l.phone}</a> },
              { label: 'Email', value: l.email ?? '—' }, { label: 'Source', value: l.source }, { label: 'Property type', value: l.propertyType }, { label: 'Estimated beds', value: l.estimatedBeds ?? '—' },
            ]} />
            <label className="mt-4 flex items-center gap-2 text-sm"><Checkbox disabled={!editable} checked={l.decisionMakerIdentified} onCheckedChange={(v) => decisionMaker.mutate(v === true)} />Decision-maker identified {l.decisionMakerIdentified && <CheckCircle2 className="size-4 text-success-600" />}</label>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Ownership & follow-up</CardTitle></CardHeader><CardContent className="space-y-3">
            <div className="space-y-1"><Label>Assigned to</Label><AssignControl value={l.assignedTo} disabled={!editable} onChange={(e) => assign.mutate(e)} /></div>
            <div className="space-y-1"><Label htmlFor="pl-fu">Next follow-up</Label><Input id="pl-fu" type="date" disabled={!editable} value={l.followUpDate?.slice(0, 10) ?? ''} onChange={(e) => followUp.mutate(e.target.value || null)} /></div>
            {can('partnerOnboarding:write') && <OutcomeControl value={l.outcome} onChange={(o, r) => outcome.mutateAsync({ o, r })} />}
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Activity</CardTitle></CardHeader><CardContent className="space-y-5">
            {can('partnerOnboarding:write') && <ActivityComposer busy={activity.isPending} onSubmit={(a) => activity.mutateAsync(a)} />}
            <ActivityTimeline items={l.activities} />
          </CardContent></Card>
        </div>
      </div>
    </div>
  );
}
