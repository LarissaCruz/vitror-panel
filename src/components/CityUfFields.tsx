import { useEffect, useState } from 'react';
import { UFS } from '../lib/locations';

const FALLBACK_CITIES: Record<string, string[]> = {
  BA: ['Eunápolis', 'Porto Seguro', 'Itabuna', 'Teixeira de Freitas', 'Ilhéus', 'Salvador', 'Vitória da Conquista', 'Feira de Santana', 'Jequié', 'Camacan', 'Belmonte', 'Canavieiras', 'Itapebi', 'Mascote', 'Pau Brasil', 'Santa Cruz Cabrália'],
  MG: ['Belo Horizonte', 'Montes Claros', 'Governador Valadares', 'Teófilo Otoni'],
  ES: ['Vitória', 'Linhares', 'São Mateus'],
  SE: ['Aracaju', 'Lagarto'],
};

interface Props {
  city: string;
  uf: string;
  onChange: (next: { city: string; uf: string }) => void;
  required?: boolean;
}

export default function CityUfFields({ city, uf, onChange, required = true }: Props) {
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!uf) { setCities([]); return; }
    let alive = true;
    setLoading(true);
    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`)
      .then((res) => res.json())
      .then((data: Array<{ nome: string }>) => {
        if (!alive) return;
        const names = Array.isArray(data) ? data.map((item) => item.nome) : [];
        setCities(names.length ? names : FALLBACK_CITIES[uf] || []);
      })
      .catch(() => { if (alive) setCities(FALLBACK_CITIES[uf] || []); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [uf]);

  const cityOptions = city && !cities.includes(city) ? [city, ...cities] : cities;

  return (
    <>
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">UF {required ? '*' : ''}</span>
        <select
          required={required}
          value={uf}
          onChange={(e) => onChange({ city: '', uf: e.target.value })}
          className={inputCls}
        >
          <option value="">Selecione...</option>
          {UFS.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>

      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">Cidade {required ? '*' : ''}</span>
        <select
          required={required}
          value={city}
          disabled={!uf || loading}
          onChange={(e) => onChange({ city: e.target.value, uf })}
          className={`${inputCls} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <option value="">{!uf ? 'Selecione a UF primeiro' : loading ? 'Carregando cidades...' : 'Selecione...'}</option>
          {cityOptions.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
    </>
  );
}

const inputCls = "w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none";
