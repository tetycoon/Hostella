/**
 * Single entry point for data access. Switch with VITE_USE_MOCKS.
 * The mock layer is loaded with a dynamic import so production builds with
 * VITE_USE_MOCKS=false do not ship sample data in the main bundle.
 */
import { env } from '@/config/env';
import type { Services } from './contracts';
import { restServices } from './api';

let services: Services = restServices;

export async function initServices(): Promise<Services> {
  if (env.useMocks) {
    const { mockServices } = await import('./mock');
    services = mockServices;
  }
  return services;
}

/** Proxy so callers can import `api` once and always reach the active implementation. */
export const api: Services = new Proxy({} as Services, {
  get: (_t, key: keyof Services) => services[key],
});

export { ApiError } from './api/http';
export type * from './contracts';
