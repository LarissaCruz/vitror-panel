import { API_BASE } from './api';

export type FieldType = 'text' | 'number' | 'select' | 'boolean';

export type SectionField = {
  /** Identificador do dado salvo. Vem da API; campo novo ainda não tem. */
  key?: string;
  label: string;
  type: FieldType;
  options: string[];
  unit: string;
  required: boolean;
  filter: boolean;
  card: boolean;
};

export type Section = {
  id: string;
  key: string;
  name: string;
  icon: string;
  active: boolean;
  system: boolean;
  fields: SectionField[];
  coreFields: string[];
};

export type SectionInput = Pick<Section, 'name' | 'icon' | 'active' | 'fields'>;
export type SectionsMeta = { icons: string[]; commonFields: string[] };
export type AdminSession = { token: string; expiresAt: number; name: string };

export class SectionsError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Fica só nesta aba do navegador e separado do login do lojista.
const KEY = 'vitror_sections_admin';

export function getAdminSession(): AdminSession | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(KEY) || 'null') as AdminSession | null;
    return session && session.expiresAt > Date.now() ? session : null;
  } catch { return null; }
}

export function clearAdminSession() {
  sessionStorage.removeItem(KEY);
}

// Não usa o `api` do painel: ele envia o token do lojista e encerra a sessão dele em caso de 401.
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getAdminSession()?.token;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/sections/admin${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new SectionsError('Não foi possível conectar ao servidor. Verifique sua internet e tente de novo.', 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) clearAdminSession();
    // Em 401 e 403 o Strapi responde só um texto genérico em inglês.
    const message = res.status === 401
      ? (path === '/login' ? 'E-mail ou senha do Strapi incorretos.' : 'Seu acesso expirou. Entre novamente.')
      : res.status === 403
        ? 'Este usuário do Strapi não é administrador (Super Admin).'
        : data?.error?.message || `Erro no servidor (HTTP ${res.status}).`;
    throw new SectionsError(message, res.status);
  }
  return data as T;
}

export const sectionsApi = {
  login: async (email: string, password: string) => {
    clearAdminSession();
    const { data } = await request<{ data: AdminSession }>('POST', '/login', { email, password });
    sessionStorage.setItem(KEY, JSON.stringify(data));
    return data;
  },
  list: () => request<{ data: Section[]; meta: SectionsMeta }>('GET', ''),
  create: (input: SectionInput) => request<{ data: Section }>('POST', '', { data: input }),
  update: (id: string, input: SectionInput) => request<{ data: Section }>('PUT', `/${id}`, { data: input }),
  order: (ids: string[]) => request<{ data: Section[] }>('PUT', '/order', { data: { ids } }),
  remove: (id: string) => request<{ data: { id: string } }>('DELETE', `/${id}`),
};
