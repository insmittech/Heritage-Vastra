import type { ApiHealthResponse } from '../types/catalogue';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export async function fetchApiHealth(signal?: AbortSignal): Promise<ApiHealthResponse> {
  const response = await fetch(`${API_BASE}/health`, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return (await response.json()) as ApiHealthResponse;
}
