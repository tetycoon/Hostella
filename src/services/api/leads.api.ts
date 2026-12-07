import type { SalesService } from '../contracts';
import { get, patch, post } from './http';

const base = '/leads';

export const leadsApi: SalesService = {
  list: (query) => get(base, query),
  get: (id) => get(`${base}/${id}`),
  create: (input) => post(base, input),
  update: (id, input) => patch(`${base}/${id}`, input),
  moveStage: (id, stage) => post(`${base}/${id}/stage`, { stage }),
  toggleChecklist: (id, stage, itemId, done) => patch(`${base}/${id}/stages/${stage}/checklist/${itemId}`, { done }),
  addActivity: (id, activity) => post(`${base}/${id}/activities`, activity),
  assign: (id, employeeId) => post(`${base}/${id}/assignee`, { employeeId }),
  setOutcome: (id, outcome, reason) => post(`${base}/${id}/outcome`, { outcome, reason }),
  setFollowUpDate: (id, date) => patch(`${base}/${id}`, { followUpDate: date }),
  matchProperties: (id) => get(`${base}/${id}/matches`),
  presentProperties: (id, propertyIds, channel) => post(`${base}/${id}/presentations`, { propertyIds, channel }),
  scheduleVisit: (id, propertyId, scheduledAt) => post(`${base}/${id}/visits`, { propertyId, scheduledAt }),
  updateVisit: (id, visitId, status, feedback) => patch(`${base}/${id}/visits/${visitId}`, { status, feedback }),
  addFollowUp: (id, dueAt, note) => post(`${base}/${id}/follow-ups`, { dueAt, note }),
  completeFollowUp: (id, followUpId) => post(`${base}/${id}/follow-ups/${followUpId}/complete`),
  linkBooking: (id, bookingId) => post(`${base}/${id}/booking`, { bookingId }),
};
