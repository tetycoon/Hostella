import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { KeyValue } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { WithPartner } from '@/features/partners/WithPartner';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Partner, PartnerInput } from '@/types';

type Contact = PartnerInput['contacts'][number];

function Profile({ p }: { p: Partner }) {
  const [contacts, setContacts] = useState<Contact[]>(p.contacts.map(({ id: _id, ...c }) => c));
  const save = useAction(() => api.partners.update(p.id, { contacts }), { success: 'Contacts updated', invalidate: [qk.partners] });
  const upd = (i: number, patch: Partial<Contact>) => setContacts(contacts.map((c, k) => (k === i ? { ...c, ...patch } : patch.isPrimary ? { ...c, isPrimary: false } : c)));
  const valid = contacts.length > 0 && contacts.every((c) => c.name.trim() && c.phone.trim()) && contacts.some((c) => c.isPrimary);
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="h-fit"><CardHeader><CardTitle>Business</CardTitle></CardHeader><CardContent>
        <KeyValue cols={1} items={[{ label: 'Business name', value: p.businessName }, { label: 'Display name', value: p.displayName }, { label: 'Partner code', value: p.code }, { label: 'City', value: p.city }, { label: 'Bank details', value: p.bankDetailsOnFile ? 'On file with Hostella' : 'Not yet provided' }]} />
        <p className="mt-3 text-xs text-muted">Business and bank details are changed through Hostella to protect your payouts.</p>
      </CardContent></Card>
      <Card className="lg:col-span-2"><CardHeader><CardTitle>Contacts</CardTitle><Button size="sm" variant="ghost" onClick={() => setContacts([...contacts, { name: '', role: '', phone: '', email: '', isPrimary: false }])}><Plus /> Add</Button></CardHeader><CardContent className="space-y-4">
        {contacts.map((c, i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-2">
            <Input aria-label="Name" placeholder="Name" value={c.name} onChange={(e) => upd(i, { name: e.target.value })} />
            <Input aria-label="Role" placeholder="Role (e.g. Owner, Caretaker)" value={c.role} onChange={(e) => upd(i, { role: e.target.value })} />
            <Input aria-label="Phone" type="tel" placeholder="Phone" value={c.phone} onChange={(e) => upd(i, { phone: e.target.value })} />
            <Input aria-label="Email" type="email" placeholder="Email" value={c.email ?? ''} onChange={(e) => upd(i, { email: e.target.value })} />
            <div className="flex items-center justify-between sm:col-span-2">
              <label className="flex items-center gap-2 text-sm"><Checkbox checked={c.isPrimary} onCheckedChange={(v) => v && upd(i, { isPrimary: true })} />Primary contact</label>
              <Button size="icon" variant="ghost" aria-label="Remove contact" disabled={contacts.length === 1} onClick={() => setContacts(contacts.filter((_, k) => k !== i))}><Trash2 /></Button>
            </div>
          </div>
        ))}
        <div className="flex justify-end"><Button disabled={!valid} loading={save.isPending} onClick={() => save.mutate(undefined)}>Save contacts</Button></div>
      </CardContent></Card>
    </div>
  );
}

export default function PartnerProfilePage() {
  return <div><PageHeader title="Profile" /><WithPartner>{(p) => <Profile p={p} />}</WithPartner></div>;
}
