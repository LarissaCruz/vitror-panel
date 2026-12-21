const FIPE_BASE = 'https://parallelum.com.br/fipe/api/v1';

export type FipeBrand = { name: string; code: string };

const brandCache = new Map<string, FipeBrand[]>();
const modelCache = new Map<string, string[]>();

function endpoint(kind: 'car' | 'moto') {
  return kind === 'moto' ? 'motos' : 'carros';
}

export function titleCase(value: string) {
  return String(value || '')
    .toLowerCase()
    .split(/(\s+|\/|-)/)
    .map((part) => (/^[a-zà-ú]/.test(part) ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join('');
}

export async function fetchFipeBrands(kind: 'car' | 'moto'): Promise<FipeBrand[]> {
  const key = endpoint(kind);
  const cached = brandCache.get(key);
  if (cached) return cached;

  const res = await fetch(`${FIPE_BASE}/${key}/marcas`);
  if (!res.ok) throw new Error('Não foi possível carregar as marcas da FIPE.');
  const data = (await res.json()) as Array<{ nome: string; codigo: string | number }>;
  const brands = data.map((item) => ({ name: titleCase(item.nome), code: String(item.codigo) }));
  brandCache.set(key, brands);
  return brands;
}

export async function fetchFipeModels(kind: 'car' | 'moto', brandCode: string): Promise<string[]> {
  const key = `${endpoint(kind)}:${brandCode}`;
  const cached = modelCache.get(key);
  if (cached) return cached;

  const res = await fetch(`${FIPE_BASE}/${endpoint(kind)}/marcas/${brandCode}/modelos`);
  if (!res.ok) throw new Error('Não foi possível carregar os modelos da FIPE.');
  const data = (await res.json()) as { modelos?: Array<{ nome: string }> };
  const models = (data.modelos || []).map((item) => titleCase(item.nome));
  modelCache.set(key, models);
  return models;
}
