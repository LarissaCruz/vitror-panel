import { useCallback, useEffect, useState } from 'react';
import { listSellers, type Seller } from './api';
import { getUser } from './auth';

export function useSellers() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sellerHint, setSellerHint] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    listSellers()
      .then((list) => { if (alive) { setSellers(list); setSellerHint(null); } })
      .catch(() => {
        if (!alive) return;
        const me = getUser();
        if (me) setSellers([{ id: me.id, username: me.username, email: me.email, name: me.name }]);
        setSellerHint('Não foi possível carregar os vendedores (permissão find em /api/users). Exibindo apenas seu usuário.');
      });
    return () => { alive = false; };
  }, [version]);

  return { sellers, sellerHint, reload };
}

export function sellerName(seller: Seller) {
  return seller.name || seller.username || seller.email;
}
