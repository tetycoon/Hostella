import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, type SalesService } from '@/services';
import { qk } from '@/services/queryKeys';

export const useLeads = (q: Parameters<SalesService['list']>[0]) => useQuery({ queryKey: [...qk.leads, 'list', q], queryFn: () => api.sales.list(q), placeholderData: keepPreviousData });
export const useLead = (id?: string) => useQuery({ queryKey: [...qk.leads, 'detail', id], queryFn: () => api.sales.get(id!), enabled: !!id });
export const useLeadMatches = (id?: string, enabled = true) => useQuery({ queryKey: [...qk.leads, 'matches', id], queryFn: () => api.sales.matchProperties(id!), enabled: !!id && enabled });
