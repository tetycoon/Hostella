import type { BookingService } from '../contracts';
import { get, patch, post } from './http';

export const bookingsApi: BookingService = {
  list: (query) => get('/bookings', query),
  get: (id) => get(`/bookings/${id}`),
  mine: () => get('/bookings/me'),
  quote: (req) => post('/bookings/quote', req),
  create: (req) => post('/bookings', req),
  confirmAvailability: (id) => post(`/bookings/${id}/availability-confirmation`),
  partnerRespond: (id, decision, note) => post(`/bookings/${id}/partner-response`, { decision, note }),
  allocate: (id, req) => post(`/bookings/${id}/allocation`, req),
  requestCancellation: (id, reason) => post(`/bookings/${id}/cancellation-request`, { reason }),
  decideCancellation: (id, decision, note) => post(`/bookings/${id}/cancellation-decision`, { decision, note }),
  setMoveOutDate: (id, moveOutDate) => patch(`/bookings/${id}`, { moveOutDate }),
  renewals: (query) => get('/renewals', query),
  requestRenewal: (bookingId, requestedUntil, note) => post('/renewals', { bookingId, requestedUntil, note }),
  decideRenewal: (id, decision, note) => post(`/renewals/${id}/decision`, { decision, note }),
};
