// The single place that talks to the backend (gym_services).
// Features call these helpers instead of using fetch directly.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/**
 * A non-2xx response. `message` keeps the "API {status}: {path}" form existing callers check;
 * `status` and the parsed JSON `body` (when there is one) let callers react to error details.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    readonly body: unknown,
    /** Response headers, e.g. Retry-After on 429. */
    readonly headers: Headers = new Headers()
  ) {
    super(`API ${status}: ${path}`);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    throw new ApiError(res.status, path, body, res.headers);
  }
  // 204 No Content (and other empty bodies): nothing to parse.
  if (res.status === 204 || res.headers.get('content-length') === '0') return undefined as T;
  return res.json() as Promise<T>;
}

export const apiClient = {
  /** `headers` for request metadata such as Authorization. */
  get: <T>(
    path: string,
    init?: Pick<RequestInit, 'signal' | 'cache'> & { headers?: Record<string, string> }
  ) => request<T>(path, init),
  /** `headers` for request metadata such as an Idempotency-Key. */
  post: <T>(path: string, body: unknown, headers?: Record<string, string>) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body), headers }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
