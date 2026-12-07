import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { CommissionStatementStatus, PageQuery, Payment, PaymentQuery } from '@/types';
import { downloadBlob } from '@/utils/export';

export const usePayments = (q: PaymentQuery, enabled = true) => useQuery({ queryKey: [...qk.payments, 'list', q], queryFn: () => api.payments.list(q), placeholderData: keepPreviousData, enabled });
export const useMyPayments = () => useQuery({ queryKey: [...qk.payments, 'mine'], queryFn: () => api.payments.mine() });
export const useStatements = (q: PageQuery & { partnerId?: string; status?: CommissionStatementStatus }) =>
  useQuery({ queryKey: [...qk.statements, q], queryFn: () => api.payments.statements(q) });

export async function downloadReceipt(p: Payment) {
  try {
    const blob = await api.payments.downloadReceipt(p.id);
    downloadBlob(blob, `${p.receiptNumber ?? p.paymentNumber}.${blob.type === 'application/pdf' ? 'pdf' : 'txt'}`);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
