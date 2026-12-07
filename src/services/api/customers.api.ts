import type { CustomerService } from '../contracts';
import type { DocumentRef } from '@/types';
import { get, http, put } from './http';

export const customersApi: CustomerService = {
  list: (query) => get('/customers', query),
  get: (id) => get(`/customers/${id}`),
  me: () => get('/customers/me'),
  updateMe: (input) => put('/customers/me', input),
  async uploadMyDocument(category, file) {
    const form = new FormData();
    form.append('category', category);
    form.append('file', file);
    const { data } = await http.post<DocumentRef>('/customers/me/documents', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return data;
  },
};
