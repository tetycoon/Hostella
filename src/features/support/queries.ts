import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { TicketService } from '@/services';

export const useTickets = (q: Parameters<TicketService['list']>[0]) => useQuery({ queryKey: [...qk.tickets, 'list', q], queryFn: () => api.tickets.list(q), placeholderData: keepPreviousData });
export const useTicket = (id?: string) => useQuery({ queryKey: [...qk.tickets, 'detail', id], queryFn: () => api.tickets.get(id!), enabled: !!id });
export const useMyTickets = () => useQuery({ queryKey: [...qk.tickets, 'mine'], queryFn: () => api.tickets.mine() });
