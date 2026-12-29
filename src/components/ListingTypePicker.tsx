import { Link } from 'react-router-dom';
import { useAccess } from '../lib/access';
import { newListingPath } from '../lib/storeSections';

/** Quem tem lojas de categorias diferentes escolhe aqui em qual delas vai anunciar. */
export default function ListingTypePicker({ current }: { current: string }) {
  const { stores, sectionByKey } = useAccess();
  const keys = [...new Set(stores.map((store) => store.category || 'vehicles'))];
  if (keys.length < 2) return null;
  return (
    <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-md text-on-surface">Tipo de anúncio</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        {keys.map((key) => {
          const section = sectionByKey(key);
          const active = key === current;
          return (
            <Link key={key} to={newListingPath(key)} aria-current={active ? 'page' : undefined} className={`flex items-center gap-gutter-md p-gutter-md rounded-lg border transition-colors ${active ? 'bg-primary-container border-primary text-on-primary-container' : 'bg-background border-outline-variant text-on-surface hover:bg-surface-variant'}`}>
              <span className={`w-10 h-10 rounded-DEFAULT flex items-center justify-center shrink-0 ${active ? 'bg-primary text-on-primary' : 'bg-surface text-secondary'}`}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">{section?.icon || 'category'}</span>
              </span>
              <span className="font-label text-label-lg">{section?.name || key}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
