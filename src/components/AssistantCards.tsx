import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type UploadedFile } from '../lib/api';
import { bannerProblem } from '../lib/image';
import { useAccess } from '../lib/access';
import { notifyDataChanged } from '../lib/dataEvents';
import { assistantApi, campaignsApi, formatBRL, listingsApi } from '../lib/services';
import type { CampaignDraft, LandDetails, ListingDraft, SiteImportJob, SiteImportKind, VehicleDetails } from '../lib/types';

const KIND_LABEL: Record<SiteImportKind, string> = { car: 'Carros', moto: 'Motos', land: 'Imóveis' };
const KINDS = Object.keys(KIND_LABEL) as SiteImportKind[];

type DraftProps<T> = {
  draft: T;
  photos: File[];
  onChange: (draft: T) => void;
  onPhotos: (photos: File[]) => void;
  onSaved: (message: string) => void;
  onDiscard: () => void;
};

export function ListingDraftCard({ draft, photos, onChange, onPhotos, onSaved, onDiscard }: DraftProps<ListingDraft>) {
  const { saving, error, run } = useSave();
  const set = (patch: Partial<ListingDraft>) => onChange({ ...draft, ...patch });
  const setVehicle = (patch: Partial<VehicleDetails>) => set({ vehicle: { ...draft.vehicle, ...patch } });
  const setLand = (patch: Partial<LandDetails>) => set({ land: { ...draft.land, ...patch } });
  const isLand = draft.kind === 'land';

  const save = () => run(async () => {
    const city = draft.city?.trim() || '';
    const files = photos.length ? await api.upload<UploadedFile[]>(photos) : [];
    const { vehicle, land, ...common } = draft;
    await listingsApi.create({
      ...common,
      title: draft.title.trim(),
      city,
      cities: [city],
      photos: files.map((file) => file.id),
      ...(isLand ? { land } : { vehicle: { ...vehicle, ...(draft.kind === 'moto' ? { bodyType: 'Moto' } : {}) } }),
    } as any);
    notifyDataChanged();
    onSaved(`Anúncio "${draft.title.trim()}" ${draft.status === 'published' ? 'publicado' : 'salvo como pausado'}.`);
  });

  return (
    <Card title="Novo anúncio" icon={isLand ? 'home_work' : 'directions_car'} onSubmit={save}>
      <Field label="Título *"><input required value={draft.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-gutter-sm">
        <Field label="Tipo">
          <select value={draft.kind} onChange={(e) => set({ kind: e.target.value as ListingDraft['kind'] })} className={inputCls}>
            {isLand ? <option value="land">Imóvel</option> : <><option value="car">Carro</option><option value="moto">Moto</option></>}
          </select>
        </Field>
        <Field label="Preço (R$) *"><NumberInput required min={1} value={draft.price} onChange={(price) => set({ price })} /></Field>
        {isLand ? (
          <>
            <Field label="Venda ou aluguel"><Choice value={draft.land?.transaction} options={['Venda', 'Aluguel']} onChange={(transaction) => setLand({ transaction: transaction as LandDetails['transaction'] })} /></Field>
            <Field label="Área (m²)"><NumberInput value={draft.land?.areaM2} onChange={(areaM2) => setLand({ areaM2 })} /></Field>
            <Field label="Finalidade"><Choice value={draft.land?.zoning} options={['Residencial', 'Comercial', 'Rural / Chácara', 'Industrial', 'Misto']} onChange={(zoning) => setLand({ zoning })} /></Field>
            <Field label="Frente (m)"><NumberInput value={draft.land?.frontageM} onChange={(frontageM) => setLand({ frontageM })} /></Field>
            <Field label="Fundo (m)"><NumberInput value={draft.land?.depthM} onChange={(depthM) => setLand({ depthM })} /></Field>
          </>
        ) : (
          <>
            <Field label="Marca"><input value={draft.vehicle?.brand ?? ''} onChange={(e) => setVehicle({ brand: e.target.value || undefined })} className={inputCls} /></Field>
            <Field label="Modelo"><input value={draft.vehicle?.model ?? ''} onChange={(e) => setVehicle({ model: e.target.value || undefined })} className={inputCls} /></Field>
            <Field label="Ano"><NumberInput value={draft.vehicle?.year} onChange={(year) => setVehicle({ year })} /></Field>
            <Field label="Km"><NumberInput value={draft.vehicle?.mileageKm} onChange={(mileageKm) => setVehicle({ mileageKm })} /></Field>
            <Field label="Câmbio"><Choice value={draft.vehicle?.transmission} options={['Automático', 'Manual', 'CVT', 'Automatizado']} onChange={(transmission) => setVehicle({ transmission })} /></Field>
            <Field label="Combustível"><Choice value={draft.vehicle?.fuel} options={['Flex', 'Gasolina', 'Híbrido', 'Diesel', 'Etanol', 'Elétrico']} onChange={(fuel) => setVehicle({ fuel })} /></Field>
          </>
        )}
        <Field label="Cidade, UF *"><input required value={draft.city ?? ''} onChange={(e) => set({ city: e.target.value })} className={inputCls} placeholder="Eunápolis, BA" /></Field>
        <Field label="Situação">
          <select value={draft.status} onChange={(e) => set({ status: e.target.value as ListingDraft['status'] })} className={inputCls}>
            <option value="published">Publicar</option><option value="paused">Pausado</option>
          </select>
        </Field>
      </div>
      <StoreField value={draft.store} land={isLand} onChange={(store) => set({ store })} />
      <Field label="Descrição"><textarea rows={3} value={draft.description ?? ''} onChange={(e) => set({ description: e.target.value })} className={inputCls} /></Field>
      <Photos photos={photos} onChange={onPhotos} multiple label="Adicionar fotos" />
      <Footer error={error} saving={saving} label={draft.status === 'published' ? 'Publicar anúncio' : 'Salvar anúncio'} onDiscard={onDiscard} />
    </Card>
  );
}

export function CampaignDraftCard({ draft, photos, onChange, onPhotos, onSaved, onDiscard }: DraftProps<CampaignDraft>) {
  const { saving, error, run } = useSave();
  const set = (patch: Partial<CampaignDraft>) => onChange({ ...draft, ...patch });
  const [bannerError, setBannerError] = useState<string | null>(null);
  const pickBanner = async (files: File[]) => {
    const problem = files[0] ? await bannerProblem(files[0]) : null;
    setBannerError(problem);
    if (!problem) onPhotos(files);
  };

  const save = () => run(async () => {
    if (draft.startDate && draft.endDate && draft.endDate < draft.startDate) {
      throw new Error('A data de término precisa ser depois do início.');
    }
    // A foto também pode ter vindo anexada na conversa, sem passar pelo botão.
    const problem = photos[0] ? await bannerProblem(photos[0]) : null;
    if (problem) throw new Error(problem);
    const files = photos.length ? await api.upload<UploadedFile[]>(photos.slice(0, 1)) : [];
    await campaignsApi.create({ ...draft, name: draft.name.trim(), ...(files[0] ? { banner: files[0].id } : {}) } as any);
    notifyDataChanged();
    onSaved(`Campanha "${draft.name.trim()}" ${draft.status === 'active' ? 'criada e ativa' : 'salva como rascunho'}.`);
  });

  return (
    <Card title="Nova campanha" icon="campaign" onSubmit={save}>
      <Field label="Nome *"><input required value={draft.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} /></Field>
      <Field label="Chamada promocional"><input value={draft.objective ?? ''} onChange={(e) => set({ objective: e.target.value })} className={inputCls} /></Field>
      <Field label="Público / alcance"><input value={draft.audience ?? ''} onChange={(e) => set({ audience: e.target.value })} className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-gutter-sm">
        <Field label="Início"><input type="date" value={draft.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value || undefined })} className={inputCls} /></Field>
        <Field label="Término"><input type="date" value={draft.endDate ?? ''} onChange={(e) => set({ endDate: e.target.value || undefined })} className={inputCls} /></Field>
        <Field label="Orçamento (R$)"><NumberInput value={draft.budget} onChange={(budget) => set({ budget })} /></Field>
        <Field label="Situação">
          <select value={draft.status} onChange={(e) => set({ status: e.target.value as CampaignDraft['status'] })} className={inputCls}>
            <option value="active">Ativa</option><option value="draft">Rascunho</option>
          </select>
        </Field>
      </div>
      <StoreField value={draft.store} onChange={(store) => set({ store })} />
      <Photos photos={photos.slice(0, 1)} onChange={(files) => void pickBanner(files)} label="Escolher banner" />
      {bannerError && <p role="alert" className="rounded-lg bg-error-container px-gutter-sm py-gutter-xs font-body text-body-sm text-on-error-container">{bannerError}</p>}
      <Footer error={error} saving={saving} label="Criar campanha" onDiscard={onDiscard} />
    </Card>
  );
}

export function SiteImportCard({ initial, onFinished }: { initial: SiteImportJob; onFinished: (message: string) => void }) {
  const { stores, sectionByKey } = useAccess();
  const { saving, error, run } = useSave();
  const [job, setJob] = useState(initial);
  const [lost, setLost] = useState(false);
  const [store, setStore] = useState<number | undefined>(undefined);
  const [skipped, setSkipped] = useState<SiteImportKind[]>([]);
  const [publish, setPublish] = useState(true);
  const finishedRef = useRef(onFinished);
  useEffect(() => { finishedRef.current = onFinished; });

  const active = !lost && (job.status === 'searching' || job.status === 'running');
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const next = (await assistantApi.importStatus(job.id)).data;
        if (stopped) return;
        setJob(next);
        if (next.status === 'done') {
          notifyDataChanged();
          finishedRef.current(`Importação concluída: ${next.created} anúncio(s) cadastrado(s)${next.failed ? ` e ${next.failed} com falha` : ''}.`);
        }
      } catch (e: any) {
        if (stopped) return;
        // 404: o servidor reiniciou ou a importação expirou. Outras falhas são passageiras.
        if (e?.status === 404) { setLost(true); return; }
      }
      if (!stopped) timer = setTimeout(tick, 2000);
    };
    timer = setTimeout(tick, 1500);
    return () => { stopped = true; clearTimeout(timer); };
  }, [active, job.id]);

  // O cartão cresce quando a busca termina: leva o usuário até o botão de importar.
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (job.status === 'ready') endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [job.status]);

  const storeId = store ?? job.suggestedStore ?? Number(stores[0]?.id);
  const storeCategory = stores.find((item) => Number(item.id) === storeId)?.category;
  const none = { car: 0, moto: 0, land: 0 };
  const found = job.kinds[String(storeId)] ?? none;
  const fresh = job.fresh[String(storeId)] ?? none;
  const available = KINDS.filter((kind) => found[kind] > 0);
  const percent = job.status === 'done' ? 100 : Math.round((job.done / Math.max(job.total, 1)) * 100);
  const ignored = job.found - available.reduce((sum, kind) => sum + found[kind], 0);
  const kinds = available.filter((kind) => fresh[kind] > 0 && !skipped.includes(kind));
  const total = kinds.reduce((sum, kind) => sum + fresh[kind], 0);
  const start = () => run(async () => setJob((await assistantApi.importStart(job.id, { store: storeId, kinds, publish })).data));

  return (
    <Card title="Importar do site" icon="travel_explore" onSubmit={start}>
      <p className="font-label text-label-sm text-on-surface-variant break-all">{job.url}</p>

      {lost && <Alert>A importação foi interrompida. Cole o link novamente: o que já foi cadastrado não será duplicado.</Alert>}
      {!lost && job.status === 'searching' && <p role="status" className="font-body text-body-sm text-on-surface">Abrindo o site e procurando anúncios. Pode levar até 3 minutos.</p>}
      {job.status === 'error' && <Alert>{job.message || 'Não foi possível importar desse site.'}</Alert>}

      {job.status === 'ready' && (
        <>
          <p className="font-body text-body-sm text-on-surface">Encontrei {job.found} anúncio(s) no site.</p>
          {available.map((kind) => (
            <label key={kind} className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface">
              <input
                type="checkbox"
                className="accent-primary"
                disabled={!fresh[kind]}
                checked={kinds.includes(kind)}
                onChange={(e) => setSkipped((list) => (e.target.checked ? list.filter((item) => item !== kind) : [...list, kind]))}
              />
              {KIND_LABEL[kind]}: {fresh[kind]} novo(s){found[kind] > fresh[kind] ? `, ${found[kind] - fresh[kind]} repetido(s)` : ''}
            </label>
          ))}
          {ignored > 0 && (
            <p className="font-label text-label-sm text-on-surface-variant">
              {ignored} ignorado(s): esta loja é da categoria {sectionByKey(storeCategory)?.name}.
            </p>
          )}
          {job.samples.length > 0 && (
            <ul className="rounded-lg bg-background px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-variant flex flex-col gap-1">
              {job.samples.map((item, index) => <li key={index} className="truncate">{item.title} · {item.price ? formatBRL(item.price) : 'sem preço'}</li>)}
            </ul>
          )}
          <StoreField value={storeId} onChange={setStore} />
          {total > 0 ? (
            <>
              <label className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface">
                <input type="checkbox" className="accent-primary" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
                Publicar agora
              </label>
              <p className="font-label text-label-sm text-on-surface-variant">Anúncios sem preço, sem foto ou sem estoque entram pausados, para você completar depois.</p>
              <Footer error={error} saving={saving} label={`Importar ${total} anúncio(s)`} />
            </>
          ) : available.some((kind) => fresh[kind] > 0)
            ? <p className="font-body text-body-sm text-on-surface">Marque o que deseja importar.</p>
            : <p className="font-body text-body-sm text-on-surface">Não há nada novo para importar nesta loja.</p>}
        </>
      )}

      {!lost && (job.status === 'running' || job.status === 'done') && (
        <div role="status" className="flex flex-col gap-gutter-xs">
          <div className="h-2 rounded-full bg-surface-variant overflow-hidden" aria-hidden="true">
            <div className="h-full bg-primary transition-all" style={{ width: `${percent}%` }} />
          </div>
          <p className="font-body text-body-sm text-on-surface">
            {job.status === 'done' ? 'Concluído' : 'Importando'}: {job.created} de {job.total} cadastrado(s){job.paused ? `, ${job.paused} pausado(s)` : ''}{job.failed ? `, ${job.failed} com falha` : ''}.
          </p>
          {job.photosFailed > 0 && <p className="font-label text-label-sm text-on-surface-variant">{job.photosFailed} foto(s) não puderam ser baixadas.</p>}
          {job.errors.map((item, index) => <p key={index} className="font-label text-label-sm text-error">{item}</p>)}
          {job.status === 'done' && <Link to="/catalogo" className="font-label text-label-md text-primary hover:underline">Ver no catálogo</Link>}
        </div>
      )}
      <div ref={endRef} />
    </Card>
  );
}

function useSave() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  async function run(action: () => Promise<void>) {
    // O ref barra o segundo clique antes de o botão ser redesenhado como desativado.
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try { await action(); }
    catch (e: any) { setError(e?.message || 'Não foi possível salvar. Tente novamente.'); }
    finally { busy.current = false; setSaving(false); }
  }
  return { saving, error, run };
}

function Card({ title, icon, onSubmit, children }: { title: string; icon: string; onSubmit: () => void; children: React.ReactNode }) {
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
      aria-label={title}
      className="w-full shrink-0 rounded-xl border border-outline-variant bg-surface p-gutter-md flex flex-col gap-gutter-sm"
    >
      <h3 className="flex items-center gap-gutter-xs font-title text-title-sm text-on-surface">
        <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">{icon}</span>{title}
      </h3>
      {children}
    </form>
  );
}

/** `land` limita às lojas da categoria do anúncio. */
function StoreField({ value, land, onChange }: { value?: number; land?: boolean; onChange: (id: number) => void }) {
  const access = useAccess();
  const stores = access.stores.filter((item) => land === undefined || (item.category || 'vehicles') === (land ? 'land' : 'vehicles'));
  if (stores.length < 2) return null;
  return (
    <Field label="Loja">
      <select value={String(value ?? '')} onChange={(e) => onChange(Number(e.target.value))} className={inputCls}>
        {stores.map((item) => <option key={String(item.id)} value={String(item.id)}>{item.name}</option>)}
      </select>
    </Field>
  );
}

function Photos({ photos, onChange, multiple, label }: { photos: File[]; onChange: (photos: File[]) => void; multiple?: boolean; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-gutter-xs">
      {photos.map((file, index) => <Thumb key={`${file.name}-${file.lastModified}-${index}`} file={file} onRemove={() => onChange(photos.filter((_, i) => i !== index))} />)}
      <button type="button" onClick={() => input.current?.click()} className="px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-primary font-label text-label-sm">{label}</button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files || [])];
          e.target.value = '';
          if (files.length) onChange(multiple ? [...photos, ...files] : files);
        }}
      />
    </div>
  );
}

export function Thumb({ file, onRemove }: { file: File; onRemove?: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <span className="relative w-12 h-12 rounded-DEFAULT overflow-hidden border border-outline-variant shrink-0">
      {url && <img src={url} alt={file.name} className="w-full h-full object-cover" />}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remover ${file.name}`} className="absolute top-0 right-0 w-5 h-5 bg-surface/90 text-error flex items-center justify-center">
          <span className="material-symbols-outlined text-label-md" aria-hidden="true">close</span>
        </button>
      )}
    </span>
  );
}

function Footer({ error, saving, label, onDiscard }: { error: string | null; saving: boolean; label: string; onDiscard?: () => void }) {
  return (
    <>
      {error && <Alert>{error}</Alert>}
      <div className="flex items-center justify-end gap-gutter-xs">
        {onDiscard && <button type="button" onClick={onDiscard} disabled={saving} className="px-gutter-md py-gutter-xs rounded-full font-label text-label-md text-on-surface-variant hover:bg-surface-variant">Descartar</button>}
        <button type="submit" disabled={saving} className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">{saving ? 'Salvando...' : label}</button>
      </div>
    </>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return <div role="alert" className="rounded-lg border border-error/20 bg-error-container px-3 py-2 text-on-error-container font-body text-body-sm">{children}</div>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-1 min-w-0"><span className="font-label text-label-sm text-on-surface-variant">{label}</span>{children}</label>;
}
function NumberInput({ value, onChange, ...rest }: { value?: number | string; onChange: (value: number | undefined) => void; required?: boolean; min?: number }) {
  return <input type="number" min="0" step="any" {...rest} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} className={inputCls} />;
}
function Choice({ value, options, onChange }: { value?: string; options: string[]; onChange: (value: string | undefined) => void }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} className={inputCls}>
      <option value="">Não informado</option>
      {options.map((item) => <option key={item}>{item}</option>)}
    </select>
  );
}
const inputCls = 'w-full min-w-0 rounded-DEFAULT border border-outline-variant bg-background px-gutter-sm py-gutter-xs font-body text-body-sm text-on-surface focus:border-primary focus:bg-surface focus:outline-none';
