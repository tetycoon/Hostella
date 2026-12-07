import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, type OnboardingService } from '@/services';
import { qk } from '@/services/queryKeys';

export const useOnboardingCases = (q: Parameters<OnboardingService['list']>[0]) => useQuery({ queryKey: [...qk.onboarding, 'list', q], queryFn: () => api.onboarding.list(q), placeholderData: keepPreviousData });
export const useOnboardingCase = (id?: string) => useQuery({ queryKey: [...qk.onboarding, 'detail', id], queryFn: () => api.onboarding.get(id!), enabled: !!id });
export const useMyOnboarding = () => useQuery({ queryKey: [...qk.onboarding, 'mine'], queryFn: () => api.onboarding.mine() });
