import { api, type StrapiList, type StrapiOne } from './api';
import type { AiVehicleSuggestion, AssistantReply, Campaign, InstagramCallbackResult, InstagramPublishResult, InstagramStatus, InstagramTemplate, InstagramTemplateState, Listing, ListingSummary, MeAccess, Media, SiteImportJob, SiteImportKind, Store, TeamCandidate, TeamList, TeamMember } from './types';

/** Registros por página no carregamento incremental das listas. */
export const PAGE_SIZE = 30;

type ListQuery = {
  page?: number;
  pageSize?: number;
  fields?: string[];
  /** Relações/componentes necessários e os campos usados de cada um. */
  populate?: Record<string, string[]>;
  sort?: string[];
};

/** Monta a consulta no formato nativo do Strapi (pagination, fields, populate e sort). */
function listParams({ page = 1, pageSize = PAGE_SIZE, fields = [], populate = {}, sort = ['createdAt:desc'] }: ListQuery) {
  const p = new URLSearchParams();
  p.set('pagination[page]', String(page));
  p.set('pagination[pageSize]', String(pageSize));
  fields.forEach((field, i) => p.set(`fields[${i}]`, field));
  for (const [relation, relationFields] of Object.entries(populate)) {
    relationFields.forEach((field, i) => p.set(`populate[${relation}][fields][${i}]`, field));
  }
  // O id desempata registros criados juntos: sem isso, itens podem repetir ou sumir entre páginas.
  [...sort, 'id:desc'].forEach((value, i) => p.set(`sort[${i}]`, value));
  return p;
}

const MEDIA_FIELDS = ['url', 'formats'];

export const storesApi = {
  // Lojas do próprio usuário (escopo de acesso do painel). Não traz os anúncios de cada loja.
  list: () => api.get<StrapiList<Store>>('/api/stores?' + listParams({
    pageSize: 100,
    populate: { avatar: MEDIA_FIELDS, cover: MEDIA_FIELDS, sellers: ['username', 'email'], owner: ['username', 'email'] },
  })),
  get: (id: string | number) => api.get<StrapiOne<Store>>('/api/stores/' + id + '?populate=*'),
  create: (data: Partial<Store>) => api.post<StrapiOne<Store>>('/api/stores', { data }),
  update: (id: string | number, data: Partial<Store>) => api.put<StrapiOne<Store>>('/api/stores/' + id, { data }),
  remove: (id: string | number) => api.del<StrapiOne<Store>>('/api/stores/' + id),
};

export const listingsApi = {
  /** Página do catálogo com o que a tabela exibe; a edição busca o anúncio completo com `get`. */
  list: (opts: { page?: number; pageSize?: number; status?: string; search?: string; storeId?: string; photos?: boolean } = {}) => {
    const p = listParams({
      page: opts.page,
      pageSize: opts.pageSize,
      fields: ['title', 'kind', 'section', 'extras', 'price', 'city', 'cities', 'status', 'createdAt'],
      populate: { vehicle: ['year', 'mileageKm'], land: ['areaM2', 'transaction'], store: ['name'], ...(opts.photos ? { photos: MEDIA_FIELDS } : {}) },
    });
    // Dentro de $and porque o backend sobrescreve filters[store] com as lojas acessíveis.
    if (opts.storeId) p.set('filters[$and][0][store][id][$eq]', opts.storeId);
    if (opts.status) p.set('filters[status][$eq]', opts.status);
    if (opts.search) p.set('filters[title][$containsi]', opts.search);
    return api.get<StrapiList<Listing>>('/api/listings?' + p);
  },
  /** Anúncios mais vistos, já ordenados pelo Strapi. */
  top: (limit: number) => api.get<StrapiList<Listing>>('/api/listings?' + listParams({
    pageSize: limit,
    fields: ['title', 'price', 'status', 'views', 'clicks', 'createdAt'],
    populate: { photos: MEDIA_FIELDS },
    sort: ['views:desc', 'createdAt:desc'],
  })),
  summary: async (): Promise<ListingSummary> => {
    try {
      return (await api.get<StrapiOne<ListingSummary>>('/api/listings/summary')).data;
    } catch (e: any) {
      if (e?.status !== 404) throw e;
      // Backend ainda sem /listings/summary: conta por meta.pagination.total, sem baixar os anúncios.
      const count = async (filters: Record<string, string> = {}) => {
        const p = listParams({ pageSize: 1, fields: ['title'] });
        for (const [key, value] of Object.entries(filters)) p.set(key, value);
        const res = await api.get<StrapiList<Listing>>('/api/listings?' + p);
        return res.meta?.pagination?.total ?? 0;
      };
      const since = new Date(Date.now() - 30 * 86400000).toISOString();
      const [total, published, paused, sold, publishedLast30Days] = await Promise.all([
        count(),
        count({ 'filters[status][$eq]': 'published' }),
        count({ 'filters[status][$eq]': 'paused' }),
        count({ 'filters[status][$eq]': 'sold' }),
        count({ 'filters[status][$eq]': 'published', 'filters[createdAt][$gte]': since }),
      ]);
      return { total, published, paused, sold, publishedLast30Days, views: 0, clicks: 0, favorites: 0, withFavorites: 0 };
    }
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
  list: (opts: { page?: number; pageSize?: number; status?: string } = {}) => {
    const p = listParams({
      page: opts.page,
      pageSize: opts.pageSize,
      fields: ['name', 'objective', 'audience', 'budget', 'startDate', 'endDate', 'status', 'clicks', 'createdAt'],
      populate: { banner: MEDIA_FIELDS, store: ['name'] },
    });
    if (opts.status) p.set('filters[status][$eq]', opts.status);
    return api.get<StrapiList<Campaign>>('/api/campaigns?' + p);
  },
  /** Opções dos campos de seleção: só id e nome. */
  options: (storeId?: string) => {
    const p = listParams({ pageSize: 100, fields: ['name'] });
    // Dentro de $and porque o backend sobrescreve filters[store] com as lojas acessíveis.
    if (storeId) p.set('filters[$and][0][store][id][$eq]', storeId);
    return api.get<StrapiList<Campaign>>('/api/campaigns?' + p);
  },
  get: (id: string | number) => api.get<StrapiOne<Campaign>>('/api/campaigns/' + id + '?populate=*'),
  create: (data: Partial<Campaign>) => api.post<StrapiOne<Campaign>>('/api/campaigns', { data }),
  update: (id: string | number, data: Partial<Campaign>) => api.put<StrapiOne<Campaign>>('/api/campaigns/' + id, { data }),
  remove: (id: string | number) => api.del<StrapiOne<Campaign>>('/api/campaigns/' + id),
};

export const accessApi = {
  me: () => api.get<StrapiOne<MeAccess>>('/api/employee-profiles/me'),
};

export const teamApi = {
  list: (page = 1) => api.get<TeamList>(`/api/employee-profiles?pagination[page]=${page}&pagination[pageSize]=${PAGE_SIZE}`),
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
  chat: (body: { messages: Array<{ role: 'user' | 'assistant'; content: string }>; draft?: unknown; image?: string }) =>
    api.post<StrapiOne<AssistantReply>>('/api/listings/assistant', body),
  importStatus: (id: string) => api.get<StrapiOne<SiteImportJob>>('/api/listings/site-import/' + id),
  importStart: (id: string, body: { store: number; kinds: SiteImportKind[]; publish: boolean }) =>
    api.post<StrapiOne<SiteImportJob>>('/api/listings/site-import/' + id + '/start', body),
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
  template: (storeId: string | number) =>
    api.get<StrapiOne<InstagramTemplateState>>('/api/instagram/template?storeId=' + encodeURIComponent(String(storeId))),
  saveTemplate: (storeId: string | number, template: InstagramTemplate) =>
    api.put<StrapiOne<InstagramTemplate>>('/api/instagram/template', {
      data: { ...template, storeId: Number(storeId), background: template.background?.id ?? null, logo: template.logo?.id ?? null },
    }),
  publish: (storeId: string | number, caption: string, images: Blob[]) => {
    const form = new FormData();
    form.append('storeId', String(storeId));
    form.append('caption', caption);
    images.forEach((image, i) => form.append('images', image, `post-${i + 1}.jpg`));
    return api.postForm<StrapiOne<InstagramPublishResult>>('/api/instagram/publish', form);
  },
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

/** URL de exibição de uma mídia do Strapi (versão pequena quando existir). */
export function mediaUrl(media?: Media | Media[] | null): string | null {
  const item = Array.isArray(media) ? media[0] : media;
  if (!item) return null;
  const raw = item.formats?.small?.url || item.formats?.thumbnail?.url || item.url;
  if (!raw) return null;
  return /^https?:\/\//.test(raw) ? raw : api.base + raw;
}
