import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PageHeader } from '@/components/common/PageHeader';
import { SimulatedBadge } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { labelOptions, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, PAYMENT_TYPE_LABELS } from '@/config/catalog';
import { useAuth } from '@/features/auth/AuthProvider';
import { VerifyPaymentButton } from '@/features/payments/PaymentActions';
import { downloadReceipt, usePayments, useStatements } from '@/features/payments/queries';
import { usePartners } from '@/features/partners/queries';
import { useAction } from '@/hooks/useMutationToast';
import { useUrlState } from '@/hooks/useUrlState';
import { api } from '@/services';
import type { RecordOutgoingPaymentInput } from '@/services/contracts';
import { qk } from '@/services/queryKeys';
import type { CommissionStatement, CommissionStatementStatus, Payment, PaymentDirection, PaymentMethod, PaymentStatus, PaymentType } from '@/types';
import { canDownloadReceipt } from '@/utils/bookingRules';
import { formatDate, formatMoney, formatMonth } from '@/utils/format';

function OutgoingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { can } = useAuth();
  const partners = usePartners({ size: 100 }, open);
  const [v, setV] = useState<RecordOutgoingPaymentInput>({ type: can('payments:refund') ? 'REFUND' : 'PARTNER_PAYOUT', amount: 0, method: 'BANK_TRANSFER', reference: '', bookingId: '', partnerId: '', note: '' });
  const [bookingNumber, setBookingNumber] = useState('');
  const rec = useAction(async () => {
    let bookingId: string | undefined;
    if (v.type === 'REFUND') {
      const found = await api.bookings.list({ q: bookingNumber.trim(), size: 1 });
      bookingId = found.content.find((b) => b.bookingNumber.toLowerCase() === bookingNumber.trim().toLowerCase())?.id;
      if (!bookingId) throw new Error(`Booking ${bookingNumber} not found.`);
    }
    return api.payments.recordOutgoing({ ...v, bookingId, partnerId: v.type === 'PARTNER_PAYOUT' ? v.partnerId : undefined, note: v.note || undefined });
  }, { success: 'Outgoing payment recorded', invalidate: [qk.payments, qk.partners], onSuccess: () => onOpenChange(false) });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
      <DialogHeader><DialogTitle>Record outgoing payment</DialogTitle><DialogDescription>Record a refund or partner payout that has already been sent from the bank. This does not move money.</DialogDescription></DialogHeader>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); rec.mutate(undefined); }}>
        <div className="space-y-1"><Label htmlFor="og-t">Type</Label><NativeSelect id="og-t" value={v.type} onChange={(e) => setV({ ...v, type: e.target.value as RecordOutgoingPaymentInput['type'] })} options={[...(can('payments:refund') ? [{ value: 'REFUND', label: 'Refund to resident' }] : []), ...(can('payments:payout') ? [{ value: 'PARTNER_PAYOUT', label: 'Partner payout' }] : [])]} /></div>
        {v.type === 'REFUND'
          ? <div className="space-y-1"><Label htmlFor="og-b">Booking number</Label><Input id="og-b" required value={bookingNumber} onChange={(e) => setBookingNumber(e.target.value)} placeholder="HST-BK-…" /></div>
          : <div className="space-y-1"><Label htmlFor="og-p">Partner</Label><NativeSelect id="og-p" value={v.partnerId} onChange={(e) => setV({ ...v, partnerId: e.target.value })} placeholder="Choose partner" options={(partners.data?.content ?? []).map((p) => ({ value: p.id, label: p.displayName }))} /></div>}
        <div className="space-y-1"><Label htmlFor="og-a">Amount (₹)</Label><Input id="og-a" type="number" min={1} required value={v.amount || ''} onChange={(e) => setV({ ...v, amount: Number(e.target.value) })} /></div>
        <div className="space-y-1"><Label htmlFor="og-m">Method</Label><NativeSelect id="og-m" value={v.method} onChange={(e) => setV({ ...v, method: e.target.value as PaymentMethod })} options={labelOptions(PAYMENT_METHOD_LABELS)} /></div>
        <div className="space-y-1 sm:col-span-2"><Label htmlFor="og-r">Bank reference (UTR)</Label><Input id="og-r" required value={v.reference} onChange={(e) => setV({ ...v, reference: e.target.value })} /></div>
        <div className="space-y-1 sm:col-span-2"><Label htmlFor="og-n">Note</Label><Textarea id="og-n" rows={2} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></div>
        <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" disabled={!v.amount || !v.reference.trim() || (v.type === 'PARTNER_PAYOUT' ? !v.partnerId : !bookingNumber.trim())} loading={rec.isPending}>Record</Button></div>
      </form>
    </DialogContent></Dialog>
  );
}

function StatementsTable() {
  const { can } = useAuth();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const { data, isLoading, error, refetch } = useStatements({ status: (status || undefined) as CommissionStatementStatus | undefined, page, size: 20 });
  const set = useAction(({ id, s }: { id: string; s: CommissionStatementStatus }) => api.payments.setStatementStatus(id, s), { success: 'Statement updated', invalidate: [qk.payments] });
  const columns: Column<CommissionStatement>[] = [
    { key: 'p', header: 'Partner / period', primary: true, cell: (s) => <div><p className="font-medium">{s.partnerName}</p><p className="text-xs text-muted">{formatMonth(s.period)} · {s.statementNumber}</p></div> },
    { key: 'b', header: 'Bookings', cell: (s) => s.bookingsCount },
    { key: 'g', header: 'Collections', cell: (s) => formatMoney(s.grossCollections) },
    { key: 'c', header: 'Commission', cell: (s) => formatMoney(s.commissionAmount) },
    { key: 'o', header: 'Payout', cell: (s) => formatMoney(s.payoutAmount) },
    { key: 's', header: 'Status', cell: (s) => <StatusBadge status={s.status} /> },
    { key: 'a', header: '', cell: (s) => (can('payments:payout') ? (
      <span className="flex gap-1">
        {s.status === 'DRAFT' && <Button size="sm" variant="secondary" onClick={() => set.mutate({ id: s.id, s: 'SHARED' })}>Share with partner</Button>}
        {s.status === 'APPROVED' && <ConfirmDialog trigger={<Button size="sm" variant="secondary">Mark paid</Button>} title="Mark statement paid?" description="Only after the payout has been sent and recorded as an outgoing payment." onConfirm={() => set.mutateAsync({ id: s.id, s: 'PAID' })} />}
        {s.status === 'DISPUTED' && <Button size="sm" variant="ghost" onClick={() => set.mutate({ id: s.id, s: 'DRAFT' })}>Revise</Button>}
      </span>
    ) : null) },
  ];
  return (
    <>
      <Toolbar><NativeSelect aria-label="Statement status" className="sm:w-40" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={['DRAFT', 'SHARED', 'APPROVED', 'PAID', 'DISPUTED'].map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() }))} /></Toolbar>
      <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(s) => s.id} onPageChange={setPage} empty={{ title: 'No statements' }} />
      <p className="mt-2 text-xs text-muted">Statements use a sample basis until the commission model is agreed (PD-06).</p>
    </>
  );
}

const DEFAULTS = { tab: 'all', q: '', status: '', type: '', direction: '', from: '', to: '', sort: 'createdAt,desc' };
const TAB_FILTER: Record<string, { status?: PaymentStatus; direction?: PaymentDirection }> = {
  verification: { status: 'AWAITING_VERIFICATION' }, outstanding: { status: 'DUE' }, outgoing: { direction: 'OUTGOING' },
};

export default function PaymentsAdminPage() {
  const { can } = useAuth();
  const [f, set, page] = useUrlState(DEFAULTS);
  const [outOpen, setOutOpen] = useState(false);
  const tab = f.status === 'AWAITING_VERIFICATION' && f.tab === 'all' ? 'verification' : f.tab;
  const tf = TAB_FILTER[tab] ?? {};
  const { data, isLoading, error, refetch } = usePayments({ q: f.q || undefined, status: tf.status ?? ((f.status || undefined) as PaymentStatus | undefined), direction: tf.direction ?? ((f.direction || undefined) as PaymentDirection | undefined), type: (f.type || undefined) as PaymentType | undefined, from: f.from || undefined, to: f.to || undefined, sort: f.sort, page, size: 20 }, tab !== 'statements');
  const rows = data?.content ?? [];

  const columns: Column<Payment>[] = [
    { key: 'n', header: 'Payment', primary: true, sortKey: 'createdAt', cell: (p) => <div><p className="font-medium">{PAYMENT_TYPE_LABELS[p.type]}</p><p className="text-xs text-muted">{p.paymentNumber}{p.method && ` · ${PAYMENT_METHOD_LABELS[p.method]}`}</p></div> },
    { key: 'w', header: 'From / to', cell: (p) => <div><p>{p.direction === 'OUTGOING' ? `→ ${p.partnerName ?? p.customerName ?? '—'}` : p.customerName ?? '—'}</p><p className="text-xs text-muted">{p.bookingNumber ?? p.propertyName ?? ''}</p></div> },
    { key: 'd', header: 'Date', sortKey: 'paidAt', cell: (p) => <span>{formatDate(p.paidAt ?? p.dueDate ?? p.createdAt)}{!p.paidAt && p.dueDate && <span className="block text-xs text-muted">due</span>}</span> },
    { key: 'a', header: 'Amount', sortKey: 'amount', className: 'text-right', cell: (p) => <span className="font-semibold tabular-nums">{p.direction === 'OUTGOING' ? '−' : ''}{formatMoney(p.amount)}</span> },
    { key: 's', header: 'Status', cell: (p) => <span className="flex flex-wrap gap-1"><StatusBadge status={p.status} label={PAYMENT_STATUS_LABELS[p.status]} />{p.simulated && <SimulatedBadge />}</span> },
    { key: 'v', header: 'Verification', hideOnMobile: true, cell: (p) => (p.verification ? <span className="text-xs">{p.verification.source === 'GATEWAY_WEBHOOK' ? 'Gateway' : p.verification.verifiedBy}<span className="block text-muted">{p.gatewayReference}</span></span> : '—') },
    { key: 'x', header: '', cell: (p) => <span className="flex justify-end gap-1"><VerifyPaymentButton payment={p} />{canDownloadReceipt(p) && <Button size="icon" variant="ghost" aria-label="Download receipt" onClick={() => downloadReceipt(p)}><Download /></Button>}</span> },
  ];

  return (
    <div>
      <PageHeader title="Payments" description="Only payments verified by the gateway or Finance count as received. Receipts are issued on verification." actions={<>
        {tab !== 'statements' && <ExportMenu filename="payments" rows={rows} columns={[
          { key: 'n', label: 'Payment', value: (p) => p.paymentNumber }, { key: 't', label: 'Type', value: (p) => PAYMENT_TYPE_LABELS[p.type] }, { key: 'd', label: 'Direction', value: (p) => p.direction },
          { key: 'a', label: 'Amount', value: (p) => p.amount }, { key: 's', label: 'Status', value: (p) => p.status }, { key: 'c', label: 'Resident', value: (p) => p.customerName }, { key: 'pt', label: 'Partner', value: (p) => p.partnerName },
          { key: 'b', label: 'Booking', value: (p) => p.bookingNumber }, { key: 'pd', label: 'Paid at', value: (p) => p.paidAt }, { key: 'r', label: 'Reference', value: (p) => p.gatewayReference }, { key: 'rc', label: 'Receipt', value: (p) => p.receiptNumber }, { key: 'sim', label: 'Simulated', value: (p) => (p.simulated ? 'yes' : '') },
        ]} />}
        {(can('payments:refund') || can('payments:payout')) && <Button onClick={() => setOutOpen(true)}><Plus /> Record refund / payout</Button>}
      </>} />
      <Tabs value={tab} onValueChange={(t) => set({ tab: t, status: '', direction: '' })}>
        <TabsList><TabsTrigger value="all">All records</TabsTrigger><TabsTrigger value="verification">Awaiting verification</TabsTrigger><TabsTrigger value="outstanding">Outstanding</TabsTrigger><TabsTrigger value="outgoing">Refunds & payouts</TabsTrigger><TabsTrigger value="statements">Commission statements</TabsTrigger></TabsList>
      </Tabs>
      {tab === 'statements' ? <StatementsTable /> : (
        <>
          <Toolbar>
            <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Payment, booking, name, reference" className="w-full sm:w-64" />
            <NativeSelect aria-label="Type" className="sm:w-40" value={f.type} onChange={(e) => set({ type: e.target.value })} placeholder="All types" options={labelOptions(PAYMENT_TYPE_LABELS)} />
            {tab === 'all' && <NativeSelect aria-label="Status" className="sm:w-44" value={f.status} onChange={(e) => set({ status: e.target.value })} placeholder="All statuses" options={labelOptions(PAYMENT_STATUS_LABELS).filter((o) => o.value !== 'NOT_INITIATED')} />}
            <label className="flex items-center gap-1.5 text-xs text-muted">From<Input type="date" className="w-40" value={f.from} onChange={(e) => set({ from: e.target.value })} /></label>
            <label className="flex items-center gap-1.5 text-xs text-muted">to<Input type="date" className="w-40" value={f.to} onChange={(e) => set({ to: e.target.value })} /></label>
          </Toolbar>
          <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(p) => p.id} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No payments match' }} />
        </>
      )}
      {outOpen && <OutgoingDialog open={outOpen} onOpenChange={setOutOpen} />}
    </div>
  );
}
