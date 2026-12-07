import type { PartnerService } from '../contracts';
import { get, patch, post, put } from './http';

const base = '/partners';

export const partnersApi: PartnerService = {
  list: (query) => get(base, query),
  get: (id) => get(`${base}/${id}`),
  me: () => get(`${base}/me`),
  create: (input) => post(base, input),
  update: (id, input) => patch(`${base}/${id}`, input),
  performance: (id) => get(`${base}/${id}/performance`),
  availabilityUpdates: (partnerId) => get(`${base}/${partnerId}/availability-updates`),
  submitAvailability: (partnerId, input) => post(`${base}/${partnerId}/availability-updates`, input),
  verifyAvailability: (partnerId, updateId) => post(`${base}/${partnerId}/availability-updates/${updateId}/verify`),
  issues: (partnerId) => get(`${base}/${partnerId}/issues`),
  createIssue: (partnerId, input) => post(`${base}/${partnerId}/issues`, input),
  updateIssue: (partnerId, issueId, input) => patch(`${base}/${partnerId}/issues/${issueId}`, input),
  addReview: (partnerId, input) => post(`${base}/${partnerId}/reviews`, input),
  updateRenewal: (partnerId, input) => put(`${base}/${partnerId}/renewal`, input),
  toggleRelationshipChecklist: (partnerId, stage, itemId, done) => patch(`${base}/${partnerId}/relationship/${stage}/checklist/${itemId}`, { done }),
  updateRoomPrice: (partnerId, propertyId, roomId, monthlyRent) => patch(`${base}/${partnerId}/properties/${propertyId}/rooms/${roomId}/price`, { monthlyRent }),
};
