import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, type PartnerOnboardingService } from '@/services';
import { qk } from '@/services/queryKeys';

export const usePartnerLeads = (q: Parameters<PartnerOnboardingService['list']>[0]) => useQuery({ queryKey: [...qk.partnerLeads, 'list', q], queryFn: () => api.partnerOnboarding.list(q), placeholderData: keepPreviousData });
export const usePartnerLead = (id?: string) => useQuery({ queryKey: [...qk.partnerLeads, 'detail', id], queryFn: () => api.partnerOnboarding.get(id!), enabled: !!id });
