import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import PhotoUpload, { type Photo } from '../components/PhotoUpload';
import CityListField from '../components/CityListField';
import { formatCity } from '../lib/locations';
import { api, type UploadedFile } from '../lib/api';
import { listingsApi } from '../lib/services';
import { useCampaignOptions } from '../lib/useCampaignOptions';
import { isLandCategory, useAccess } from '../lib/access';

export default function NewLandPage() {
  const nav = useNavigate();
  const { stores: allStores, sellersOf, loading: accessLoading } = useAccess();
  // O tipo do anúncio segue a categoria da loja: aqui só entram lojas de imóveis.
  const stores = useMemo(() => allStores.filter((store) => isLandCategory(store)), [allStores]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '', price: '', city: 'Eunápolis', uf: 'BA', cities: [] as string[], status: 'published' as 'published'|'paused'|'sold',
    transaction: 'Venda', areaM2: '', frontageM: '', depthM: '', zoning: 'Residencial', topography: 'Plano',
    hasWater: false, hasEnergy: false, hasSewage: false, hasStreetAccess: false,
    description: '', seller: '', campaign: '', store: '',
  });
  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!form.store && stores[0]) setForm(f => ({ ...f, store: String(stores[0].id) }));
  }, [stores]);

  const storeCampaigns = useCampaignOptions({ storeId: form.store, enabled: !!form.store });
  const sellers = sellersOf(form.store);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(null); setLoading(true);
    try {
      let photoIds: number[] = [];
      if (photos.length) {
        const uploaded = await api.upload<UploadedFile[]>(photos.map((p) => p.file));
        photoIds = uploaded.map((u) => u.id);
      }
      await listingsApi.create({
        title: form.title,
        kind: 'land',
        price: Number(form.price || 0),
        city: formatCity(form.city, form.uf),
        cities: [formatCity(form.city, form.uf), ...form.cities],
        status: form.status,
        description: form.description || undefined,
        store: form.store ? Number(form.store) : undefined,
        seller: form.seller ? Number(form.seller) : undefined,
        campaign: form.campaign ? Number(form.campaign) : undefined,
        photos: photoIds,
        land: {
          transaction: form.transaction,
          areaM2: form.areaM2 ? Number(form.areaM2) : undefined,
          frontageM: form.frontageM ? Number(form.frontageM) : undefined,
          depthM: form.depthM ? Number(form.depthM) : undefined,
          zoning: form.zoning || undefined,
          topography: form.topography || undefined,
          hasWater: form.hasWater, hasEnergy: form.hasEnergy, hasSewage: form.hasSewage, hasStreetAccess: form.hasStreetAccess,
        },
      } as any);
      nav('/catalogo');
    } catch (e: any) { setError(e?.message || 'Falha ao cadastrar terreno.'); }
    finally { setLoading(false); }
  }

  if (!accessLoading && allStores.length > 0 && stores.length === 0) return <Navigate to="/anuncios/novo" replace />;

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg sm:gap-gutter-xl items-start">
      <form className="xl:col-span-2 flex flex-col gap-gutter-lg" onSubmit={submit}>
        {error && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error}</div>}
        {!accessLoading && stores.length === 0 && (
          <div className="rounded-lg border border-warning/20 bg-warning-container px-4 py-3 text-on-warning-container font-body text-body-sm flex items-center justify-between gap-gutter-md flex-wrap">
            <span>Você precisa estar vinculado a uma loja para cadastrar terrenos.</span>
            <Link to="/vitrine-equipe" className="font-label text-label-md text-primary hover:underline">Ir para minha loja</Link>
          </div>
        )}

        {stores.length < allStores.length && (
        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">Tipo de anúncio</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <Link to="/anuncios/novo" className="flex items-center gap-gutter-md p-gutter-md rounded-lg bg-background border border-outline-variant text-on-surface text-left hover:bg-surface-variant transition-colors">
              <span className="w-10 h-10 rounded-DEFAULT bg-surface text-secondary flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-title-md" aria-hidden="true">directions_car</span></span>
              <div><p className="font-label text-label-lg">Veículo</p><p className="font-label text-label-sm text-on-surface-variant">Carros, SUVs, motos e utilitários</p></div>
            </Link>
            <div className="flex items-center gap-gutter-md p-gutter-md rounded-lg bg-primary-container border-2 border-primary text-on-primary-container text-left">
              <span className="w-10 h-10 rounded-DEFAULT bg-primary text-on-primary flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-title-md" aria-hidden="true">landscape</span></span>
              <div><p className="font-label text-label-lg">Imóvel ou terreno</p><p className="font-label text-label-sm">Casas, apartamentos, terrenos e pontos comerciais</p></div>
            </div>
          </div>
        </section>
        )}

        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">Informações do terreno</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <Field label="Título do anúncio *"><input required value={form.title} onChange={e=>set('title',e.target.value)} className={inputCls} placeholder="Ex.: Lote Residencial Park Sul - 300 m²" /></Field>
            <Field label="Venda ou aluguel *">
              <select value={form.transaction} onChange={e=>set('transaction',e.target.value)} className={inputCls}><option>Venda</option><option>Aluguel</option></select>
            </Field>
            <Field label="Zoneamento / finalidade">
              <select value={form.zoning} onChange={e=>set('zoning',e.target.value)} className={inputCls}>
                <option>Residencial</option><option>Comercial</option><option>Rural / Chácara</option><option>Industrial</option><option>Misto</option>
              </select>
            </Field>
            <Field label="Preço (R$) *"><input required type="number" min="0" step="0.01" value={form.price} onChange={e=>set('price',e.target.value)} className={inputCls} placeholder="120000" /></Field>
            <Field label="Área total (m²)"><input type="number" min="0" value={form.areaM2} onChange={e=>set('areaM2',e.target.value)} className={inputCls} placeholder="300" /></Field>
            <Field label="Dimensões (Frente × Fundo)"><input type="number" min="0" value={form.frontageM} onChange={e=>set('frontageM',e.target.value)} className={inputCls} placeholder="12 x 25 m" /></Field>
    
            <Field label="Topografia">
              <select value={form.topography} onChange={e=>set('topography',e.target.value)} className={inputCls}>
                <option>Plano</option><option>Aclive</option><option>Declive</option><option>Irregular</option>
              </select>
            </Field>
            <CityListField
              city={form.city}
              uf={form.uf}
              extras={form.cities}
              onChange={({ city, uf }) => setForm((f) => ({ ...f, city, uf }))}
              onExtrasChange={(cities) => setForm((f) => ({ ...f, cities }))}
            />
            <Field label="Loja *">
              <select required value={form.store} onChange={e=>setForm(f=>({ ...f, store: e.target.value, seller: '', campaign: '' }))} className={inputCls}>
                {stores.length === 0 && <option value="">Nenhuma loja vinculada</option>}
                {stores.map(s => <option key={String(s.id)} value={String(s.id)}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Vendedor responsável">
              <select value={form.seller} onChange={e=>set('seller',e.target.value)} className={inputCls}>
                <option value="">Sem vendedor (atendimento geral da loja)</option>
                {sellers.map(s => <option key={String(s.id)} value={String(s.id)}>{sellerLabel(s)}</option>)}
              </select>
            </Field>
            <Field label="Campanha (opcional)">
              <select value={form.campaign} onChange={e=>set('campaign',e.target.value)} className={inputCls}>
                <option value="">Sem campanha vinculada</option>
                {storeCampaigns.map(c => <option key={String(c.id)} value={String(c.id)}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={e=>set('status',e.target.value)} className={inputCls}>
                <option value="published">Publicado</option><option value="paused">Pausado</option><option value="sold">Vendido</option>
              </select>
            </Field>

            <div className="md:col-span-2 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Infraestrutura disponível</span>
              <div className="flex flex-wrap gap-gutter-sm">
                <Check label="Água" checked={form.hasWater} onChange={v=>set('hasWater',v)} />
                <Check label="Energia" checked={form.hasEnergy} onChange={v=>set('hasEnergy',v)} />
                <Check label="Esgoto" checked={form.hasSewage} onChange={v=>set('hasSewage',v)} />
                <Check label="Acesso por rua" checked={form.hasStreetAccess} onChange={v=>set('hasStreetAccess',v)} />
              </div>
            </div>

            <div className="md:col-span-2"><Field label="Descrição"><textarea rows={4} value={form.description} onChange={e=>set('description',e.target.value)} className={inputCls} placeholder="Detalhes do terreno, documentação, entorno..." /></Field></div>
          </div>
        </section>

        <PhotoUpload photos={photos} onChange={setPhotos} />

        <div className="flex items-center gap-gutter-sm justify-end">
          <Link to="/catalogo" className="px-gutter-lg py-gutter-sm rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-variant">Cancelar</Link>
          <button type="submit" disabled={loading || stores.length === 0} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">{loading ? 'Salvando...' : 'Salvar terreno'}</button>
        </div>
      </form>

      <aside className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Prévia</h2>
        <article className="bg-surface rounded-xl overflow-hidden shadow-sm flex flex-col">
          <div className="aspect-[16/10] bg-surface-variant flex items-center justify-center text-on-surface-variant overflow-hidden">
            {photos[0] ? (
              <img src={photos[0].url} alt="Prévia do anúncio" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2"><span className="material-symbols-outlined text-[40px]" aria-hidden="true">landscape</span><span className="font-label text-label-sm">Adicione fotos para visualizar</span></div>
            )}
          </div>
          <div className="p-gutter-lg flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-md text-primary tabular-nums">{form.price ? Number(form.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}) : 'R$ 0'}</p>
            <h3 className="font-title text-title-md text-on-surface">{form.title || 'Título do terreno'}</h3>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {[form.transaction, form.areaM2 ? form.areaM2 + ' m²' : '', form.zoning, formatCity(form.city, form.uf)].filter(Boolean).join(' • ')}
            </p>
          </div>
        </article>
      </aside>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-md text-on-surface">{label}</span>{children}</label>;
}
function sellerLabel(seller: { id: number; name?: string; username?: string; email?: string }) {
  return seller.name || seller.username || seller.email || `Usuário #${seller.id}`;
}
function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md cursor-pointer border ${checked ? 'bg-primary-container text-on-primary-container border-primary/30' : 'bg-background text-on-surface-variant border-outline-variant'}`}>
    <input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)} className="accent-primary" />
    {label}
  </label>;
}
const inputCls = "w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none";
