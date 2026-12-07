import type { ReportService } from '../contracts';
import { get } from './http';

export const reportsApi: ReportService = {
  dashboard: () => get('/dashboard/admin'),
  report: (key, filters) => get(`/reports/${key}`, filters),
  search: (q) => get('/search', { q }),
};
