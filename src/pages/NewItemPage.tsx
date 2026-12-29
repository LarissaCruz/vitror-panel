import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import CityListField from '../components/CityListField';
import ListingTypePicker from '../components/ListingTypePicker';
import PhotoUpload, { type Photo } from '../components/PhotoUpload';
import SectionFields from '../components/SectionFields';
import { useAccess } from '../lib/access';
import { api, type UploadedFile } from '../lib/api';
import { formatCity, parseCity } from '../lib/locations';
import { formatBRL, listingsApi } from '../lib/services';
import { extrasSummary, newListingPath, type ExtraValues } from '../lib/storeSections';
import { useCampaignOptions } from '../lib/useCampaignOptions';

/** Cadastro de anúncio das seções criadas na tela Seções. */
export default function NewItemPage() {
  const { section = '' } = useParams();
  // Trocar de seção recomeça o formulário.
  return <ItemForm key={section} sectionKey={section} />;
}

function ItemForm({ sectionKey }: { sectionKey: string }) {
  const nav = useNavigate();
  const { stores: allStores, sellersOf, sectionByKey, loading: accessLoading } = useAccess();
  const section = sectionByKey(sectionKey);
  const stores = useMemo(() => allStores.filter((store) => store.category === sectionKey), [allStores, sectionKey]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [extras, setExtras] = useState<ExtraValues>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', price: '', city: 'Eunápolis', uf: 'BA', cities: [] as string[], status: 'published', description: '', seller: '', campaign: '', store: '' });
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  useEffect(() => {
    if (form.store || !stores[0]) return;
    set({ store: String(stores[0].id), ...parseCity(stores[0].city) });
  }, [stores, form.store]);

  const campaigns = useCampaignOptions({ storeId: form.store, enabled: !!form.store });
  const sellers = sellersOf(form.store);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null); setSaving(true);
    try {
      const uploaded = photos.length ? await api.upload<UploadedFile[]>(photos.map((photo) => photo.file)) : [];
      const city = formatCity(form.city, form.uf);
      await listingsApi.create({
        title: form.title,
        kind: 'item',
        price: Number(form.price || 0),
        city,
        cities: [city, ...form.cities],
        status: form.status,
        description: form.description || undefined,
        store: Number(form.store),
        seller: form.seller ? Number(form.seller) : undefined,
        campaign: form.campaign ? Number(form.campaign) : undefined,
        photos: uploaded.map((file) => file.id),
        extras,
      } as any);
      nav('/catalogo');
    } catch (e: any) {
      setError(e?.message || 'Falha ao cadastrar anúncio.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setSaving(false); }
  }

  if (accessLoading) return <main className="flex-1 p-4 sm:p-gutter-xl"><p className="font-body text-body-sm text-on-surface-variant">Carregando...</p></main>;
  if (!stores.length) return <Navigate to={allStores[0] ? newListingPath(allStores[0].category || 'vehicles') : '/anuncios/novo'} replace />;

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg sm:gap-gutter-xl items-start">
      <form className="xl:col-span-2 min-w-0 flex flex-col gap-gutter-lg" onSubmit={submit}>
        {error && <div role="alert" className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error}</div>}
        <ListingTypePicker current={sectionKey} />

        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary" aria-hidden="true">{section?.icon || 'category'}</span>
            {section?.name || 'Anúncio'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <Field label="Título do anúncio *"><input required maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} /></Field>
            <Field label="Preço (R$) *"><input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => set({ price: e.target.value })} className={inputCls} /></Field>
            <SectionFields section={section} values={extras} onChange={setExtras} />
            <CityListField
              city={form.city}
              uf={form.uf}
              extras={form.cities}
              onChange={({ city, uf }) => set({ city, uf })}
              onExtrasChange={(cities) => set({ cities })}
            />
            <Field label="Loja *">
              <select required value={form.store} onChange={(e) => set({ store: e.target.value, seller: '', campaign: '' })} className={inputCls}>
                {stores.map((store) => <option key={String(store.id)} value={String(store.id)}>{store.name}</option>)}
              </select>
            </Field>
            <Field label="Vendedor responsável">
              <select value={form.seller} onChange={(e) => set({ seller: e.target.value })} className={inputCls}>
                <option value="">Sem vendedor (atendimento geral da loja)</option>
                {sellers.map((seller) => <option key={seller.id} value={String(seller.id)}>{seller.name || seller.username || seller.email || `Usuário #${seller.id}`}</option>)}
              </select>
            </Field>
            <Field label="Campanha (opcional)">
              <select value={form.campaign} onChange={(e) => set({ campaign: e.target.value })} className={inputCls}>
                <option value="">Sem campanha vinculada</option>
                {campaigns.map((campaign) => <option key={String(campaign.id)} value={String(campaign.id)}>{campaign.name}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => set({ status: e.target.value })} className={inputCls}>
                <option value="published">Publicado</option><option value="paused">Pausado</option><option value="sold">Vendido</option>
              </select>
            </Field>
            <div className="md:col-span-2"><Field label="Descrição"><textarea rows={4} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputCls} /></Field></div>
          </div>
        </section>

        <PhotoUpload photos={photos} onChange={setPhotos} />

        <div className="flex items-center gap-gutter-sm justify-end">
          <Link to="/catalogo" className="px-gutter-lg py-gutter-sm rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-variant">Cancelar</Link>
          <button type="submit" disabled={saving} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">{saving ? 'Salvando...' : 'Salvar anúncio'}</button>
        </div>
      </form>

      <aside className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Prévia</h2>
        <article className="bg-surface rounded-xl overflow-hidden shadow-sm flex flex-col">
          <div className="aspect-[16/10] bg-surface-variant flex items-center justify-center text-on-surface-variant overflow-hidden">
            {photos[0]
              ? <img src={photos[0].url} alt="Prévia do anúncio" className="w-full h-full object-cover" />
              : <div className="flex flex-col items-center gap-2"><span className="material-symbols-outlined text-[40px]" aria-hidden="true">{section?.icon || 'category'}</span><span className="font-label text-label-sm">Adicione fotos para visualizar</span></div>}
          </div>
          <div className="p-gutter-lg flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-md text-primary tabular-nums">{formatBRL(form.price)}</p>
            <h3 className="font-title text-title-md text-on-surface break-words">{form.title || 'Título do anúncio'}</h3>
            <p className="font-body text-body-sm text-on-surface-variant break-words">{[...extrasSummary(section, extras), formatCity(form.city, form.uf)].filter(Boolean).join(' • ')}</p>
          </div>
        </article>
        <p className="rounded-lg bg-surface-variant px-4 py-3 font-body text-label-sm text-on-surface-variant">Os clientes verão esta categoria a partir da próxima versão do app.</p>
      </aside>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-md text-on-surface">{label}</span>{children}</label>;
}
const inputCls = 'w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none';
