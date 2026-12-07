import { zodResolver } from '@hookform/resolvers/zod';
import { LifeBuoy, Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { Field, fieldA11y } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { labelOptions, TICKET_CATEGORY_LABELS, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from '@/config/catalog';
import { useMyBookings } from '@/features/bookings/queries';
import { useMyTickets } from '@/features/support/queries';
import { useAction } from '@/hooks/useMutationToast';
import { ticketSchema, type TicketForm } from '@/schemas/portal';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import { holdsBed } from '@/utils/bookingRules';
import { formatRelative } from '@/utils/format';

function NewTicketDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const navigate = useNavigate();
  const bookings = useMyBookings();
  const active = (bookings.data ?? []).filter((b) => holdsBed(b.status) || b.status === 'COMPLETED');
  const properties = [...new Map(active.map((b) => [b.propertyId, b])).values()];
  const { register, handleSubmit, formState: { errors }, reset } = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { propertyId: properties[0]?.propertyId ?? '', category: 'MAINTENANCE', priority: 'MEDIUM', subject: '', description: '' },
    values: properties.length === 1 ? { propertyId: properties[0]!.propertyId, category: 'MAINTENANCE', priority: 'MEDIUM', subject: '', description: '' } : undefined,
    resetOptions: { keepDirtyValues: true },
  });
  const create = useAction((v: TicketForm) => {
    const b = active.find((x) => x.propertyId === v.propertyId);
    return api.tickets.create({ ...v, bookingId: b?.id });
  }, { success: 'Request submitted', invalidate: [qk.tickets], onSuccess: (t) => { reset(); onOpenChange(false); navigate(`/portal/support/${t.id}`); } });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>New support request</DialogTitle><DialogDescription>Tell us what you need. We'll keep you updated here.</DialogDescription></DialogHeader>
        {!properties.length ? <p className="text-sm text-muted">Support requests can be raised for a property you have a booking with. For anything else, use the <Link to="/contact" className="text-brand-700 underline">contact page</Link>.</p> : (
          <form onSubmit={handleSubmit((v) => create.mutate(v))} className="grid gap-4" noValidate>
            <Field id="t-prop" label="Property" error={errors.propertyId?.message} required>
              <NativeSelect {...register('propertyId')} {...fieldA11y('t-prop', errors.propertyId?.message)} options={properties.map((b) => ({ value: b.propertyId, label: b.propertyName }))} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="t-cat" label="Category" required><NativeSelect {...register('category')} id="t-cat" options={labelOptions(TICKET_CATEGORY_LABELS)} /></Field>
              <Field id="t-pri" label="Priority" required hint="Urgent: safety or access issues"><NativeSelect {...register('priority')} id="t-pri" options={labelOptions(TICKET_PRIORITY_LABELS)} /></Field>
            </div>
            <Field id="t-sub" label="Subject" error={errors.subject?.message} required><Input {...register('subject')} {...fieldA11y('t-sub', errors.subject?.message)} placeholder="e.g. Shower not heating" /></Field>
            <Field id="t-desc" label="Details" error={errors.description?.message} required><Textarea rows={5} {...register('description')} {...fieldA11y('t-desc', errors.description?.message)} placeholder="Room number, when it started, anything we should know" /></Field>
            <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={create.isPending}>Submit request</Button></div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function MySupportPage() {
  const [open, setOpen] = useState(false);
  const { data, isLoading, error, refetch } = useMyTickets();
  if (isLoading) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div>
      <PageHeader title="Support" description="Raise a request and track it until it's resolved." actions={<Button onClick={() => setOpen(true)}><Plus /> New request</Button>} />
      {!data?.length ? <EmptyState icon={<LifeBuoy />} title="No requests yet" description="Need something fixed or have a question? Raise a request." action={<Button onClick={() => setOpen(true)}>New request</Button>} /> : (
        <ul className="grid gap-3">{data.map((t) => (
          <li key={t.id}>
            <Link to={`/portal/support/${t.id}`} className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 shadow-card transition hover:shadow-pop sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-semibold">{t.subject}</p>
                <p className="text-xs text-muted">{t.ticketNumber} · {TICKET_CATEGORY_LABELS[t.category]} · {t.propertyName} · {formatRelative(t.createdAt)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2"><StatusBadge status={t.priority} label={TICKET_PRIORITY_LABELS[t.priority]} /><StatusBadge status={t.status} label={TICKET_STATUS_LABELS[t.status]} /></div>
            </Link>
          </li>
        ))}</ul>
      )}
      <NewTicketDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
