import { useEffect, useState } from 'react';
import { campaignsApi } from './services';
import type { Campaign } from './types';

/** Campanhas para os campos de seleção dos formulários (consulta leve, filtrada no Strapi). */
export function useCampaignOptions({ storeId, enabled = true }: { storeId?: string; enabled?: boolean } = {}) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    campaignsApi.options(storeId)
      .then((res) => { if (alive) setCampaigns(res.data || []); })
      .catch(() => { if (alive) setCampaigns([]); });
    return () => { alive = false; };
  }, [storeId, enabled]);

  return campaigns;
}
