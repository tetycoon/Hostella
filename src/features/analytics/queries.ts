import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { ReportFilters, ReportKey } from '@/types';

export const useAdminDashboard = () => useQuery({ queryKey: qk.dashboard, queryFn: () => api.reports.dashboard() });
export const useReport = (key: ReportKey, f: ReportFilters) => useQuery({ queryKey: [...qk.reports, key, f], queryFn: () => api.reports.report(key, f), placeholderData: keepPreviousData });
