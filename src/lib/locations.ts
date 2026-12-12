export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

/** Accepts "Eunápolis, BA" or just "Eunápolis". */
export function parseCity(value?: string | null): { city: string; uf: string } {
  const raw = (value || '').trim();
  if (!raw) return { city: '', uf: '' };
  const index = raw.lastIndexOf(',');
  if (index > 0) {
    const city = raw.slice(0, index).trim();
    const uf = raw.slice(index + 1).trim().toUpperCase();
    if (uf.length === 2) return { city, uf };
  }
  return { city: raw, uf: '' };
}

export function formatCity(city: string, uf: string) {
  if (!city) return '';
  return uf ? `${city}, ${uf}` : city;
}
