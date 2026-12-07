import type { OnboardingService } from '../contracts';
import { get, patch, post, put } from './http';

const base = '/onboarding-cases';

export const onboardingApi: OnboardingService = {
  list: (query) => get(base, query),
  get: (id) => get(`${base}/${id}`),
  mine: () => get(`${base}/me`),
  toggleChecklist: (id, stage, itemId, done) => patch(`${base}/${id}/stages/${stage}/checklist/${itemId}`, { done }),
  advance: (id) => post(`${base}/${id}/advance`),
  setKycStatus: (id, documentId, status, note) => patch(`${base}/${id}/documents/${documentId}`, { status, note }),
  saveWelcomeInfo: (id, info) => put(`${base}/${id}/welcome-info`, info),
  recordCheckIn: (id, data) => post(`${base}/${id}/check-in`, data),
  submitFeedback: (id, rating, comment) => post(`${base}/${id}/feedback`, { rating, comment }),
  addActivity: (id, activity) => post(`${base}/${id}/activities`, activity),
  assign: (id, employeeId) => post(`${base}/${id}/assignee`, { employeeId }),
};
