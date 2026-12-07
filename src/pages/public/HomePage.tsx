import {
  ArrowRight, BedDouble, Building2, CalendarCheck, Dumbbell, Handshake, Headphones, HeartHandshake, KeyRound, Search, ShieldCheck,
  Sofa, Sparkles, Users, WashingMachine, Wifi, Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/input';
import { CATEGORIES } from '@/config/catalog';
import { env } from '@/config/env';
import { PropertyCard } from '@/features/properties/components';
import { useLocations, useProperties } from '@/features/properties/queries';
import { toInputDate } from '@/utils/format';

const HERO_IMG = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1600&q=70';

/** Copy from the investor deck, "The Living Experience". */
const EXPERIENCE = [
  { icon: Sofa, title: 'Living spaces', points: ['Fully furnished rooms with consistent layouts', 'Clean, functional interiors for extended stays', 'Reliable utilities and high-speed internet'] },
  { icon: Zap, title: 'Amenities & everyday convenience', points: ['Power backup and RO water', 'Laundry facilities and scheduled housekeeping', 'Secure access and safety provisions', 'Basic fitness (gym or partnered access)'] },
  { icon: Users, title: 'Shared & recreational spaces', points: ['Well-maintained common lounges', 'Dedicated areas for study, work and relaxation', 'Recreational spaces for everyday use'] },
  { icon: HeartHandshake, title: 'Community & conduct', points: ['Clear house rules and living guidelines', 'A balanced environment for students and professionals', 'Community through shared spaces'] },
];

const AMENITY_ICONS = [
  { icon: Wifi, label: 'High-speed Wi-Fi' }, { icon: Zap, label: 'Power backup' }, { icon: Sparkles, label: 'Housekeeping' },
  { icon: WashingMachine, label: 'Laundry' }, { icon: ShieldCheck, label: 'Secure access' }, { icon: Dumbbell, label: 'Fitness access' },
];

/** Hostella Concierge — "Discover · Book · Move In · Live · Support". */
const STEPS = [
  { icon: Search, title: 'Discover', text: 'Explore Hostella and partner spaces by location, budget and sharing.' },
  { icon: CalendarCheck, title: 'Book', text: 'Choose your room and bed, check the price and request your booking online.' },
  { icon: KeyRound, title: 'Move in', text: 'Structured move-in: documents, room preparation, check-in and orientation.' },
  { icon: BedDouble, title: 'Live', text: 'Consistent housekeeping, maintenance and clear house rules.' },
  { icon: Headphones, title: 'Support', text: 'Raise requests from your resident portal and track them to resolution.' },
];

const WHY = [
  { title: 'One standard, every property', text: 'Service schedules, escalation paths and controls are the same at every location, whether we run it or a partner does.' },
  { title: 'Professionally managed', text: 'Run as a managed service, not an informal rental: clear commitments, reporting and accountability.' },
  { title: 'All-inclusive monthly pricing', text: 'Clear prices by room type and location, so you know what you pay before you book.' },
  { title: 'Built for students and professionals', text: 'Locations near education and employment hubs with good transit access.' },
];

const FAQS = [
  { q: 'What is the difference between Within and Beyond properties?', a: 'Within properties (Select, Go, Chapters) are owned and operated by Hostella. Beyond properties (Circle, Collective) belong to curated partners. At both, Hostella Concierge handles discovery, booking, move-in and support, so the experience is the same.' },
  { q: 'Is the monthly price all-inclusive?', a: 'Hostella uses all-inclusive monthly pricing, tiered by room type and location. Each property page shows what is included, the rent per bed and any deposit before you book.' },
  { q: 'When is my booking confirmed?', a: 'Only when the bed is confirmed as available and your payment is verified. Until then the booking shows as pending, and you can track every step in your resident portal.' },
  { q: 'What documents do I need to move in?', a: 'A government ID and the documents listed in your portal. You upload them securely before move-in, and our team verifies them.' },
  { q: 'Can I visit before booking?', a: 'Yes. Use “Schedule a visit” on any property page and our team will confirm a time with you.' },
  { q: 'Do you work with companies and institutions?', a: 'Yes. Hostella supports bulk accommodation for start-ups and educational institutions. Contact us to discuss requirements.' },
];

function HeroSearch() {
  const navigate = useNavigate();
  const { data: locations } = useLocations();
  const [city, setCity] = useState('');
  const [moveIn, setMoveIn] = useState('');
  const [budget, setBudget] = useState('');
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (city) p.set('city', city);
    if (moveIn) p.set('moveInDate', moveIn);
    if (budget) p.set('maxPrice', budget);
    navigate(`/spaces?${p}`);
  };
  return (
    <form id="find" onSubmit={go} className="grid gap-3 rounded-2xl bg-white p-3 shadow-pop sm:grid-cols-[1fr_1fr_1fr_auto]" aria-label="Find your stay">
      <label className="block"><span className="sr-only">City</span>
        <NativeSelect value={city} onChange={(e) => setCity(e.target.value)} placeholder="Any city" options={(locations ?? []).map((l) => ({ value: l.city, label: l.city }))} />
      </label>
      <label className="block"><span className="sr-only">Move-in date</span>
        <Input type="date" value={moveIn} min={toInputDate(new Date())} onChange={(e) => setMoveIn(e.target.value)} aria-label="Move-in date" />
      </label>
      <label className="block"><span className="sr-only">Monthly budget</span>
        <NativeSelect value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Any budget" options={[10000, 12000, 15000, 18000, 20000].map((v) => ({ value: String(v), label: `Up to ₹${v.toLocaleString('en-IN')}` }))} />
      </label>
      <Button type="submit" size="md" className="h-10"><Search /> Search</Button>
    </form>
  );
}

export default function HomePage() {
  const featured = useProperties({ salesReadyOnly: true, size: 6, sort: 'availableBeds,desc' });
  const go = (category: string) => `/spaces?category=${category}`;

  return (
    <>
      {/* Hero */}
      <section className="brand-pattern relative overflow-hidden text-white">
        <img src={HERO_IMG} alt="" className="absolute inset-0 size-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/90 to-navy-900/40" />
        <div className="container-page relative py-16 sm:py-24 lg:py-28">
          <p className="text-sm font-bold tracking-[0.3em] text-brand-400 uppercase">Live. Share. Belong.</p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-tight font-extrabold text-white sm:text-5xl lg:text-6xl">Live Better.<br />Feel at Home.</h1>
          <p className="mt-5 max-w-xl text-lg text-navy-100">Discover thoughtfully managed living spaces designed around your lifestyle.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/spaces">Explore Living Spaces <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="inverse"><a href="#find">Find Your Stay</a></Button>
          </div>
          <div className="mt-10 max-w-4xl"><HeroSearch /></div>
        </div>
      </section>

      {/* Within & Beyond */}
      <section className="container-page py-16" aria-labelledby="spaces-heading">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-600">Within & Beyond</p>
          <h2 id="spaces-heading" className="mt-1 text-3xl font-bold">One brand. Many spaces. One seamless experience.</h2>
          <p className="mt-3 text-muted">Choose the space that fits your budget and style. Every option comes with the same Hostella service.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: 'SELECT', title: 'Premium living spaces', icon: Sparkles },
            { key: 'GO', title: 'Budget-friendly spaces', icon: BedDouble },
            { key: 'CHAPTERS', title: 'Signature properties', icon: Building2 },
            { key: 'CIRCLE', title: 'Partner properties', icon: Handshake },
          ].map(({ key, title, icon: Icon }) => {
            const c = CATEGORIES[key as keyof typeof CATEGORIES];
            return (
              <Link key={key} to={key === 'CIRCLE' ? '/spaces?ownershipType=BEYOND' : go(key)} className="group rounded-2xl border border-line bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-5" /></span>
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-1 text-sm text-muted">{key === 'CIRCLE' ? 'Hostella Circle & Collective — their space, our experience.' : `${c.label} — ${c.tagline.toLowerCase()}.`}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">Explore <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      <section className="bg-white py-16" aria-labelledby="featured-heading">
        <div className="container-page">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-brand-600">Featured</p>
              <h2 id="featured-heading" className="mt-1 text-3xl font-bold">Spaces available now</h2>
            </div>
            <Button asChild variant="secondary"><Link to="/spaces">View all spaces <ArrowRight /></Link></Button>
          </div>
          {featured.isLoading ? <CardGridSkeleton count={3} /> : featured.error ? <ErrorState error={featured.error} onRetry={() => featured.refetch()} /> : featured.data?.content.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.data.content.map((p) => <PropertyCard key={p.id} property={p} to={`/spaces/${p.slug}`} />)}
            </div>
          ) : <EmptyState title="New spaces coming soon" description="We are onboarding properties. Leave an enquiry and we'll get in touch." action={<Button asChild><Link to="/contact">Contact us</Link></Button>} />}
          {env.useMocks && <p className="mt-4 text-xs text-warning-600">Listings shown are development sample data, not real properties or prices.</p>}
        </div>
      </section>

      {/* Living experience */}
      <section className="container-page py-16" aria-labelledby="exp-heading">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-600">The living experience</p>
          <h2 id="exp-heading" className="mt-1 text-3xl font-bold">Built for routine, comfort and longer stays</h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {EXPERIENCE.map(({ icon: Icon, title, points }) => (
            <div key={title} className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-navy-900 text-brand-400"><Icon className="size-5" /></span><h3 className="font-bold">{title}</h3></div>
              <ul className="mt-4 space-y-2 text-sm text-muted">{points.map((p) => <li key={p} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-600" />{p}</li>)}</ul>
            </div>
          ))}
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label="Key amenities">
          {AMENITY_ICONS.map(({ icon: Icon, label }) => (
            <li key={label} className="flex flex-col items-center gap-2 rounded-2xl bg-white p-4 text-center text-sm font-medium shadow-card"><Icon className="size-6 text-brand-600" />{label}</li>
          ))}
        </ul>
      </section>

      {/* Why */}
      <section className="brand-pattern py-16 text-white" aria-labelledby="why-heading">
        <div className="container-page grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="text-sm font-semibold text-brand-400">Why choose Hostella</p>
            <h2 id="why-heading" className="mt-1 text-3xl font-bold text-white">Reliability, not novelty.</h2>
            <p className="mt-3 text-navy-100">We are building the people, systems and standards behind every stay, so that living with Hostella is predictable from day one.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {WHY.map((w) => (
              <div key={w.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h3 className="font-bold text-white">{w.title}</h3>
                <p className="mt-2 text-sm text-navy-100">{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-16" aria-labelledby="how-heading">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-600">How it works · Hostella Concierge</p>
          <h2 id="how-heading" className="mt-1 text-3xl font-bold">From discovery to support, one team</h2>
        </div>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative rounded-2xl border border-line bg-white p-5 shadow-card">
              <span className="text-xs font-bold text-brand-600">0{i + 1}</span>
              <Icon className="mt-2 size-6 text-navy-800" />
              <h3 className="mt-3 font-bold">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Testimonials — placeholders until verified reviews exist */}
      <section className="bg-white py-16" aria-labelledby="testimonials-heading">
        <div className="container-page">
          <p className="text-sm font-semibold text-brand-600">Resident stories</p>
          <h2 id="testimonials-heading" className="mt-1 text-3xl font-bold">What residents say</h2>
          <p className="mt-2 text-sm text-warning-600">Placeholder layout. Verified resident reviews will appear here once collected through the feedback process.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {['Student', 'Working professional', 'Institution partner'].map((who) => (
              <figure key={who} className="rounded-2xl border border-dashed border-line bg-surface p-6">
                <blockquote className="text-sm text-muted italic">“Verified review text will be shown here.”</blockquote>
                <figcaption className="mt-4 text-sm font-semibold text-navy-900">— {who}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page py-16" aria-labelledby="faq-heading">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="text-sm font-semibold text-brand-600">FAQ</p>
            <h2 id="faq-heading" className="mt-1 text-3xl font-bold">Frequently asked questions</h2>
            <p className="mt-3 text-muted">Still have questions? <Link to="/contact" className="font-semibold text-brand-700 hover:underline">Talk to us</Link>.</p>
          </div>
          <div className="divide-y divide-line rounded-2xl border border-line bg-white shadow-card">
            {FAQS.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-navy-900">
                  {f.q}<span className="text-xl text-brand-600 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA / contact */}
      <section className="container-page pb-16">
        <div className="brand-pattern flex flex-col items-start justify-between gap-6 rounded-3xl p-8 text-white sm:p-10 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to find your space?</h2>
            <p className="mt-2 text-navy-100">Talk to us at {env.supportPhone} or {env.supportEmail}, or explore available spaces now.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/spaces">Explore spaces</Link></Button>
            <Button asChild size="lg" variant="inverse"><Link to="/contact">Contact us</Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}
