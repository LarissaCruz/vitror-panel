export const VEHICLE_BRANDS = [
  'Toyota',
  'Jeep',
  'Honda',
  'Volkswagen',
  'Fiat',
  'Chevrolet',
  'Ford',
  'Hyundai',
  'Renault',
  'Nissan',
];

export const VEHICLE_MODELS: Record<string, string[]> = {
  Toyota: ['Corolla Cross', 'Corolla', 'Hilux', 'Yaris'],
  Jeep: ['Compass', 'Renegade'],
  Honda: ['Civic', 'HR-V', 'City'],
  Volkswagen: ['Nivus', 'T-Cross', 'Polo', 'Amarok'],
  Fiat: ['Toro', 'Pulse', 'Strada'],
  Chevrolet: ['Tracker', 'Onix', 'S10'],
  Ford: ['Ranger', 'Bronco', 'Territory'],
  Hyundai: ['Creta', 'HB20', 'Tucson'],
  Renault: ['Duster', 'Kwid', 'Oroch'],
  Nissan: ['Kicks', 'Frontier', 'Versa'],
};

export const MOTORCYCLE_BRANDS = [
  'Honda',
  'Yamaha',
  'Suzuki',
  'Kawasaki',
  'BMW',
  'Harley-Davidson',
  'Royal Enfield',
  'Dafra',
  'Haojue',
  'Shineray',
];

export const MOTORCYCLE_MODELS: Record<string, string[]> = {
  Honda: ['CG 160', 'Biz 125', 'Pop 110i', 'XRE 300', 'CB 500X', 'PCX'],
  Yamaha: ['Factor 150', 'Fazer 250', 'MT-03', 'MT-07', 'Crosser 150', 'NMAX 160'],
  Suzuki: ['Yes 125', 'Intruder 125', 'V-Strom 250', 'GSX-S 750'],
  Kawasaki: ['Ninja 300', 'Ninja 400', 'Z 400', 'Versys 650'],
  BMW: ['G 310 R', 'G 310 GS', 'F 850 GS'],
  'Harley-Davidson': ['Iron 883', 'Forty-Eight', 'Street 750'],
  'Royal Enfield': ['Hunter 350', 'Classic 350', 'Himalayan 411'],
  Dafra: ['Citycom 300', 'Next 250', 'NH 190'],
  Haojue: ['Lindau 150', 'Chopper 150', 'Master 150'],
  Shineray: ['Jet 125', 'XY 50', 'Rio 150'],
};

export function modelsForBrand(brand?: string, kind: 'car' | 'moto' = 'car'): string[] {
  if (!brand) return [];
  const source = kind === 'moto' ? MOTORCYCLE_MODELS : VEHICLE_MODELS;
  return source[brand] || [];
}

export function brandsForKind(kind: 'car' | 'moto'): string[] {
  return kind === 'moto' ? MOTORCYCLE_BRANDS : VEHICLE_BRANDS;
}

/** Junta listas removendo duplicados (ignora maiúsculas/minúsculas) e ordena. */
export function mergeOptions(...groups: string[][]): string[] {
  const map = new Map<string, string>();
  for (const group of groups) {
    for (const raw of group) {
      const value = String(raw || '').trim();
      if (!value) continue;
      const key = value.toLowerCase();
      if (!map.has(key)) map.set(key, value);
    }
  }
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
