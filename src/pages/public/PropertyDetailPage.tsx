import { BedDouble, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, MapPin, MessageCircle, ScrollText, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { PropertyImage } from '@/components/common/Media';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { CATEGORIES, GENDER_LABELS, ROOM_TIER_LABELS, SHARING_LABELS } from '@/config/catalog';
import { useAuth } from '@/features/auth/AuthProvider';
import { AmenityGrid, CategoryBadge } from '@/features/properties/components';
import { useProperty } from '@/features/properties/queries';
import { EnquiryForm } from '@/features/public/EnquiryForm';
import type { EnquiryType, Room } from '@/types';
import { formatMoney } from '@/utils/format';

function roomTypes(rooms: Room[]) {
  const map = new Map<string, { sharing: number; tier: Room['tier']; from: number; deposit?: number; available: number; total: number; features: Set<string> }>();
  for (const r of rooms) {
    const k = `${r.sharing}-${r.tier}`;
    const cur = map.get(k) ?? { sharing: r.sharing, tier: r.tier, from: r.monthlyRent, deposit: r.deposit, available: 0, total: 0, features: new Set<string>() };
    cur.from = Math.min(cur.from, r.monthlyRent);
    cur.available += r.beds.filter((b) => b.status === 'AVAILABLE').length;
    cur.total += r.beds.length;
    r.features.forEach((f) => cur.features.add(f));
    map.set(k, cur);
  }
  return [...map.values()].sort((a, b) => a.from - b.from);
}

export default function PropertyDetailPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { data: p, isLoading, error, refetch } = useProperty(slug);
  const [img, setImg] = useState(0);
  const [dialog, setDialog] = useState<EnquiryType | null>(null);

  if (isLoading) return <div className="container-page py-10"><PageSkeleton /></div>;
  if (error || !p) return <div className="container-page py-10"><ErrorState error={error ?? new Error('Property not found')} onRetry={() => refetch()} /></div>;

  const types = roomTypes(p.rooms);
  const bookHref = `/portal/book?property=${p.slug}${params.get('moveInDate') ? `&moveInDate=${params.get('moveInDate')}` : ''}`;
  const bookLink = !user ? `/login?next=${encodeURIComponent(bookHref)}` : user.role === 'CUSTOMER' ? bookHref : null;
  const images = p.images.length ? p.images : [{ id: 'x', url: '', caption: p.name }];
  const cat = CATEGORIES[p.category];

  return (
    <div className="container-page py-6 sm:py-8">
      <Link to="/spaces" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-navy-900"><ChevronLeft className="size-4" /> All spaces</Link>

      {/* Gallery */}
      <section aria-label="Photo gallery" className="grid gap-2 overflow-hidden rounded-3xl md:grid-cols-4 md:grid-rows-2">
        <div className="relative md:col-span-3 md:row-span-2">
          <PropertyImage src={images[img]?.url} alt={`${p.name} — ${images[img]?.caption ?? 'photo'}`} className="aspect-[16/10] size-full md:aspect-auto md:h-[440px]" />
          {images.length > 1 && (
            <div className="absolute inset-x-3 bottom-3 flex justify-between md:hidden">
              <Button size="icon-sm" variant="secondary" aria-label="Previous photo" onClick={() => setImg((i) => (i - 1 + images.length) % images.length)}><ChevronLeft /></Button>
              <span className="rounded-full bg-navy-900/70 px-2 py-1 text-xs text-white">{img + 1}/{images.length}</span>
              <Button size="icon-sm" variant="secondary" aria-label="Next photo" onClick={() => setImg((i) => (i + 1) % images.length)}><ChevronRight /></Button>
            </div>
          )}
        </div>
        {images.slice(1, 3).map((im, i) => (
          <button key={im.id} type="button" className="hidden cursor-pointer overflow-hidden md:block" onClick={() => setImg(i + 1)} aria-label={`Show photo: ${im.caption}`}>
            <PropertyImage src={im.url} alt={im.caption ?? ''} className="h-[216px] w-full transition hover:scale-105" />
          </button>
        ))}
      </section>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <header>
            <div className="flex flex-wrap items-center gap-2"><CategoryBadge category={p.category} /><Badge>{p.ownershipType === 'WITHIN' ? 'Operated by Hostella' : 'Partner property · Hostella service'}</Badge>{p.genderPolicy !== 'NOT_SPECIFIED' && <Badge tone="info">{GENDER_LABELS[p.genderPolicy]}</Badge>}{p.isSample && <Badge tone="warning">Sample listing</Badge>}</div>
            <h1 className="mt-3 text-3xl font-bold">{p.name}</h1>
            <p className="mt-1 flex items-center gap-1 text-muted"><MapPin className="size-4" /> {p.address.line1}, {p.address.locality}, {p.address.city} {p.address.pincode}</p>
            <p className="mt-4 whitespace-pre-line text-ink">{p.description}</p>
            <p className="mt-3 text-sm text-muted">{cat.label} · {cat.tagline}</p>
          </header>

          <section aria-labelledby="rooms-h">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="rooms-h" className="text-xl font-bold">Room types & pricing</h2>
              <Link to={`/spaces/${p.slug}/availability`} className="text-sm font-semibold text-brand-700 hover:underline">See room & bed availability →</Link>
            </div>
            <p className="mt-1 text-sm text-muted">All-inclusive monthly rent per bed. The final amount is confirmed when you book.</p>
            <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-white">
              <Table>
                <THead><tr><TH>Room type</TH><TH>Monthly rent</TH><TH>Deposit</TH><TH>Availability</TH></tr></THead>
                <TBody>
                  {types.map((t) => (
                    <TR key={`${t.sharing}-${t.tier}`}>
                      <TD><p className="font-semibold text-navy-900">{SHARING_LABELS[t.sharing]} · {ROOM_TIER_LABELS[t.tier]}</p><p className="text-xs text-muted">{[...t.features].slice(0, 3).join(' · ')}</p></TD>
                      <TD className="font-semibold whitespace-nowrap">from {formatMoney(t.from)}</TD>
                      <TD className="whitespace-nowrap">{t.deposit ? formatMoney(t.deposit) : '—'}</TD>
                      <TD>{t.available > 0 ? <Badge tone="success">{t.available} of {t.total} beds</Badge> : <Badge>Full</Badge>}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
            {p.isSample && <p className="mt-2 text-xs text-warning-600">Prices and deposits shown are sample values for development (deposit policy pending).</p>}
          </section>

          <section aria-labelledby="amen-h"><h2 id="amen-h" className="mb-4 text-xl font-bold">Amenities</h2><AmenityGrid amenities={p.amenities} /></section>

          <section aria-labelledby="fac-h" className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 id="fac-h" className="mb-3 flex items-center gap-2 text-xl font-bold"><ShieldCheck className="size-5 text-brand-600" />Facilities</h2>
              <ul className="space-y-2 text-sm">{p.facilities.map((f) => <li key={f} className="flex gap-2"><CheckCircle2 className="size-4 shrink-0 text-success-600" />{f}</li>)}</ul>
            </div>
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold"><ScrollText className="size-5 text-brand-600" />House rules</h2>
              <ul className="space-y-2 text-sm">{p.houseRules.map((r) => <li key={r} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-600" />{r}</li>)}</ul>
            </div>
          </section>

          <section aria-labelledby="loc-h">
            <h2 id="loc-h" className="mb-3 text-xl font-bold">Location & nearby</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="brand-pattern flex min-h-44 flex-col justify-end rounded-2xl p-5 text-white">
                <MapPin className="size-6 text-brand-400" />
                <p className="mt-2 font-semibold text-white">{p.address.locality}, {p.address.city}</p>
                <p className="text-sm text-navy-100">{p.address.state} {p.address.pincode}</p>
                <p className="mt-2 text-xs text-navy-300">Map integration pending (requires a maps API key).</p>
              </div>
              <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
                {p.nearbyLandmarks.map((l) => <li key={l.name} className="flex justify-between px-4 py-3 text-sm"><span>{l.name}</span><span className="font-semibold text-navy-900">{l.distance}</span></li>)}
              </ul>
            </div>
          </section>
        </div>

        {/* Booking card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-white p-5 shadow-pop">
            <p className="text-sm text-muted">Starting from</p>
            <p className="text-3xl font-bold text-navy-900">{formatMoney(p.startingPrice)}<span className="text-sm font-medium text-muted"> /bed /month</span></p>
            <p className="mt-2 flex items-center gap-2 text-sm"><BedDouble className="size-4 text-brand-600" />{p.availableBeds > 0 ? <><b>{p.availableBeds}</b> of {p.totalBeds} beds available now</> : 'Currently full — join the waitlist via enquiry'}</p>
            <div className="mt-5 grid gap-2">
              {bookLink ? (
                <Button asChild size="lg" disabled={p.availableBeds === 0}><Link to={bookLink}>Book now</Link></Button>
              ) : <p className="rounded-xl bg-surface p-3 text-xs text-muted">Booking is available to resident accounts. Staff can create bookings from the operations dashboard.</p>}
              <Button size="lg" variant="secondary" onClick={() => setDialog('VISIT_REQUEST')}><CalendarDays /> Schedule a visit</Button>
              <Button size="lg" variant="ghost" onClick={() => setDialog('ENQUIRY')}><MessageCircle /> Enquire</Button>
            </div>
            <p className="mt-4 text-xs text-muted">Your booking is confirmed only after availability is confirmed and your payment is verified.</p>
          </div>
        </aside>
      </div>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>{dialog === 'VISIT_REQUEST' ? 'Schedule a property visit' : 'Enquire about this space'}</DialogTitle>
            <DialogDescription>{p.name} · {p.address.locality}</DialogDescription>
          </DialogHeader>
          {dialog && <EnquiryForm type={dialog} propertyId={p.id} onDone={() => setDialog(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
