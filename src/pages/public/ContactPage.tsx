import { Building2, Mail, Phone } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { env } from '@/config/env';
import { EnquiryForm } from '@/features/public/EnquiryForm';

export default function ContactPage() {
  const [params] = useSearchParams();
  const partner = params.get('topic') === 'partner';
  return (
    <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <h1 className="text-3xl font-bold">Contact Hostella</h1>
        <p className="mt-2 text-muted">{partner ? 'Tell us about your property and our partnerships team will reach out.' : 'Questions about a space, a visit or bulk accommodation? We are here to help.'}</p>
        <ul className="mt-8 space-y-4">
          <li className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Phone className="size-5" /></span><span><span className="block text-xs text-muted">Phone</span><span className="font-semibold">{env.supportPhone}</span></span></li>
          <li className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Mail className="size-5" /></span><span><span className="block text-xs text-muted">Email</span><a className="font-semibold hover:underline" href={`mailto:${env.supportEmail}`}>{env.supportEmail}</a></span></li>
          <li className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Building2 className="size-5" /></span><span><span className="block text-xs text-muted">Institutions & companies</span><span className="font-semibold">Ask about bulk accommodation</span></span></li>
        </ul>
        <p className="mt-6 text-xs text-muted">Contact details are configured through environment variables (VITE_SUPPORT_EMAIL / VITE_SUPPORT_PHONE).</p>
      </div>
      <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
        <h2 className="mb-5 text-xl font-bold">{partner ? 'Partner enquiry' : 'Send us a message'}</h2>
        <EnquiryForm type="CONTACT" />
      </div>
    </div>
  );
}
