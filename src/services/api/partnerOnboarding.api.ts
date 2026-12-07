import type { PartnerOnboardingService } from '../contracts';
import { get, patch, post, put } from './http';

const base = '/partner-leads';

export const partnerOnboardingApi: PartnerOnboardingService = {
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
  saveQualification: (id, q) => put(`${base}/${id}/qualification`, q),
  saveAssessment: (id, a) => put(`${base}/${id}/assessment`, a),
  saveCommercials: (id, c) => put(`${base}/${id}/commercials`, c),
  setAgreementStatus: (id, status, reference) => put(`${base}/${id}/agreement`, { status, reference }),
  convertToPartner: (id) => post(`${base}/${id}/convert`),
};
