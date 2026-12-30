import { getToken, getRefreshToken, updateToken, clearSession } from './auth';
import type { Pagination } from './types';

const configuredApiUrl = import.meta.env.VITE_API_URL;

// Evita mixed content: página HTTPS não pode chamar API HTTP.
const isMixedContent =
  import.meta.env.PROD &&
  window.location.protocol === 'https:' &&
  configuredApiUrl?.startsWith('http:');

const BASE = (
  isMixedContent
    ? window.location.origin
    : configuredApiUrl || (import.meta.env.PROD ? window.location.origin : 'http://localhost:1337')
).replace(/\/$/, '');

// Exposto para exibir a conexão atual na tela de login
export const API_BASE = BASE;

type ApiError = { message: string; status?: number; details?: unknown };

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Strapi access tokens are short-lived. When one expires, exchange the stored
 * refresh token for a new access token (and keep the rotated refresh token).
 */
async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;
    try {
      const res = await fetch(BASE + '/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (!data?.jwt) return null;
      updateToken(data.jwt, data.refreshToken);
      return data.jwt as string;
    } catch {
      return null;
    }
  })();

  try { return await refreshInFlight; }
  finally { refreshInFlight = null; }
}

async function request<T>(path: string, init: RequestInit = {}, options: { auth?: boolean } = {}): Promise<T> {
  const canAuth = options.auth !== false;
  let token = canAuth ? getToken() : null;

  const send = (bearer: string | null) => {
    const headers = new Headers(init.headers || {});
    if (!headers.has('Content-Type') && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    if (bearer) headers.set('Authorization', 'Bearer ' + bearer);
    return fetch(BASE + path, { ...init, headers });
  };

  let res: Response;
  try {
    res = await send(token);
    if (res.status === 401 && canAuth) {
      const renewed = await refreshAccessToken();
      if (renewed) {
        token = renewed;
        res = await send(token);
      }
    }
  } catch {
    const err: ApiError = { message: 'Nao foi possivel conectar ao backend. Verifique se o Strapi esta rodando.' };
    throw err;
  }

  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    if (res.status === 401) clearSession();
    const serverMsg = (data && (data.error?.message || data.message)) || `Erro ao comunicar com o servidor (HTTP ${res.status}).`;
    const msg = res.status === 401 && canAuth
      ? 'Sua sessão expirou. Faça login novamente.'
      : res.status === 403
        ? 'Acesso negado (403). Seu usuário não tem permissão para este conteúdo no Strapi. Peça ao administrador para liberar as permissões na role do usuário.'
        : serverMsg;
    const err: ApiError = { message: msg, status: res.status, details: data };
    throw err;
  }
  return data as T;
}

export type StrapiList<T> = { data: T[]; meta?: { pagination?: Pagination } };
export type StrapiOne<T> = { data: T };

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(files: File[]) => {
    const fd = new FormData();
    files.forEach((file) => fd.append('files', file));
    return request<T>('/api/upload', { method: 'POST', body: fd });
  },
  postForm: <T>(path: string, body: FormData) => request<T>(path, { method: 'POST', body }),
  base: BASE,
};

export type UploadedFile = { id: number; name: string; url: string; mime?: string; formats?: Record<string, { url: string }> };

export type Seller = { id: number; username?: string; email: string; name?: string };

export async function listSellers(): Promise<Seller[]> {
  const res = await request<Seller[] | { data: Seller[] }>('/api/users?pagination[pageSize]=100&sort=username:asc');
  return Array.isArray(res) ? res : res.data || [];
}

export async function createSeller(payload: { username: string; email: string; password: string }): Promise<Seller> {
  // Uses the public registration endpoint so the new user receives the default
  // "authenticated" role. Creating through /api/users would require sending a role id.
  const res = await register(payload);
  return res.user;
}

export async function login(identifier: string, password: string) {
  return request<{ jwt: string; refreshToken?: string; user: { id: number; username: string; email: string } }>('/api/auth/local', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  }, { auth: false });
}

export async function register(payload: { username: string; email: string; password: string }) {
  return request<{ jwt: string; refreshToken?: string; user: { id: number; username: string; email: string } }>('/api/auth/local/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, { auth: false });
}

/** Exclui a conta de quem informou o e-mail e a senha. Não usa nem altera a sessão aberta no portal. */
export async function deleteAccount(identifier: string, password: string) {
  const { jwt } = await login(identifier, password);
  await request('/api/account', { method: 'DELETE', headers: { Authorization: 'Bearer ' + jwt } }, { auth: false });
}

export async function me() {
  return request<{ id: number; username: string; email: string }>('/api/users/me');
}
