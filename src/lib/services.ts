import { api, type StrapiList, type StrapiOne } from './api';
import type { AiVehicleSuggestion, Campaign, InstagramCallbackResult, InstagramStatus, Listing, MeAccess, Store, TeamCandidate, TeamList, TeamMember } from './types';

export const storesApi = {
  list: () => api.get<StrapiList<Store>>('/api/stores?populate=*&sort=createdAt:desc'),
  get: (id: string | number) => api.get<StrapiOne<Store>>('/api/stores/' + id + '?populate=*'),
  create: (data: Partial<Store>) => api.post<StrapiOne<Store>>('/api/stores', { data }),
  update: (id: string | number, data: Partial<Store>) => api.put<StrapiOne<Store>>('/api/stores/' + id, { data }),
  remove: (id: string | number) => api.del<StrapiOne<Store>>('/api/stores/' + id),
};

export const listingsApi = {
  list: (opts: { status?: string; kind?: string; search?: string } = {}) => {
    const p = new URLSearchParams();
    p.set('populate', '*');
    p.set('sort', 'createdAt:desc');
    p.set('pagination[pageSize]', '100');
    if (opts.status) p.set('filters[status][$eq]', opts.status);
    if (opts.kind) p.set('filters[kind][$eq]', opts.kind);
    if (opts.search) p.set('filters[title][$containsi]', opts.search);
    return api.get<StrapiList<Listing>>('/api/listings?' + p.toString());
  },
  get: (id: string | number) => api.get<StrapiOne<Listing>>('/api/listings/' + id + '?populate=*'),
  analyzePhoto: (image: string) => api.post<StrapiOne<AiVehicleSuggestion>>('/api/listings/analyze-photo', { image }),
  create: (data: Partial<Listing>) => api.post<StrapiOne<Listing>>('/api/listings', { data }),
  update: (id: string | number, data: Partial<Listing>) => api.put<StrapiOne<Listing>>('/api/listings/' + id, { data }),
  remove: (id: string | number) => api.del<StrapiOne<Listing>>('/api/listings/' + id),
  removeAll: (storeId?: string | number) =>
    api.del<StrapiOne<{ deleted: number }>>(
      '/api/listings' + (storeId !== undefined ? '?store=' + encodeURIComponent(String(storeId)) : ''),
    ),
};

export const campaignsApi = {
  list: () => api.get<StrapiList<Campaign>>('/api/campaigns?populate=*&sort=createdAt:desc&pagination[pageSize]=100'),
  get: (id: string | number) => api.get<StrapiOne<Campaign>>('/api/campaigns/' + id + '?populate=*'),
  create: (data: Partial<Campaign>) => api.post<StrapiOne<Campaign>>('/api/campaigns', { data }),
  update: (id: string | number, data: Partial<Campaign>) => api.put<StrapiOne<Campaign>>('/api/campaigns/' + id, { data }),
  remove: (id: string | number) => api.del<StrapiOne<Campaign>>('/api/campaigns/' + id),
};

export const accessApi = {
  me: () => api.get<StrapiOne<MeAccess>>('/api/employee-profiles/me'),
};

export const teamApi = {
  list: () => api.get<TeamList>('/api/employee-profiles?pagination[pageSize]=200'),
  lookup: async (email: string): Promise<TeamCandidate> => {
    const res = await api.get<TeamList>('/api/employee-profiles?lookupEmail=' + encodeURIComponent(email));
    const found = res.meta?.lookup;
    if (!found) throw new Error('Nenhum usuário cadastrado com este e-mail.');
    return found;
  },
  create: (data: { user: number; store: number; permissions: string[]; active?: boolean; phone?: string }) =>
    api.post<StrapiOne<TeamMember>>('/api/employee-profiles', { data }),
  update: (id: string | number, data: { permissions?: string[]; active?: boolean; phone?: string }) =>
    api.put<StrapiOne<TeamMember>>('/api/employee-profiles/' + id, { data }),
  remove: (id: string | number) =>
    api.del<StrapiOne<{ documentId: string; deleted: boolean }>>('/api/employee-profiles/' + id),
};

export const assistantApi = {
  chat: (messages: Array<{ role: 'user' | 'assistant'; content: string }>) =>
    api.post<StrapiOne<{ reply: string }>>('/api/listings/assistant', { messages }),
};

export const instagramApi = {
  connectUrl: (storeId: string | number) =>
    api.get<StrapiOne<{ url: string }>>('/api/instagram/connect-url?storeId=' + encodeURIComponent(String(storeId))),
  callback: (code: string, state: string) =>
    api.post<StrapiOne<InstagramCallbackResult>>('/api/instagram/callback', { code, state }),
  status: (storeId: string | number) =>
    api.get<StrapiOne<InstagramStatus>>('/api/instagram/status?storeId=' + encodeURIComponent(String(storeId))),
  disconnect: (storeId: string | number) =>
    api.post<StrapiOne<{ disconnected: boolean }>>('/api/instagram/disconnect', { storeId: Number(storeId) }),
};

export function formatBRL(value?: number | string | null) {
  const n = typeof value === 'string' ? Number(value) : value;
  if (n === undefined || n === null || Number.isNaN(n)) return 'R$ 0';
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

export function statusLabel(status?: string) {
  return ({ published: 'Publicado', paused: 'Pausado', sold: 'Vendido', draft: 'Rascunho', active: 'Ativa', finished: 'Encerrada' } as Record<string,string>)[status || ''] || status || '-';
}

export function statusTone(status?: string) {
  if (status === 'published' || status === 'active') return 'bg-success-container text-on-success-container';
  if (status === 'paused' || status === 'draft') return 'bg-warning-container text-on-warning-container';
  if (status === 'sold' || status === 'finished') return 'bg-surface-variant text-on-surface-variant';
  return 'bg-primary-container text-on-primary-container';
}
