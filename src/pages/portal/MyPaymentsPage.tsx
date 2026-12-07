import { Download, Receipt } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState, ErrorState, PageSkeleton, SimulatedBadge } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { PAYMENT_STATUS_LABELS, PAYMENT_TYPE_LABELS } from '@/config/catalog';
import { downloadReceipt, useMyPayments } from '@/features/payments/queries';
import { canDownloadReceipt } from '@/utils/bookingRules';
import { formatDate, formatMoney } from '@/utils/format';

export default function MyPaymentsPage() {
  const { data, isLoading, error, refetch } = useMyPayments();
  if (isLoading) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  const items = data ?? [];
  const incoming = items.filter((p) => p.direction === 'INCOMING');
  const sum = (f: (s: string) => boolean) => incoming.filter((p) => f(p.status)).reduce((a, p) => a + p.amount, 0);

  return (
    <div>
      <PageHeader title="Payments & receipts" description="Receipts are available once a payment has been verified by Finance or the payment gateway." />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Verified" value={formatMoney(sum((s) => s === 'VERIFIED'))} icon={<Receipt />} />
        <StatCard label="Awaiting verification" value={formatMoney(sum((s) => s === 'AWAITING_VERIFICATION'))} hint="Paid, not yet confirmed" />
        <StatCard label="Due" value={formatMoney(sum((s) => s === 'DUE' || s === 'INITIATED'))} tone="brand" />
      </div>
      {!items.length ? <EmptyState icon={<Receipt />} title="No payments yet" description="Payments for your bookings will appear here." /> : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <Table>
              <THead><TR><TH>Payment</TH><TH>For</TH><TH>Date</TH><TH className="text-right">Amount</TH><TH>Status</TH><TH><span className="sr-only">Receipt</span></TH></TR></THead>
              <TBody>{items.map((p) => (
                <TR key={p.id}>
                  <TD><p className="font-medium">{PAYMENT_TYPE_LABELS[p.type]}</p><p className="text-xs text-muted">{p.paymentNumber}</p></TD>
                  <TD>{p.bookingId ? <Link className="text-brand-700 hover:underline" to={`/portal/bookings/${p.bookingId}`}>{p.bookingNumber}</Link> : '—'}<p className="text-xs text-muted">{p.propertyName}</p></TD>
                  <TD>{formatDate(p.paidAt ?? p.dueDate ?? p.createdAt)}{p.status === 'DUE' && <p className="text-xs text-muted">Due date</p>}</TD>
                  <TD className="text-right font-semibold">{p.direction === 'OUTGOING' && '+ '}{formatMoney(p.amount)}</TD>
                  <TD><span className="flex flex-wrap items-center gap-1.5"><StatusBadge status={p.status} label={PAYMENT_STATUS_LABELS[p.status]} />{p.simulated && <SimulatedBadge />}</span></TD>
                  <TD className="text-right">{canDownloadReceipt(p) ? <Button size="sm" variant="ghost" onClick={() => downloadReceipt(p)}><Download /> Receipt</Button> : <span className="text-xs text-muted">—</span>}</TD>
                </TR>
              ))}</TBody>
            </Table>
          </Card>
          {/* Mobile cards */}
          <ul className="grid gap-3 md:hidden">{items.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
              <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{PAYMENT_TYPE_LABELS[p.type]}</p><p className="text-xs text-muted">{p.paymentNumber} · {formatDate(p.paidAt ?? p.dueDate ?? p.createdAt)}</p></div><p className="font-bold">{formatMoney(p.amount)}</p></div>
              <div className="mt-3 flex items-center justify-between gap-2"><span className="flex flex-wrap gap-1.5"><StatusBadge status={p.status} label={PAYMENT_STATUS_LABELS[p.status]} />{p.simulated && <SimulatedBadge />}</span>{canDownloadReceipt(p) && <Button size="sm" variant="ghost" onClick={() => downloadReceipt(p)}><Download /> Receipt</Button>}</div>
            </li>
          ))}</ul>
        </>
      )}
    </div>
  );
}
