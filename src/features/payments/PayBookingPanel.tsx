import { useQueryClient } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { PAYMENT_METHOD_LABELS, labelOptions } from '@/config/catalog';
import { env } from '@/config/env';
import { errorMessage } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Booking, Payment, PaymentMethod } from '@/types';
import { formatMoney } from '@/utils/format';

/** Lets a resident complete payment for an existing booking request. */
export function PayBookingPanel({ booking }: { booking: Booking }) {
  const qc = useQueryClient();
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [payment, setPayment] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: qk.bookings }), qc.invalidateQueries({ queryKey: qk.payments })]);

  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const init = await api.payments.initiate(booking.id, method);
      if (init.checkoutUrl) { window.location.assign(init.checkoutUrl); return; }
      setPayment(await api.payments.get(init.paymentId));
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };
  const simulate = async (o: 'COMPLETED' | 'FAILED') => {
    if (!payment) return;
    setBusy(true); setErr(null);
    try { setPayment(await api.payments.simulateGatewayCompletion(payment.id, o)); await refresh(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
      <p className="font-semibold text-navy-900">Complete your payment</p>
      <p className="text-sm text-muted">Amount due to secure this booking: <b className="text-navy-900">{formatMoney(booking.bookingAmount)}</b></p>
      {err && <p role="alert" className="mt-2 text-sm text-danger-600">{err}</p>}
      {!payment || payment.status === 'FAILED' ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <NativeSelect aria-label="Payment method" className="sm:w-44" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} options={labelOptions(PAYMENT_METHOD_LABELS).filter((o) => ['UPI', 'CARD', 'NET_BANKING'].includes(o.value))} />
          <Button onClick={start} loading={busy}>{payment ? 'Try again' : 'Pay now'}</Button>
        </div>
      ) : payment.status === 'INITIATED' ? (
        <div className="mt-3 rounded-xl border border-dashed border-warning-500/50 bg-white p-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-warning-600"><FlaskConical className="size-4" /> Gateway simulator (development)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => simulate('COMPLETED')} loading={busy} disabled={!env.useMocks}>Simulate completed payment</Button>
            <Button size="sm" variant="secondary" onClick={() => simulate('FAILED')} disabled={busy || !env.useMocks}>Simulate failure</Button>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-sm">Payment status: <StatusBadge status={payment.status} />. Awaiting verification by Finance or the payment gateway.</p>
      )}
    </div>
  );
}
