import type { PropertyService } from '../contracts';
import { del, get, patch, post, put } from './http';

export const propertiesApi: PropertyService = {
  list: (query) => get('/properties', query),
  get: (idOrSlug) => get(`/properties/${encodeURIComponent(idOrSlug)}`),
  locations: () => get('/properties/locations'),
  create: (input) => post('/properties', input),
  update: (id, input) => put(`/properties/${id}`, input),
  archive: (id) => post(`/properties/${id}/archive`),
  remove: (id) => del(`/properties/${id}`),
  setSalesReady: (id, salesReady) => patch(`/properties/${id}/sales-ready`, { salesReady }),
  addRoom: (propertyId, input) => post(`/properties/${propertyId}/rooms`, input),
  updateRoom: (propertyId, roomId, input) => put(`/properties/${propertyId}/rooms/${roomId}`, input),
  deleteRoom: (propertyId, roomId) => del(`/properties/${propertyId}/rooms/${roomId}`),
  addBed: (propertyId, roomId, label) => post(`/properties/${propertyId}/rooms/${roomId}/beds`, { label }),
  setBedStatus: (propertyId, bedId, status) => patch(`/properties/${propertyId}/beds/${bedId}`, { status }),
  availability: (propertyId, moveInDate) => get(`/properties/${propertyId}/availability`, { moveInDate }),
  performance: (propertyId) => get(`/properties/${propertyId}/performance`),
  updateDocumentStatus: (propertyId, documentId, status) => patch(`/properties/${propertyId}/documents/${documentId}`, { status }),
};
