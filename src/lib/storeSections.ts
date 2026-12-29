import { api } from './api';
import type { SectionField } from './sections';

/** Seção como o lojista a vê: categoria da loja e campos extras do anúncio. */
export type StoreSection = { key: string; name: string; icon: string; system: boolean; active: boolean; fields: Array<SectionField & { key: string }> };
export type ExtraValues = Record<string, string | boolean>;

export const DEFAULT_SECTIONS: StoreSection[] = [
  { key: 'vehicles', name: 'Veículos', icon: 'directions_car', system: true, active: true, fields: [] },
  { key: 'land', name: 'Imóveis', icon: 'home', system: true, active: true, fields: [] },
];

export const fetchStoreSections = async () => (await api.get<{ data: StoreSection[] }>('/api/sections?panel=1')).data;

export function newListingPath(section: string): string {
  if (section === 'vehicles') return '/anuncios/novo';
  if (section === 'land') return '/anuncios/novo-terreno';
  return `/anuncios/novo/${section}`;
}

export const listingSection = (item: { kind?: string; section?: string | null }) =>
  item.section || (item.kind === 'land' ? 'land' : 'vehicles');

/** Valores salvos no anúncio, prontos para o formulário. */
export function toExtraValues(extras?: Record<string, unknown> | null): ExtraValues {
  return Object.fromEntries(Object.entries(extras ?? {}).map(([key, value]) => [key, typeof value === 'boolean' ? value : String(value ?? '')]));
}

/** Resumo para o catálogo e a prévia. */
export function extrasSummary(section: StoreSection | undefined, extras?: Record<string, unknown> | null): string[] {
  return (section?.fields ?? []).filter((field) => field.card).flatMap((field) => {
    const value = extras?.[field.key];
    if (value === undefined || value === null || value === '' || value === false) return [];
    if (value === true) return [field.label];
    return [`${value}${field.type === 'number' && field.unit ? ` ${field.unit}` : ''}`];
  });
}
