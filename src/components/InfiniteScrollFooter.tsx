import { useEffect, useRef } from 'react';
import type { PaginatedQuery } from '../lib/usePaginatedQuery';

type Props = { list: Pick<PaginatedQuery<unknown>, 'page' | 'hasMore' | 'loadingMore' | 'loadMore'> };

/**
 * Rodapé das listas (equivalente ao ListFooterComponent do app): busca a próxima página
 * quando o fim da lista se aproxima da tela e mostra um indicador discreto enquanto carrega.
 */
export default function InfiniteScrollFooter({ list }: Props) {
  const { page, hasMore, loadingMore, loadMore } = list;
  const sentinel = useRef<HTMLDivElement>(null);

  // Observa de novo a cada página: se a lista ainda não preencheu a tela, continua carregando.
  useEffect(() => {
    if (!hasMore || !sentinel.current) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries.some((entry) => entry.isIntersecting)) loadMore(); },
      { rootMargin: '400px 0px' },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [page, hasMore, loadMore]);

  if (!hasMore) return null;
  return (
    <div>
      <div ref={sentinel} aria-hidden="true" />
      {loadingMore && (
        <div role="status" aria-label="Carregando mais itens" className="flex justify-center py-gutter-md">
          <span className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      )}
    </div>
  );
}
