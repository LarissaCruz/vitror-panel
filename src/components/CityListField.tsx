import { useState } from 'react';
import CityUfFields from './CityUfFields';
import { formatCity } from '../lib/locations';

type Props = {
  city: string;
  uf: string;
  extras: string[];
  onChange: (next: { city: string; uf: string }) => void;
  onExtrasChange: (next: string[]) => void;
};

/**
 * Cidade principal do anúncio + cidades adicionais.
 * Uma loja pode anunciar em mais de uma cidade (ex.: Eunápolis e Porto Seguro).
 */
export default function CityListField({ city, uf, extras, onChange, onExtrasChange }: Props) {
  const [draftCity, setDraftCity] = useState('');
  const [draftUf, setDraftUf] = useState(uf || 'BA');

  const primary = formatCity(city, uf);
  const normalizedExtras = extras
    .map((item) => item.trim())
    .filter((item) => item && item.toLowerCase() !== primary.toLowerCase());

  function addCity() {
    if (!draftCity) return;
    const value = formatCity(draftCity, draftUf);
    if (value.toLowerCase() === primary.toLowerCase()) return;
    if (normalizedExtras.some((item) => item.toLowerCase() === value.toLowerCase())) return;
    onExtrasChange([...normalizedExtras, value]);
    setDraftCity('');
  }

  return (
    <div className="flex flex-col gap-gutter-sm md:col-span-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        <CityUfFields city={city} uf={uf} onChange={onChange} />
      </div>

      <div className="rounded-lg border border-outline-variant bg-background p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
          <span className="font-label text-label-md text-on-surface">Outras cidades do anúncio (opcional)</span>
          <span className="font-label text-label-sm text-on-surface-variant">{normalizedExtras.length} adicionada(s)</span>
        </div>

        {normalizedExtras.length > 0 && (
          <div className="flex flex-wrap gap-gutter-xs">
            {normalizedExtras.map((item) => (
              <span key={item} className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                {item}
                <button
                  type="button"
                  aria-label={`Remover ${item}`}
                  onClick={() => onExtrasChange(normalizedExtras.filter((cityName) => cityName !== item))}
                  className="text-primary hover:text-error"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">close</span>
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-gutter-sm items-end">
          <CityUfFields
            city={draftCity}
            uf={draftUf}
            required={false}
            onChange={({ city: nextCity, uf: nextUf }) => { setDraftCity(nextCity); setDraftUf(nextUf); }}
          />
          <button
            type="button"
            onClick={addCity}
            disabled={!draftCity}
            className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-primary-container text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-50"
          >
            Adicionar cidade
          </button>
        </div>
        <p className="font-label text-label-sm text-on-surface-variant">
          A cidade principal continua sendo {primary || 'a primeira selecionada'}.
        </p>
      </div>
    </div>
  );
}
