import { useEffect, useState } from 'react';
import { fetchFipeBrands, fetchFipeModels, type FipeBrand } from './fipe';
import { brandsForKind, mergeOptions, modelsForBrand } from './vehicle-options';

type VehicleOptions = {
  brands: string[];
  models: string[];
  brandsLoading: boolean;
  modelsLoading: boolean;
  brandsError: boolean;
  modelsError: boolean;
};

/**
 * Marcas e modelos dependentes: usa a tabela FIPE quando disponível e a lista
 * local como fallback. O modelo só é carregado depois que a marca é escolhida.
 */
export function useVehicleOptions(kind: 'car' | 'moto', brand: string, model: string): VehicleOptions {
  const [fipeBrands, setFipeBrands] = useState<FipeBrand[]>([]);
  const [brandsLoading, setBrandsLoading] = useState(true);
  const [brandsError, setBrandsError] = useState(false);
  const [fipeModels, setFipeModels] = useState<string[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState(false);

  useEffect(() => {
    let alive = true;
    setBrandsLoading(true);
    setBrandsError(false);
    setFipeBrands([]);
    fetchFipeBrands(kind)
      .then((list) => { if (alive) setFipeBrands(list); })
      .catch(() => { if (alive) setBrandsError(true); })
      .finally(() => { if (alive) setBrandsLoading(false); });
    return () => { alive = false; };
  }, [kind]);

  useEffect(() => {
    let alive = true;
    setFipeModels([]);
    setModelsError(false);

    if (!brand) {
      setModelsLoading(false);
      return;
    }

    const match = fipeBrands.find((item) => item.name.toLowerCase() === brand.toLowerCase());
    if (!match) {
      setModelsLoading(false);
      return;
    }

    setModelsLoading(true);
    fetchFipeModels(kind, match.code)
      .then((list) => { if (alive) setFipeModels(list); })
      .catch(() => { if (alive) setModelsError(true); })
      .finally(() => { if (alive) setModelsLoading(false); });
    return () => { alive = false; };
  }, [kind, brand, fipeBrands]);

  return {
    brands: mergeOptions(brandsForKind(kind), fipeBrands.map((item) => item.name), brand ? [brand] : []),
    models: mergeOptions(modelsForBrand(brand, kind), fipeModels, model ? [model] : []),
    brandsLoading,
    modelsLoading,
    brandsError,
    modelsError,
  };
}
