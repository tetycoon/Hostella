import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAvailabilityUpdates } from '@/features/partners/queries';
import { WithPartner } from '@/features/partners/WithPartner';
import { useProperties } from '@/features/properties/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Partner } from '@/types';
import { formatDateTime } from '@/utils/format';

function Availability({ p }: { p: Partner }) {
  const props = useProperties({ partnerId: p.id, size: 50 });
  const updates = useAvailabilityUpdates(p.id);
  const list = props.data?.content ?? [];
  const [v, setV] = useState({ propertyId: '', availableBeds: '', note: '' });
  const propertyId = v.propertyId || list[0]?.id || '';
  const prop = list.find((x) => x.id === propertyId);
  const submit = useAction(() => api.partners.submitAvailability(p.id, { propertyId, availableBeds: Number(v.availableBeds), note: v.note || undefined }), { success: 'Availability sent to Hostella', invalidate: [qk.partners], onSuccess: () => setV({ propertyId, availableBeds: '', note: '' }) });
  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <Card className="h-fit lg:col-span-2"><CardHeader><CardTitle>Submit an update</CardTitle></CardHeader><CardContent>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); submit.mutate(undefined); }}>
          <div className="space-y-1"><Label htmlFor="av-p">Property</Label><NativeSelect id="av-p" value={propertyId} onChange={(e) => setV({ ...v, propertyId: e.target.value })} options={list.map((x) => ({ value: x.id, label: x.name }))} /></div>
          {prop && <p className="text-xs text-muted">Hostella currently shows {prop.availableBeds} of {prop.totalBeds} beds available.</p>}
          <div className="space-y-1"><Label htmlFor="av-b">Beds available now</Label><Input id="av-b" type="number" min={0} max={prop?.totalBeds} required value={v.availableBeds} onChange={(e) => setV({ ...v, availableBeds: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="av-n">Note</Label><Textarea id="av-n" rows={3} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} placeholder="e.g. Room 204 under repair until the 15th" /></div>
          <Button type="submit" disabled={!propertyId || v.availableBeds === ''} loading={submit.isPending}>Send update</Button>
          <p className="text-xs text-muted">Hostella verifies each update against bookings before changing what customers see.</p>
        </form>
      </CardContent></Card>
      <Card className="lg:col-span-3"><CardHeader><CardTitle>Update history</CardTitle></CardHeader><CardContent>
        {!updates.data?.length ? <p className="text-sm text-muted">No updates yet.</p> : (
          <ul className="divide-y divide-line">{updates.data.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 py-3"><div><p className="text-sm font-medium">{a.propertyName}: {a.availableBeds} beds</p><p className="text-xs text-muted">{a.submittedBy} · {formatDateTime(a.submittedAt)}{a.note && ` · ${a.note}`}</p></div>{a.verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Pending review</Badge>}</li>
          ))}</ul>
        )}
      </CardContent></Card>
    </div>
  );
}

export default function PartnerAvailabilityPage() {
  return <div><PageHeader title="Availability" description="Keep Hostella updated on what's free so customers only see beds that are really available." /><WithPartner>{(p) => <Availability p={p} />}</WithPartner></div>;
}
