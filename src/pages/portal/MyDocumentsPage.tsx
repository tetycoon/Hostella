import { useQueryClient } from '@tanstack/react-query';
import { FileText, ShieldCheck, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/customers/queries';
import { errorMessage } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { DocumentRef } from '@/types';
import { formatDate } from '@/utils/format';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ['application/pdf', 'image/jpeg', 'image/png'];

function DocumentRow({ doc }: { doc: DocumentRef }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const onFile = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_BYTES) return toast.error('Files must be 5 MB or smaller.');
    if (!ACCEPT.includes(file.type)) return toast.error('Upload a PDF, JPG or PNG file.');
    setBusy(true);
    try {
      await api.customers.uploadMyDocument(doc.category, file);
      toast.success('Document submitted for verification');
      await Promise.all([qc.invalidateQueries({ queryKey: qk.customers }), qc.invalidateQueries({ queryKey: qk.onboarding })]);
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const canUpload = doc.status === 'REQUIRED' || doc.status === 'REJECTED' || doc.status === 'SUBMITTED';
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700"><FileText className="size-5" /></span>
        <div>
          <p className="font-medium">{doc.category}</p>
          <p className="text-xs text-muted">
            {doc.status === 'REQUIRED' ? 'Not uploaded yet' : `${doc.name}${doc.uploadedAt ? ` · uploaded ${formatDate(doc.uploadedAt)}` : ''}`}
            {doc.status === 'VERIFIED' && doc.verifiedAt && ` · verified ${formatDate(doc.verifiedAt)}`}
          </p>
          {doc.note && <p className="mt-1 text-xs text-warning-600">{doc.note}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <StatusBadge status={doc.status} />
        {canUpload && (
          <>
            <input ref={input} type="file" accept={ACCEPT.join(',')} className="sr-only" aria-label={`Upload ${doc.category}`} onChange={(e) => onFile(e.target.files?.[0])} />
            <Button size="sm" variant={doc.status === 'SUBMITTED' ? 'ghost' : 'secondary'} loading={busy} onClick={() => input.current?.click()}><Upload /> {doc.status === 'REQUIRED' ? 'Upload' : 'Replace'}</Button>
          </>
        )}
      </div>
    </li>
  );
}

export default function MyDocumentsPage() {
  const { data, isLoading, error, refetch } = useMe();
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div>
      <PageHeader title="My documents" description="The documents requested for your stay. Our team verifies each one before check-in." />
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-info-500/20 bg-info-50 p-4 text-sm">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-info-600" />
        <p>Files are sent directly to Hostella's secure servers and are never stored in your browser. Accepted formats: PDF, JPG or PNG, up to 5 MB.</p>
      </div>
      <Card><CardContent>
        {!data.documents.length ? <EmptyState icon={<FileText />} title="No documents requested" description="When documents are needed for your booking, they will be listed here." className="border-0 shadow-none" /> : (
          <ul className="divide-y divide-line">{data.documents.map((d) => <DocumentRow key={d.id} doc={d} />)}</ul>
        )}
      </CardContent></Card>
    </div>
  );
}
