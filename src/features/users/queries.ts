import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, type UserService } from '@/services';
import { qk } from '@/services/queryKeys';

export const useUsers = (q: Parameters<UserService['list']>[0]) => useQuery({ queryKey: [...qk.users, q], queryFn: () => api.users.list(q), placeholderData: keepPreviousData });
export const useEmployees = () => useQuery({ queryKey: qk.employees, queryFn: () => api.users.employees(), staleTime: 5 * 60_000 });
