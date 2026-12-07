import { CalendarDays, CheckCircle2, KeyRound, MapPin, Phone, User, Wifi } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { StageStepper } from '@/components/common/Process';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { customerOnboardingProcess } from '@/config/processes';
import { useMyOnboarding } from '@/features/onboarding/queries';
import { useProperty } from '@/features/properties/queries';
import type { OnboardingCase } from '@/types';
import { formatDate, formatDateTime } from '@/utils/format';

function CaseView({ c }: { c: OnboardingCase }) {
  const { data: p } = useProperty(c.propertyId);
  const w = c.welcomeInfo;
  const pending = c.kycDocuments.filter((d) => d.status !== 'VERIFIED');
  return (
    <div className="space-y-5">
      <Card><CardHeader><CardTitle>{c.propertyName}</CardTitle><span className="text-xs text-muted">{c.bookingNumber}</span></CardHeader>
        <CardContent className="space-y-5">
          <StageStepper process={customerOnboardingProcess} current={c.currentStage} stages={c.stages} />
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <p className="flex items-start gap-2"><CalendarDays className="mt-0.5 size-4 text-brand-600" /><span><span className="block text-xs text-muted">Move-in date</span><b>{formatDate(c.moveInDate)}</b></span></p>
            {p && <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-brand-600" /><span><span className="block text-xs text-muted">Address</span><b>{p.address.line1}, {p.address.locality}, {p.address.city} {p.address.pincode}</b></span></p>}
            {c.assignedTo && <p className="flex items-start gap-2"><User className="mt-0.5 size-4 text-brand-600" /><span><span className="block text-xs text-muted">Your onboarding contact</span><b>{c.assignedTo.name}</b></span></p>}
          </div>
          {c.checkIn && <p className="flex items-center gap-2 rounded-xl bg-success-50 p-3 text-sm text-success-700"><CheckCircle2 className="size-4" /> Checked in on {formatDateTime(c.checkIn.at)}</p>}
        </CardContent>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Arrival information</CardTitle></CardHeader><CardContent>
          {!w ? <p className="text-sm text-muted">Your property team will share Wi-Fi, access and contact details here before your move-in date.</p> : (
            <ul className="space-y-3 text-sm">
              {w.accessInstructions && <li className="flex gap-2"><KeyRound className="mt-0.5 size-4 shrink-0 text-navy-500" /><span><b className="block">Access</b>{w.accessInstructions}</span></li>}
              {w.wifiNetwork && <li className="flex gap-2"><Wifi className="mt-0.5 size-4 shrink-0 text-navy-500" /><span><b className="block">Wi-Fi network</b>{w.wifiNetwork}<span className="block text-xs text-muted">The password is shared in person at check-in.</span></span></li>}
              {w.contactPerson && <li className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-navy-500" /><span><b className="block">On-site contact</b>{w.contactPerson}</span></li>}
              {w.notes && <li className="rounded-xl bg-surface p-3">{w.notes}</li>}
            </ul>
          )}
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Before you arrive</CardTitle></CardHeader><CardContent>
          {pending.length ? (
            <>
              <p className="mb-3 text-sm text-muted">These documents still need to be submitted or verified:</p>
              <ul className="space-y-2">{pending.map((d) => <li key={d.id} className="flex items-center justify-between text-sm"><span>{d.category}</span><StatusBadge status={d.status} /></li>)}</ul>
              <Button asChild size="sm" className="mt-4"><Link to="/portal/documents">Go to documents</Link></Button>
            </>
          ) : <p className="flex items-center gap-2 text-sm text-success-700"><CheckCircle2 className="size-4" /> All your documents are verified.</p>}
          <p className="mt-4 text-sm"><Link to="/portal/house-rules" className="font-semibold text-brand-700 hover:underline">Read the house rules</Link></p>
        </CardContent></Card>
      </div>
    </div>
  );
}

export default function CheckInInfoPage() {
  const { data, isLoading, error, refetch } = useMyOnboarding();
  if (isLoading) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  const cases = [...(data ?? [])].sort((a, b) => b.moveInDate.localeCompare(a.moveInDate));
  return (
    <div>
      <PageHeader title="Check-in information" description="Your move-in progress and arrival details." />
      {!cases.length ? <EmptyState icon={<KeyRound />} title="Nothing here yet" description="Check-in details appear once a booking is confirmed (availability confirmed and payment verified)." action={<Button asChild variant="secondary"><Link to="/portal/bookings">View bookings</Link></Button>} /> : (
        <div className="space-y-8">{cases.map((c) => <CaseView key={c.id} c={c} />)}</div>
      )}
    </div>
  );
}
