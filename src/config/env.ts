/** Typed access to Vite environment variables. Never put secrets here: everything in VITE_* is public. */
const raw = import.meta.env;

export const env = {
  apiBaseUrl: (raw.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:8080/api/v1',
  useMocks: String(raw.VITE_USE_MOCKS ?? 'true') === 'true',
  mockLatencyMs: Number(raw.VITE_MOCK_LATENCY_MS ?? 350),
  supportEmail: (raw.VITE_SUPPORT_EMAIL as string | undefined) ?? 'support@example.com',
  supportPhone: (raw.VITE_SUPPORT_PHONE as string | undefined) ?? '+91 00000 00000',
  isDev: raw.DEV,
} as const;
