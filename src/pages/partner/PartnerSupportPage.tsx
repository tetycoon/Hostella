import { Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { labelOptions, TICKET_PRIORITY_LABELS } from '@/config/catalog';
import { usePartnerIssues } from '@/features/partners/queries';
import { WithPartner } from '@/features/partners/WithPartner';
import { useProperties } from '@/features/properties/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Partner, PartnerIssue, TicketPriority } from '@/types';
import { formatDate, humanize } from '@/utils/format';

function IssueItem({ partnerId, i }: { partnerId: string; i: PartnerIssue }) {
  const [resolution, setResolution] = useState('');
  const update = useAction((input: Parameters<typeof api.partners.updateIssue>[2]) => api.partners.updateIssue(partnerId, i.id, input), { success: 'Issue updated', invalidate: [qk.partners] });
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-medium">{i.title}</p><p className="text-xs text-muted">{i.code} · {i.propertyName} · raised by {i.raisedBy === 'PARTNER' ? 'you' : 'Hostella'} {formatDate(i.raisedAt)} · owner {i.owner}</p></div>
        <span className="flex gap-1.5"><StatusBadge status={i.priority} label={TICKET_PRIORITY_LABELS[i.priority]} /><StatusBadge status={i.status} label={humanize(i.status)} /></span>
      </div>
      <p className="mt-1 text-sm">{i.description}</p>
      {i.resolution && <p className="mt-2 rounded-lg bg-success-50 p-2 text-sm">Resolution: {i.resolution}</p>}
      {i.raisedBy === 'HOSTELLA' && i.status !== 'RESOLVED' && (
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          {i.status === 'OPEN' && <Button size="sm" variant="secondary" onClick={() => update.mutate({ status: 'IN_PROGRESS' })}>Working on it</Button>}
          <Input aria-label="What was done" className="sm:flex-1" value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="What was done to fix it" />
          <Button size="sm" disabled={!resolution.trim()} onClick={() => update.mutate({ status: 'RESOLVED', resolution })}>Mark fixed</Button>
        </div>
      )}
    </li>
  );
}

function Support({ p }: { p: Partner }) {
  const issues = usePartnerIssues(p.id);
  const props = useProperties({ partnerId: p.id, size: 50 });
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ propertyId: '', title: '', description: '', priority: 'MEDIUM' as TicketPriority });
  const propertyId = v.propertyId || props.data?.content[0]?.id || '';
  const create = useAction(() => api.partners.createIssue(p.id, { ...v, propertyId }), { success: 'Request sent to Hostella', invalidate: [qk.partners], onSuccess: () => { setOpen(false); setV({ ...v, title: '', description: '' }); } });
  if (issues.isLoading) return <PageSkeleton />;
  return (
    <>
      <div className="mb-4 flex justify-end"><Button onClick={() => setOpen(true)}><Plus /> Raise with Hostella</Button></div>
      {!issues.data?.length ? <EmptyState title="No issues" description="Issues Hostella escalates to you, and requests you raise, appear here." /> : (
        <Card><CardContent><ul className="divide-y divide-line">{issues.data.map((i) => <IssueItem key={i.id} partnerId={p.id} i={i} />)}</ul></CardContent></Card>
      )}
      <Dialog open={open} onOpenChange={setOpen}><DialogContent>
        <DialogHeader><DialogTitle>Raise with Hostella</DialogTitle></DialogHeader>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); create.mutate(undefined); }}>
          <div className="space-y-1"><Label htmlFor="ps-p">Property</Label><NativeSelect id="ps-p" value={propertyId} onChange={(e) => setV({ ...v, propertyId: e.target.value })} options={(props.data?.content ?? []).map((x) => ({ value: x.id, label: x.name }))} /></div>
          <div className="space-y-1"><Label htmlFor="ps-t">Subject</Label><Input id="ps-t" required maxLength={120} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="ps-d">Details</Label><Textarea id="ps-d" required rows={4} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="ps-pr">Priority</Label><NativeSelect id="ps-pr" value={v.priority} onChange={(e) => setV({ ...v, priority: e.target.value as TicketPriority })} options={labelOptions(TICKET_PRIORITY_LABELS)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={!propertyId || !v.title.trim() || !v.description.trim()} loading={create.isPending}>Send</Button></div>
        </form>
      </DialogContent></Dialog>
    </>
  );
}

export default function PartnerSupportPage() {
  return <div><PageHeader title="Support & escalations" description="Issues that need your action, and requests to Hostella." /><WithPartner>{(p) => <Support p={p} />}</WithPartner></div>;
}
