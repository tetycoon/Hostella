import { Building2, Handshake, Lightbulb, Rocket, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

const MISSION = [
  { icon: Handshake, title: 'Connect', text: 'Start with partner properties and give people access to quality living options.' },
  { icon: Search, title: 'Learn', text: 'Learn the realities of co-living, uncover known and unknown challenges, and build practical solutions and workarounds.' },
  { icon: Lightbulb, title: 'Build', text: "Build the people, systems, processes and standards required to eventually operate Hostella's own spaces." },
  { icon: Rocket, title: 'Prove', text: 'Prove that the Hostella model can consistently acquire, serve and retain customers before scaling our own properties.' },
];

export default function AboutPage() {
  return (
    <>
      <section className="brand-pattern py-16 text-white sm:py-20">
        <div className="container-page max-w-3xl">
          <p className="text-sm font-bold tracking-[0.3em] text-brand-400 uppercase">About Hostella</p>
          <h1 className="mt-3 text-4xl font-extrabold text-white sm:text-5xl">Better living, made accessible.</h1>
          <p className="mt-5 text-lg text-navy-100">Our vision is to make better living accessible to everyone, through spaces and experiences designed around people.</p>
          <p className="mt-3 text-sm text-navy-300">Long-term · Inclusive · People-first · Flexible · Scalable · Simple</p>
        </div>
      </section>
      <section className="container-page py-16">
        <h2 className="text-3xl font-bold">Our mission</h2>
        <p className="mt-2 max-w-2xl text-muted">Building before we own. We build the system before we build the spaces.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MISSION.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <Icon className="size-6 text-brand-600" />
              <h3 className="mt-3 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-white py-16">
        <div className="container-page grid gap-8 md:grid-cols-2">
          <div className="rounded-3xl border border-line p-8">
            <Building2 className="size-7 text-brand-600" />
            <h3 className="mt-3 text-2xl font-bold">Within</h3>
            <p className="mt-1 font-semibold text-brand-700">We own. We operate. We deliver.</p>
            <p className="mt-3 text-muted">Hostella-owned properties: <b>Select</b> (Premium), <b>Go</b> (Budget) and <b>Chapters</b> (Signature).</p>
          </div>
          <div className="rounded-3xl border border-line p-8">
            <Handshake className="size-7 text-brand-600" />
            <h3 className="mt-3 text-2xl font-bold">Beyond</h3>
            <p className="mt-1 font-semibold text-brand-700">Their space. Our experience.</p>
            <p className="mt-3 text-muted">Curated partner properties under <b>Hostella Circle</b> and <b>Hostella Collective</b>.</p>
          </div>
          <div className="brand-pattern rounded-3xl p-8 text-white md:col-span-2">
            <ShieldCheck className="size-7 text-brand-400" />
            <h3 className="mt-3 text-2xl font-bold text-white">Hostella Concierge</h3>
            <p className="mt-2 text-navy-100">One promise, one seamless experience across every property: Discover · Book · Move In · Live · Support.</p>
            <p className="mt-1 text-sm text-navy-300">One Team. One Standard. One Experience.</p>
          </div>
        </div>
      </section>
      <section className="container-page py-16 text-center">
        <h2 className="text-2xl font-bold">Own a property? Partner with Hostella.</h2>
        <p className="mx-auto mt-2 max-w-xl text-muted">We work with property owners who share our standards. Get in touch to start the partner onboarding process.</p>
        <div className="mt-6 flex justify-center gap-3"><Button asChild><Link to="/contact?topic=partner">Become a partner</Link></Button><Button asChild variant="secondary"><Link to="/spaces">Explore spaces</Link></Button></div>
      </section>
    </>
  );
}
