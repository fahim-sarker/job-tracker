import type { Application, ApplicationStatus, Page, User } from './types';

const TOKEN_KEY = 'jt:token';
const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the API running?');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      body?.error?.message ?? body?.error ?? `Request failed (${response.status})`;
    if (response.status === 401) {
      tokenStore.clear();
    }
    throw new ApiError(response.status, String(message));
  }

  return body as T;
}

interface Session {
  user: User;
  token: string;
}

export interface ListParams {
  status?: ApplicationStatus;
  search?: string;
  sort?: 'appliedAt' | 'createdAt' | 'company' | 'status';
  order?: 'asc' | 'desc';
  limit?: number;
}

export const api = {
  login: (email: string, password: string) =>
    request<Session>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    request<Session>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  me: () => request<{ user: User }>('/auth/me'),

  list: (params: ListParams = {}) => {
    const query = new URLSearchParams();
    query.set('limit', String(params.limit ?? 100));
    query.set('sort', params.sort ?? 'appliedAt');
    query.set('order', params.order ?? 'desc');
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    return request<Page<Application>>(`/applications?${query.toString()}`);
  },

  create: (body: Record<string, unknown>) =>
    request<{ data: Application }>('/applications', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (id: string, body: Record<string, unknown>) =>
    request<{ data: Application }>(`/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  remove: (id: string) => request<void>(`/applications/${id}`, { method: 'DELETE' }),
};
