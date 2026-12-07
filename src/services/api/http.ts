import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import type { ApiErrorBody } from '@/types';
import { SESSION_EXPIRED_EVENT, tokenStore } from '../auth/tokenStore';

/** Error type thrown by every service (REST and mock alike). */
export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: ApiErrorBody['fieldErrors'];

  constructor(status: number, message: string, code?: string, fieldErrors?: ApiErrorBody['fieldErrors']) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20_000,
  withCredentials: true, // sends the httpOnly refresh cookie
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  // Spring expects repeated params for arrays: amenities=a&amenities=b
  paramsSerializer: { indexes: null },
});

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  try {
    const { data } = await axios.post<{ accessToken: string }>(`${env.apiBaseUrl}/auth/refresh`, null, { withCredentials: true });
    tokenStore.set(data.accessToken);
    return data.accessToken;
  } catch {
    tokenStore.set(null);
    return null;
  }
}

http.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ApiErrorBody>) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      refreshPromise ??= refreshAccessToken().finally(() => (refreshPromise = null));
      const token = await refreshPromise;
      if (token) return http(original);
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    throw toApiError(error);
  },
);

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined;
    if (!error.response) return new ApiError(0, 'Unable to reach the server. Check your connection and try again.', 'NETWORK');
    return new ApiError(error.response.status, body?.message ?? error.message, body?.code, body?.fieldErrors);
  }
  return new ApiError(500, error instanceof Error ? error.message : 'Unexpected error');
}

/** Small helpers that unwrap `data`. */
export const get = <T>(url: string, params?: object) => http.get<T>(url, { params }).then((r) => r.data);
export const post = <T>(url: string, body?: unknown) => http.post<T>(url, body).then((r) => r.data);
export const put = <T>(url: string, body?: unknown) => http.put<T>(url, body).then((r) => r.data);
export const patch = <T>(url: string, body?: unknown) => http.patch<T>(url, body).then((r) => r.data);
export const del = <T = void>(url: string) => http.delete<T>(url).then((r) => r.data);
