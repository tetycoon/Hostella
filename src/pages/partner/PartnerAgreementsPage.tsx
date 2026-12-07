import { FileSignature } from 'lucide-react';
import { KeyValue } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WithPartner } from '@/features/partners/WithPartner';
import type { Partner } from '@/types';
import { formatDate, humanize } from '@/utils/format';

function Agreements({ p }: { p: Partner }) {
  const a = p.agreement;
  const daysLeft = a ? Math.ceil((new Date(a.endDate).getTime() - Date.now()) / 86_400_000) : null;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2"><CardHeader><CardTitle>Partner agreement</CardTitle>{a && <StatusBadge status={a.status} />}</CardHeader><CardContent>
        {!a ? <EmptyState icon={<FileSignature />} title="No agreement on file" className="border-0 shadow-none" /> : (
          <>
            <KeyValue items={[{ label: 'Reference', value: a.reference }, { label: 'Start', value: formatDate(a.startDate) }, { label: 'End', value: formatDate(a.endDate) }, { label: 'Days remaining', value: daysLeft != null && daysLeft >= 0 ? daysLeft : 'Ended' }, { label: 'Commercial terms', value: a.commercialTerms }]} />
            {a.documents.length > 0 && <ul className="mt-4 divide-y divide-line border-t border-line">{a.documents.map((d) => <li key={d.id} className="flex items-center justify-between py-2.5 text-sm"><span>{d.name}</span><StatusBadge status={d.status} /></li>)}</ul>}
            <p className="mt-3 text-xs text-muted">Signed copies are issued on request through secure links from Hostella.</p>
          </>
        )}
      </CardContent></Card>
      <Card className="h-fit"><CardHeader><CardTitle>Renewal</CardTitle></CardHeader><CardContent>
        <p className="text-lg font-semibold">{humanize(p.renewal.status)}</p>
        {p.renewal.reminderDate && <p className="text-sm text-muted">Review on {formatDate(p.renewal.reminderDate)}</p>}
        <p className="mt-3 text-sm text-muted">Hostella will reach out ahead of renewal to review performance and terms, or to add properties.</p>
      </CardContent></Card>
    </div>
  );
}

export default function PartnerAgreementsPage() {
  return <div><PageHeader title="Agreements & renewal" /><WithPartner>{(p) => <Agreements p={p} />}</WithPartner></div>;
}
