import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StrapiList } from './api';

export type PaginatedQuery<T> = {
  items: T[];
  total: number;
  /** Última página carregada (muda a cada avanço da rolagem). */
  page: number;
  /** Primeira carga ou troca de filtros/ordenação. */
  loading: boolean;
  /** Busca automática da próxima página. */
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => void;
  /** Recarrega a partir da primeira página, mantendo a lista atual na tela até a resposta. */
  refresh: () => Promise<void>;
  /** Atualiza um registro já carregado, sem nova consulta e sem perder a posição da rolagem. */
  updateItem: (key: string, patch: Partial<T>) => void;
  /** Remove um registro já carregado (excluído ou que deixou de atender ao filtro). */
  removeItem: (key: string) => void;
};

/**
 * Carregamento incremental (mesmo contrato do hook do app mobile):
 * - inicia na página 1 e só busca a próxima quando `loadMore` é chamado;
 * - ignora respostas antigas quando os filtros mudam no meio da requisição;
 * - não dispara outra requisição enquanto uma página está em andamento;
 * - encerra quando a página atual alcança `meta.pagination.pageCount`.
 */
export function usePaginatedQuery<T>(
  queryKey: string,
  fetchPage: (page: number) => Promise<StrapiList<T>>,
  getKey: (item: T) => string,
): PaginatedQuery<T> {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPageRef = useRef(fetchPage);
  const getKeyRef = useRef(getKey);
  useEffect(() => {
    fetchPageRef.current = fetchPage;
    getKeyRef.current = getKey;
  });

  const seqRef = useRef(0);
  const busyRef = useRef(false);
  const itemsRef = useRef<T[]>([]);
  const pageRef = useRef(0);
  const pageCountRef = useRef(0);
  const pageSizeRef = useRef(0);
  const removedRef = useRef(false);

  const commitItems = useCallback((next: T[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const commitPage = useCallback((nextPage: number, nextPageCount: number) => {
    pageRef.current = nextPage;
    pageCountRef.current = nextPageCount;
    setPage(nextPage);
    setPageCount(nextPageCount);
  }, []);

  /**
   * Remover registros desloca os seguintes para a página anterior. Voltar o cursor para a
   * última página ainda completa faz a próxima busca incluir os registros deslocados.
   */
  const rewindPage = useCallback(() => {
    if (!pageSizeRef.current || pageRef.current >= pageCountRef.current) return;
    const completePages = Math.floor(itemsRef.current.length / pageSizeRef.current);
    if (completePages < pageRef.current) commitPage(completePages, pageCountRef.current);
  }, [commitPage]);

  const loadFirst = useCallback(async (keepItems: boolean) => {
    const seq = ++seqRef.current;
    busyRef.current = true;
    setLoadingMore(false);
    setError(null);
    if (!keepItems) {
      setLoading(true);
      commitItems([]);
      setTotal(0);
      commitPage(0, 0);
    }
    try {
      const res = await fetchPageRef.current(1);
      if (seq !== seqRef.current) return;
      const data = res.data || [];
      const meta = res.meta?.pagination;
      removedRef.current = false;
      pageSizeRef.current = meta?.pageSize ?? 0;
      commitItems(data);
      setTotal(meta?.total ?? data.length);
      // Backend sem meta.pagination: considera uma única página para não repetir requisições.
      commitPage(1, meta?.pageCount ?? 1);
    } catch (e: any) {
      if (seq === seqRef.current) setError(e?.message || 'Falha ao carregar os registros.');
    } finally {
      if (seq === seqRef.current) {
        busyRef.current = false;
        setLoading(false);
      }
    }
  }, [commitItems, commitPage]);

  // Reinicia a paginação sempre que filtros, busca ou ordenação mudam.
  useEffect(() => {
    void loadFirst(false);
    return () => { seqRef.current += 1; };
  }, [queryKey, loadFirst]);

  const loadMore = useCallback(() => {
    if (busyRef.current || pageRef.current >= pageCountRef.current) return;
    const seq = seqRef.current;
    const nextPage = pageRef.current + 1;
    busyRef.current = true;
    removedRef.current = false;
    setLoadingMore(true);

    void (async () => {
      try {
        const res = await fetchPageRef.current(nextPage);
        if (seq !== seqRef.current) return;
        const keyOf = getKeyRef.current;
        const seen = new Set(itemsRef.current.map(keyOf));
        commitItems([...itemsRef.current, ...(res.data || []).filter((item) => !seen.has(keyOf(item)))]);
        const meta = res.meta?.pagination;
        if (meta) setTotal(meta.total);
        commitPage(nextPage, meta?.pageCount ?? nextPage);
        if (removedRef.current) rewindPage();
        setError(null);
      } catch (e: any) {
        // Mantém os itens atuais; a próxima rolagem tenta a mesma página de novo.
        if (seq === seqRef.current) setError(e?.message || 'Falha ao carregar mais registros.');
      } finally {
        if (seq === seqRef.current) {
          busyRef.current = false;
          setLoadingMore(false);
        }
      }
    })();
  }, [commitItems, commitPage, rewindPage]);

  const refresh = useCallback(() => loadFirst(true), [loadFirst]);

  const updateItem = useCallback((key: string, patch: Partial<T>) => {
    const keyOf = getKeyRef.current;
    commitItems(itemsRef.current.map((item) => (keyOf(item) === key ? { ...item, ...patch } : item)));
  }, [commitItems]);

  const removeItem = useCallback((key: string) => {
    const keyOf = getKeyRef.current;
    const next = itemsRef.current.filter((item) => keyOf(item) !== key);
    if (next.length === itemsRef.current.length) return;
    commitItems(next);
    setTotal((current) => Math.max(0, current - 1));
    removedRef.current = true;
    rewindPage();
  }, [commitItems, rewindPage]);

  const hasMore = page < pageCount;

  return useMemo(
    () => ({ items, total, page, loading, loadingMore, error, hasMore, loadMore, refresh, updateItem, removeItem }),
    [items, total, page, loading, loadingMore, error, hasMore, loadMore, refresh, updateItem, removeItem],
  );
}
