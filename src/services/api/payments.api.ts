import type { PaymentService } from '../contracts';
import { ApiError, get, http, patch, post } from './http';

export const paymentsApi: PaymentService = {
  list: (query) => get('/payments', query),
  get: (id) => get(`/payments/${id}`),
  mine: () => get('/payments/me'),
  initiate: (bookingId, method) => post('/payments/initiate', { bookingId, method }),
  simulateGatewayCompletion: () => Promise.reject(new ApiError(400, 'Payment simulation is only available in development mock mode.')),
  verify: (paymentId, reference, note) => post(`/payments/${paymentId}/verification`, { reference, note }),
  markFailed: (paymentId, note) => post(`/payments/${paymentId}/failure`, { note }),
  recordOutgoing: (input) => post('/payments/outgoing', input),
  async downloadReceipt(paymentId) {
    const { data } = await http.get<Blob>(`/payments/${paymentId}/receipt`, { responseType: 'blob' });
    return data;
  },
  statements: (query) => get('/commission-statements', query),
  setStatementStatus: (id, status) => patch(`/commission-statements/${id}`, { status }),
};
