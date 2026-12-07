import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePayments, useStatements } from '@/features/payments/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { CommissionStatement } from '@/types';
import { formatDate, formatMoney, formatMonth } from '@/utils/format';

export default function PartnerStatementsPage() {
  const [page, setPage] = useState(0);
  const statements = useStatements({ page, size: 12 });
  const payouts = usePayments({ type: 'PARTNER_PAYOUT', size: 10, sort: 'paidAt,desc' });
  const set = useAction(({ id, s }: { id: string; s: 'APPROVED' | 'DISPUTED' }) => api.payments.setStatementStatus(id, s), { success: (r) => (r.status === 'APPROVED' ? 'Statement approved' : 'Statement disputed; Hostella will contact you'), invalidate: [qk.payments] });
  const columns: Column<CommissionStatement>[] = [
    { key: 'p', header: 'Period', primary: true, cell: (s) => <div><p className="font-medium">{formatMonth(s.period)}</p><p className="text-xs text-muted">{s.statementNumber} · {formatDate(s.generatedAt)}</p></div> },
    { key: 'b', header: 'Bookings', cell: (s) => s.bookingsCount },
    { key: 'g', header: 'Collections', cell: (s) => formatMoney(s.grossCollections) },
    { key: 'c', header: 'Hostella commission', cell: (s) => formatMoney(s.commissionAmount) },
    { key: 'o', header: 'Your payout', cell: (s) => <b>{formatMoney(s.payoutAmount)}</b> },
    { key: 's', header: 'Status', cell: (s) => <StatusBadge status={s.status} /> },
    { key: 'a', header: '', cell: (s) => (s.status === 'SHARED' ? (
      <span className="flex gap-1">
        <ConfirmDialog trigger={<Button size="sm">Approve</Button>} title="Approve this statement?" description={`You agree the ${formatMonth(s.period)} payout of ${formatMoney(s.payoutAmount)} is correct.`} onConfirm={() => set.mutateAsync({ id: s.id, s: 'APPROVED' })} />
        <ConfirmDialog trigger={<Button size="sm" variant="ghost">Dispute</Button>} title="Dispute this statement?" description="Hostella's finance team will review it with you." tone="danger" onConfirm={() => set.mutateAsync({ id: s.id, s: 'DISPUTED' })} />
      </span>
    ) : null) },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Statements & commission" description="Monthly commission statements and payouts." actions={<ExportMenu filename="statements" rows={statements.data?.content ?? []} columns={[{ key: 'p', label: 'Period', value: (s) => s.period }, { key: 'n', label: 'Statement', value: (s) => s.statementNumber }, { key: 'b', label: 'Bookings', value: (s) => s.bookingsCount }, { key: 'g', label: 'Collections', value: (s) => s.grossCollections }, { key: 'c', label: 'Commission', value: (s) => s.commissionAmount }, { key: 'o', label: 'Payout', value: (s) => s.payoutAmount }, { key: 's', label: 'Status', value: (s) => s.status }]} />} />
      <p className="rounded-xl bg-warning-50 p-3 text-sm text-warning-600">Statements currently use a sample basis (development). The final commission model will follow your partner agreement (PD-06).</p>
      <DataTable columns={columns} data={statements.data} isLoading={statements.isLoading} error={statements.error} onRetry={() => statements.refetch()} rowKey={(s) => s.id} onPageChange={setPage} empty={{ title: 'No statements yet' }} />
      <Card><CardHeader><CardTitle>Recent payouts</CardTitle></CardHeader><CardContent>
        {!payouts.data?.content.length ? <p className="text-sm text-muted">No payouts recorded yet.</p> : (
          <ul className="divide-y divide-line">{payouts.data.content.map((p) => <li key={p.id} className="flex items-center justify-between py-2.5 text-sm"><span>{formatDate(p.paidAt)} · ref {p.gatewayReference}</span><b>{formatMoney(p.amount)}</b></li>)}</ul>
        )}
      </CardContent></Card>
    </div>
  );
}
