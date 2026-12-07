import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { BookingQuery, PageQuery } from '@/types';

export const useBookings = (q: BookingQuery) => useQuery({ queryKey: [...qk.bookings, 'list', q], queryFn: () => api.bookings.list(q), placeholderData: keepPreviousData });
export const useBooking = (id?: string) => useQuery({ queryKey: [...qk.bookings, 'detail', id], queryFn: () => api.bookings.get(id!), enabled: !!id });
export const useMyBookings = () => useQuery({ queryKey: [...qk.bookings, 'mine'], queryFn: () => api.bookings.mine() });
export const useRenewals = (q: PageQuery & { customerId?: string }) => useQuery({ queryKey: [...qk.renewals, q], queryFn: () => api.bookings.renewals(q) });
