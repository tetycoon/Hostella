import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, type PartnerService } from '@/services';
import { qk } from '@/services/queryKeys';

export const usePartners = (q: Parameters<PartnerService['list']>[0], enabled = true) => useQuery({ queryKey: [...qk.partners, 'list', q], queryFn: () => api.partners.list(q), placeholderData: keepPreviousData, enabled });
export const usePartner = (id?: string) => useQuery({ queryKey: [...qk.partners, 'detail', id], queryFn: () => api.partners.get(id!), enabled: !!id });
export const useMyPartner = () => useQuery({ queryKey: [...qk.partners, 'me'], queryFn: () => api.partners.me() });
export const usePartnerPerformance = (id?: string) => useQuery({ queryKey: [...qk.partners, 'performance', id], queryFn: () => api.partners.performance(id!), enabled: !!id });
export const useAvailabilityUpdates = (id?: string) => useQuery({ queryKey: [...qk.partners, 'availability', id], queryFn: () => api.partners.availabilityUpdates(id!), enabled: !!id });
export const usePartnerIssues = (id?: string) => useQuery({ queryKey: [...qk.partners, 'issues', id], queryFn: () => api.partners.issues(id!), enabled: !!id });
