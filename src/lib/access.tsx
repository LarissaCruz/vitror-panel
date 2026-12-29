import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getUser } from './auth';
import { accessApi, storesApi } from './services';
import { PANEL_PERMISSIONS, type PanelPermission } from './permissions';
import { DEFAULT_SECTIONS, fetchStoreSections, type StoreSection } from './storeSections';
import type { Store } from './types';

export type StoreMember = { id: number; name?: string; username?: string; email?: string };

/** Categoria "Imóveis / Terrenos": a loja só tem imóveis; as demais, só carros e motos. */
export function isLandCategory(store: Pick<Store, 'category'> | null | undefined): boolean {
  return store?.category === 'land';
}

export function storeSellerEntries(store: Store): StoreMember[] {
  const raw: any = store.sellers;
  const list: any[] = Array.isArray(raw) ? raw : raw?.data ?? [];
  return list
    .map((item) => ({
      id: Number(item?.id),
      name: item?.name,
      username: item?.username,
      email: item?.email,
    }))
    .filter((member) => Number.isFinite(member.id));
}

export function storeSellerIds(store: Store): number[] {
  return storeSellerEntries(store).map((member) => member.id);
}

/** Extrai o id de uma relação Strapi (objeto populado, id solto ou documentId). */
export function relationId(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' || typeof value === 'string') return String(value);
  if (typeof value === 'object') {
    const record = value as { id?: unknown; documentId?: unknown };
    if (record.id !== undefined && record.id !== null) return String(record.id);
    if (record.documentId !== undefined && record.documentId !== null) return String(record.documentId);
  }
  return null;
}

type AccessContextValue = {
  /** Categorias de loja: as ativas e as desativadas que ainda têm loja. */
  sections: StoreSection[];
  sectionByKey: (key: string | null | undefined) => StoreSection | undefined;
  stores: Store[];
  storeIds: string[];
  sellers: StoreMember[];
  /** Dono e vendedores de uma loja: quem pode ser responsável pelos anúncios dela. */
  sellersOf: (storeId: string | null | undefined) => StoreMember[];
  memberIds: number[];
  primaryStore: Store | null;
  permissions: PanelPermission[];
  ownedStoreIds: string[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  isMine: (storeId: string | null | undefined) => boolean;
  isStoreOwner: (storeId: string | number | null | undefined) => boolean;
  can: (permission: PanelPermission) => boolean;
};

const AccessContext = createContext<AccessContextValue | null>(null);

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const user = getUser();
  const [stores, setStores] = useState<Store[]>([]);
  const [permissions, setPermissions] = useState<PanelPermission[]>([]);
  const [ownedStoreIds, setOwnedStoreIds] = useState<string[]>([]);
  const [sections, setSections] = useState<StoreSection[]>(DEFAULT_SECTIONS);
  const [loading, setLoading] = useState(true);
  const loadedUser = useRef<number | string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user?.id) {
      loadedUser.current = null;
      setStores([]);
      setPermissions([]);
      setOwnedStoreIds([]);
      setLoading(false);
      return;
    }
    // Só na primeira carga: depois de salvar, atualiza sem desmontar a tela aberta.
    if (loadedUser.current !== user.id) setLoading(true);
    // Se falhar, Veículos e Imóveis continuam disponíveis.
    const sectionsReady = fetchStoreSections().then(setSections).catch(() => undefined);
    let loadedStores: Store[] = [];
    try {
      // O backend já limita as lojas ao dono ou aos funcionários vinculados.
      const res = await storesApi.list();
      loadedStores = res.data || [];
      setStores(loadedStores);
      setError(null);
    } catch (e: any) {
      setStores([]);
      setError(e?.message || 'Falha ao carregar as lojas vinculadas ao seu usuário.');
    }

    try {
      const me = await accessApi.me();
      const owned = (me.data.ownedStoreIds || []).map(String);
      setOwnedStoreIds(owned);
      // Dono da loja tem acesso a todas as telas do painel. As permissões
      // detalhadas continuam valendo para funcionários vinculados à loja.
      setPermissions(owned.length ? [...PANEL_PERMISSIONS] : (me.data.permissions || []));
    } catch {
      // Compatibilidade com backend antigo: dono mantém o acesso, funcionário não.
      const owned = loadedStores.filter((store) => Number(store.owner?.id) === Number(user.id)).map((store) => String(store.id));
      setOwnedStoreIds(owned);
      setPermissions(owned.length ? [...PANEL_PERMISSIONS] : []);
    } finally {
      await sectionsReady;
      loadedUser.current = user.id;
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { reload(); }, [reload]);

  const sectionByKey = useCallback((key: string | null | undefined) => sections.find((section) => section.key === (key || 'vehicles')), [sections]);

  const storeIds = useMemo(() => stores.map((store) => String(store.id)), [stores]);

  const sellers = useMemo(() => {
    const map = new Map<number, StoreMember>();
    for (const store of stores) {
      for (const member of storeSellerEntries(store)) map.set(member.id, member);
    }
    return [...map.values()].sort((a, b) => (a.name || a.username || '').localeCompare(b.name || b.username || ''));
  }, [stores]);

  const sellersOf = useCallback((storeId: string | null | undefined) => {
    const store = stores.find((item) => String(item.id) === storeId);
    if (!store) return [];
    const team = new Map(storeSellerEntries(store).map((member) => [member.id, member]));
    if (store.owner) team.set(Number(store.owner.id), { ...store.owner, id: Number(store.owner.id) });
    return [...team.values()].sort((a, b) => (a.name || a.username || '').localeCompare(b.name || b.username || ''));
  }, [stores]);

  const memberIds = useMemo(() => sellers.map((seller) => seller.id), [sellers]);

  const isMine = useCallback((storeId: string | null | undefined) => !!storeId && storeIds.includes(storeId), [storeIds]);

  const isStoreOwner = useCallback(
    (storeId: string | number | null | undefined) => storeId !== null && storeId !== undefined && ownedStoreIds.includes(String(storeId)),
    [ownedStoreIds],
  );

  const can = useCallback((permission: PanelPermission) => permissions.includes(permission), [permissions]);

  const value: AccessContextValue = {
    sections,
    sectionByKey,
    stores,
    storeIds,
    sellers,
    sellersOf,
    memberIds,
    primaryStore: stores[0] || null,
    permissions,
    ownedStoreIds,
    loading,
    error,
    reload,
    isMine,
    isStoreOwner,
    can,
  };

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess() {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error('useAccess precisa estar dentro de <AccessProvider>.');
  return ctx;
}
