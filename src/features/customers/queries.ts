import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, type CustomerService } from '@/services';
import { qk } from '@/services/queryKeys';

export const useCustomers = (q: Parameters<CustomerService['list']>[0]) => useQuery({ queryKey: [...qk.customers, q], queryFn: () => api.customers.list(q), placeholderData: keepPreviousData });
export const useMe = () => useQuery({ queryKey: qk.me, queryFn: () => api.customers.me() });
