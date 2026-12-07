import type { NotificationService, PublicService } from '../contracts';
import { get, post } from './http';

export const notificationsApi: NotificationService = {
  list: () => get('/notifications'),
  markRead: (id) => post(`/notifications/${id}/read`),
  markAllRead: () => post('/notifications/read-all'),
};

export const publicApi: PublicService = {
  submitEnquiry: (input) => post('/public/enquiries', input),
};
