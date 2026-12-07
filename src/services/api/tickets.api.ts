import type { TicketService } from '../contracts';
import { get, patch, post } from './http';

const base = '/tickets';

export const ticketsApi: TicketService = {
  list: (query) => get(base, query),
  get: (id) => get(`${base}/${id}`),
  mine: () => get(`${base}/me`),
  create: (input) => post(base, input),
  setStatus: (id, status) => patch(`${base}/${id}`, { status }),
  moveStage: (id, stage) => post(`${base}/${id}/stage`, { stage }),
  assign: (id, employeeId) => post(`${base}/${id}/assignee`, { employeeId }),
  addActivity: (id, activity) => post(`${base}/${id}/activities`, activity),
  escalate: (id, to, reason) => post(`${base}/${id}/escalations`, { to, reason }),
  resolve: (id, resolutionNotes) => post(`${base}/${id}/resolution`, { resolutionNotes }),
  submitFeedback: (id, rating, comment) => post(`${base}/${id}/feedback`, { rating, comment }),
  reply: (id, message) => post(`${base}/${id}/replies`, { message }),
};
