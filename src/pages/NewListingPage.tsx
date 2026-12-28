import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import PhotoUpload, { type Photo } from '../components/PhotoUpload';
import CityListField from '../components/CityListField';
import { formatCity } from '../lib/locations';
import { api, type UploadedFile } from '../lib/api';
import { listingsApi } from '../lib/services';
import { useCampaignOptions } from '../lib/useCampaignOptions';
import { isLandCategory, useAccess } from '../lib/access';
import { useVehicleOptions } from '../lib/useVehicleOptions';
import { fileToCompressedDataUrl } from '../lib/image';
import type { AiVehicleSuggestion } from '../lib/types';

export default function NewListingPage() {
  const nav = useNavigate();
  const { stores: allStores, sellersOf, loading: accessLoading } = useAccess();
  // O tipo do anúncio segue a categoria da loja: aqui só entram lojas de veículos.
  const stores = useMemo(() => allStores.filter((store) => !isLandCategory(store)), [allStores]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '', kind: 'car' as 'car' | 'moto', price: '', city: 'Eunápolis', uf: 'BA', cities: [] as string[], status: 'published' as 'published'|'paused'|'sold',
    brand: '', model: '', year: '', mileageKm: '', fuel: 'Flex', transmission: 'Automático', bodyType: 'SUV',
    condition: 'Seminovo / Usado', description: '', seller: '', campaign: '', store: '',
  });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));
  const { brands, models, brandsLoading, modelsLoading, brandsError, modelsError } = useVehicleOptions(form.kind, form.brand, form.model);
  const aiCameraInput = useRef<HTMLInputElement>(null);
  const aiGalleryInput = useRef<HTMLInputElement>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<AiVehicleSuggestion | null>(null);

  async function analyzePhoto(file: File | null) {
    if (!file) return;
    setAiBusy(true);
    setAiError(null);
    setAiSuggestion(null);
    try {
      const image = await fileToCompressedDataUrl(file);
      const res = await listingsApi.analyzePhoto(image);
      setAiSuggestion(res.data);
    } catch (e: any) {
      setAiError(e?.message || 'Não foi possível analisar a foto.');
    } finally {
      setAiBusy(false);
    }
  }

  function applyAiSuggestion() {
    const suggestion = aiSuggestion;
    if (!suggestion) return;
    setForm((f) => {
      let { bodyType, kind } = f;
      if (suggestion.bodyType === 'Moto') {
        kind = 'moto';
        bodyType = 'Moto';
      } else if (['Hatch', 'Sedan', 'SUV', 'Picape', 'Van'].includes(suggestion.bodyType)) {
        kind = 'car';
        bodyType = suggestion.bodyType;
      }
      return {
        ...f,
        kind,
        brand: suggestion.brand || f.brand,
        model: suggestion.model || f.model,
        title: suggestion.title || f.title,
        bodyType,
      };
    });
    setAiSuggestion(null);
  }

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
        kind: form.kind,
        price: Number(form.price || 0),
        city: formatCity(form.city, form.uf),
        cities: [formatCity(form.city, form.uf), ...form.cities],
        status: form.status,
        description: form.description || undefined,
        store: form.store ? Number(form.store) : undefined,
        seller: form.seller ? Number(form.seller) : undefined,
        campaign: form.campaign ? Number(form.campaign) : undefined,
        photos: photoIds,
        vehicle: {
          brand: form.brand || undefined,
          model: form.model || undefined,
          year: form.year ? Number(form.year) : undefined,
          mileageKm: form.mileageKm ? Number(form.mileageKm) : undefined,
          fuel: form.fuel || undefined,
          transmission: form.transmission || undefined,
          bodyType: form.bodyType || undefined,
          condition: form.condition || undefined,
        },
      } as any);
      nav('/catalogo');
    } catch (e: any) { setError(e?.message || 'Falha ao cadastrar anúncio.'); }
    finally { setLoading(false); }
  }

  if (!accessLoading && allStores.length > 0 && stores.length === 0) return <Navigate to="/anuncios/novo-terreno" replace />;

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg sm:gap-gutter-xl items-start">
      <form className="xl:col-span-2 flex flex-col gap-gutter-lg" onSubmit={submit}>
        {error && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error}</div>}
        {!accessLoading && stores.length === 0 && (
          <div className="rounded-lg border border-warning/20 bg-warning-container px-4 py-3 text-on-warning-container font-body text-body-sm flex items-center justify-between gap-gutter-md flex-wrap">
            <span>Você precisa estar vinculado a uma loja para cadastrar anúncios.</span>
            <Link to="/vitrine-equipe" className="font-label text-label-md text-primary hover:underline">Ir para minha loja</Link>
          </div>
        )}

        {stores.length < allStores.length && (
        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">Tipo de anúncio</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <TypeBtn active={true} icon="directions_car" title="Veículo" desc="Carros, SUVs, motos e utilitários" onClick={() => set('kind', 'car')} />
            <Link to="/anuncios/novo-terreno" className="flex items-center gap-gutter-md p-gutter-md rounded-lg bg-background border border-outline-variant text-on-surface text-left hover:bg-surface-variant transition-colors">
              <span className="w-10 h-10 rounded-DEFAULT bg-surface text-secondary flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-title-md" aria-hidden="true">landscape</span></span>
              <div><p className="font-label text-label-lg">Imóvel ou terreno</p><p className="font-label text-label-sm text-on-surface-variant">Casas, apartamentos, terrenos e pontos comerciais</p></div>
            </Link>
          </div>
        </section>
        )}

        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md flex-wrap">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md text-on-surface flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-primary" aria-hidden="true">auto_awesome</span>
                Preencher com foto (opcional)
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">Tire ou envie uma foto do veículo. A IA sugere marca, modelo e título, e você confirma antes de aplicar.</p>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">IA · opcional</span>
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap">
            <button type="button" onClick={() => aiCameraInput.current?.click()} disabled={aiBusy} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-primary-container text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-60">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">photo_camera</span>
              {aiBusy ? 'Analisando foto...' : 'Tirar foto'}
            </button>
            <button type="button" onClick={() => aiGalleryInput.current?.click()} disabled={aiBusy} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full border border-outline-variant text-on-surface font-label text-label-md hover:bg-surface-variant transition-colors disabled:opacity-60">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">photo_library</span>
              Escolher da galeria
            </button>
            <span className="font-label text-label-sm text-on-surface-variant">JPG, PNG ou WEBP · a foto é usada só na análise e não é salva no anúncio.</span>
          </div>
          <input ref={aiCameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void analyzePhoto(e.target.files?.[0] || null); e.target.value = ''; }} />
          <input ref={aiGalleryInput} type="file" accept="image/*" className="hidden" onChange={(e) => { void analyzePhoto(e.target.files?.[0] || null); e.target.value = ''; }} />

          {aiError && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{aiError}</div>}

          {aiSuggestion && (
            <div className="rounded-lg border border-primary/20 bg-primary-container/30 p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <span className="font-label text-label-lg text-on-surface">Sugestão da IA</span>
                <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${aiSuggestion.confidence === 'alta' ? 'bg-success-container text-on-success-container' : aiSuggestion.confidence === 'media' ? 'bg-warning-container text-on-warning-container' : 'bg-surface-variant text-on-surface-variant'}`}>
                  Confiança {aiSuggestion.confidence || 'baixa'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
                <Suggestion label="Marca" value={aiSuggestion.brand} />
                <Suggestion label="Modelo" value={aiSuggestion.model} />
                <Suggestion label="Título" value={aiSuggestion.title} />
                <Suggestion label="Carroceria" value={aiSuggestion.bodyType} />
              </div>
              <div className="flex items-center gap-gutter-sm justify-end flex-wrap">
                <button type="button" onClick={() => setAiSuggestion(null)} className="px-gutter-md py-gutter-xs rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-variant">Descartar</button>
                <button type="button" onClick={applyAiSuggestion} className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95">Aplicar sugestão</button>
              </div>
            </div>
          )}
        </section>

        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">Informações do veículo</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <Field label="Título do anúncio *"><input required value={form.title} onChange={e=>set('title',e.target.value)} className={inputCls} placeholder="Ex.: Toyota Corolla Cross XRE 2.0" /></Field>
            <Field label="Tipo *">
              <select value={form.kind} onChange={e=>{ const kind = e.target.value as 'car'|'moto'; setForm(f => ({ ...f, kind, bodyType: kind === 'moto' ? 'Moto' : 'Hatch', brand: '', model: '' })); }} className={inputCls}>
                <option value="car">Carro</option>
                <option value="moto">Moto</option>
              </select>
            </Field>
            {form.kind === 'car' && (
              <Field label="Carroceria">
                <select value={form.bodyType} onChange={e=>set('bodyType',e.target.value)} className={inputCls}>
                  <option>Hatch</option><option>Sedan</option><option>SUV</option><option value="Picape">Picape / 4x4</option><option value="Van">Utilitário / Van</option>
                </select>
              </Field>
            )}
            <Field label="Marca">
              <select value={form.brand} onChange={e => setForm(f => ({ ...f, brand: e.target.value, model: '' }))} disabled={brandsLoading} className={`${inputCls} disabled:opacity-60`}>
                <option value="">{brandsLoading ? 'Carregando marcas...' : 'Selecione a marca'}</option>
                {brands.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              {brandsError && <span className="font-label text-label-sm text-on-surface-variant">Lista FIPE indisponível; usando a lista local.</span>}
            </Field>
            <Field label="Modelo">
              <select value={form.model} onChange={e=>set('model',e.target.value)} disabled={!form.brand || modelsLoading} className={`${inputCls} disabled:opacity-60`}>
                <option value="">{!form.brand ? 'Escolha a marca primeiro' : modelsLoading ? 'Carregando modelos...' : 'Selecione o modelo'}</option>
                {models.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              {modelsError && <span className="font-label text-label-sm text-on-surface-variant">Não foi possível carregar os modelos da FIPE.</span>}
            </Field>
            <Field label="Preço (R$) *"><input required type="number" min="0" step="0.01" value={form.price} onChange={e=>set('price',e.target.value)} className={inputCls} placeholder="149900" /></Field>
            <Field label="Ano modelo"><input type="number" value={form.year} onChange={e=>set('year',e.target.value)} className={inputCls} placeholder="2023" /></Field>
            <Field label="Quilometragem (km)"><input type="number" min="0" value={form.mileageKm} onChange={e=>set('mileageKm',e.target.value)} className={inputCls} placeholder="32000" /></Field>
            <Field label="Câmbio">
              <select value={form.transmission} onChange={e=>set('transmission',e.target.value)} className={inputCls}>
                <option>Automático</option><option>Manual</option><option>CVT</option><option>Automatizado</option>
              </select>
            </Field>
            <Field label="Combustível">
              <select value={form.fuel} onChange={e=>set('fuel',e.target.value)} className={inputCls}>
                <option>Flex</option><option>Gasolina</option><option>Híbrido</option><option>Diesel</option><option>Etanol</option><option>Elétrico</option>
              </select>
            </Field>
            <Field label="Condição do veículo">
              <select value={form.condition} onChange={e=>set('condition',e.target.value)} className={inputCls}>
                <option>Novo</option><option>Seminovo / Usado</option>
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
            <div className="md:col-span-2"><Field label="Descrição"><textarea rows={3} value={form.description} onChange={e=>set('description',e.target.value)} className={inputCls} placeholder="Único dono, todas as revisões realizadas em concessionária autorizada..." /></Field></div>
          </div>
        </section>

        <PhotoUpload photos={photos} onChange={setPhotos} />

        <div className="flex items-center gap-gutter-sm justify-end">
          <Link to="/catalogo" className="px-gutter-lg py-gutter-sm rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-variant">Cancelar</Link>
          <button type="submit" disabled={loading || stores.length === 0} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">{loading ? 'Salvando...' : 'Salvar anúncio'}</button>
        </div>
      </form>

      <aside className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Prévia</h2>
        <article className="bg-surface rounded-xl overflow-hidden shadow-sm flex flex-col">
          <div className="aspect-[16/10] bg-surface-variant flex items-center justify-center text-on-surface-variant overflow-hidden">
            {photos[0] ? (
              <img src={photos[0].url} alt="Prévia do anúncio" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2"><span className="material-symbols-outlined text-[40px]" aria-hidden="true">directions_car</span><span className="font-label text-label-sm">Adicione fotos para visualizar</span></div>
            )}
          </div>
          <div className="p-gutter-lg flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-md text-primary tabular-nums">{form.price ? Number(form.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}) : 'R$ 0'}</p>
            <h3 className="font-title text-title-md text-on-surface">{form.title || 'Título do anúncio'}</h3>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {[form.year, form.transmission, form.mileageKm ? form.mileageKm + ' km' : '', formatCity(form.city, form.uf)].filter(Boolean).join(' • ')}
            </p>
          </div>
        </article>
        <div className="rounded-lg bg-surface-variant px-4 py-3 font-body text-label-sm text-on-surface-variant">As fotos serão enviadas ao salvar o anúncio. A primeira imagem da galeria vira a capa exibida no aplicativo.</div>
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
function Suggestion({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-label text-label-sm text-on-surface-variant">{label}</span>
      <span className="font-label text-label-md text-on-surface">{value || '—'}</span>
    </div>
  );
}
function TypeBtn({ active, icon, title, desc, onClick }: { active: boolean; icon: string; title: string; desc: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-pressed={active} className={`flex items-center gap-gutter-md p-gutter-md rounded-lg text-left transition-colors ${active ? 'bg-primary-container border-2 border-primary text-on-primary-container' : 'bg-background border border-outline-variant text-on-surface hover:bg-surface-variant'}`}>
    <span className={`w-10 h-10 rounded-DEFAULT flex items-center justify-center shrink-0 ${active ? 'bg-primary text-on-primary' : 'bg-surface text-secondary'}`}><span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span></span>
    <div><p className="font-label text-label-lg">{title}</p><p className="font-label text-label-sm opacity-80">{desc}</p></div>
  </button>;
}
const inputCls = "w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none";


