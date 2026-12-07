import { ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Payment } from '@/types';
import { formatMoney } from '@/utils/format';

const inv = [qk.payments, qk.bookings, qk.dashboard, qk.leads, qk.onboarding];

/**
 * Finance verification against a bank/gateway reference. This is the only
 * place (besides a gateway webhook on the backend) where a payment becomes VERIFIED.
 */
export function VerifyPaymentButton({ payment }: { payment: Payment }) {
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  const verify = useAction(() => api.payments.verify(payment.id, ref.trim(), note || undefined), { success: 'Payment verified, receipt issued', invalidate: inv, onSuccess: () => setOpen(false) });
  const fail = useAction((n: string) => api.payments.markFailed(payment.id, n), { success: 'Payment marked failed', invalidate: inv });
  if (!can('payments:verify') || !['AWAITING_VERIFICATION', 'DUE'].includes(payment.status) || payment.direction !== 'INCOMING') return null;
  return (
    <span className="flex gap-1">
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}><ShieldCheck /> Verify</Button>
      <ConfirmDialog trigger={<Button size="sm" variant="ghost" aria-label="Mark failed"><XCircle /></Button>} title="Mark payment as failed?" description="Use when the money was not received. The resident can retry." tone="danger" withNote={{ label: 'Reason', required: true }} onConfirm={(n) => fail.mutateAsync(n)} />
      <Dialog open={open} onOpenChange={setOpen}><DialogContent>
        <DialogHeader><DialogTitle>Verify payment {payment.paymentNumber}</DialogTitle><DialogDescription>Confirm {formatMoney(payment.amount)} from {payment.customerName ?? 'the payer'} has been received in Hostella's account.</DialogDescription></DialogHeader>
        {payment.simulated && <p className="rounded-lg bg-warning-50 p-2.5 text-xs text-warning-600">This payment came from the development simulator. No money moved.</p>}
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); verify.mutate(undefined); }}>
          <div className="space-y-1"><Label htmlFor="vf-ref">Bank / gateway reference</Label><Input id="vf-ref" required value={ref} onChange={(e) => setRef(e.target.value)} placeholder={payment.gatewayReference ?? 'UTR / transaction ID'} /></div>
          <div className="space-y-1"><Label htmlFor="vf-note">Note</Label><Textarea id="vf-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={!ref.trim()} loading={verify.isPending}>Verify payment</Button></div>
        </form>
      </DialogContent></Dialog>
    </span>
  );
}
