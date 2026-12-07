import { ChevronLeft } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/input';
import { SHARING_LABELS } from '@/config/catalog';
import { useAuth } from '@/features/auth/AuthProvider';
import { BedMap } from '@/features/properties/components';
import { useAvailability, useProperty } from '@/features/properties/queries';
import { toInputDate } from '@/utils/format';

export default function AvailabilityPage() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const moveIn = params.get('moveInDate') ?? toInputDate(new Date());
  const sharing = params.get('sharing') ?? '';
  const property = useProperty(slug);
  const avail = useAvailability(property.data?.id, moveIn);

  if (property.isLoading) return <div className="container-page py-10"><PageSkeleton /></div>;
  if (property.error || !property.data) return <div className="container-page py-10"><ErrorState error={property.error} /></div>;
  const p = property.data;
  const rooms = (avail.data ?? []).filter((r) => !sharing || r.sharing === Number(sharing));
  const free = rooms.reduce((a, r) => a + r.beds.filter((b) => b.status === 'AVAILABLE').length, 0);

  return (
    <div className="container-page py-8">
      <Link to={`/spaces/${p.slug}`} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-navy-900"><ChevronLeft className="size-4" /> {p.name}</Link>
      <h1 className="text-3xl font-bold">Room & bed availability</h1>
      <p className="mt-1 text-muted">Live availability for {p.name}, based on confirmed and pending bookings.</p>
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-end">
        <label className="block flex-1 text-sm font-medium">Move-in date
          <Input type="date" className="mt-1.5" min={toInputDate(new Date())} value={moveIn} onChange={(e) => setParams((prev) => { prev.set('moveInDate', e.target.value); return prev; }, { replace: true })} />
        </label>
        <label className="block flex-1 text-sm font-medium">Sharing
          <NativeSelect className="mt-1.5" value={sharing} onChange={(e) => setParams((prev) => { if (e.target.value) prev.set('sharing', e.target.value); else prev.delete('sharing'); return prev; }, { replace: true })} placeholder="All room types" options={[1, 2, 3, 4].map((s) => ({ value: String(s), label: SHARING_LABELS[s]! }))} />
        </label>
        <p className="text-sm text-muted sm:pb-2"><b className="text-navy-900">{free}</b> beds free from this date</p>
      </div>
      <div className="mt-6">
        {avail.isLoading ? <PageSkeleton /> : avail.error ? <ErrorState error={avail.error} onRetry={() => avail.refetch()} /> : <BedMap rooms={rooms} />}
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {(!user || user.role === 'CUSTOMER') && <Button asChild size="lg"><Link to={user ? `/portal/book?property=${p.slug}&moveInDate=${moveIn}` : `/login?next=${encodeURIComponent(`/portal/book?property=${p.slug}&moveInDate=${moveIn}`)}`}>Book a bed</Link></Button>}
        <Button asChild size="lg" variant="secondary"><Link to={`/spaces/${p.slug}`}>Back to property</Link></Button>
      </div>
    </div>
  );
}
