import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CampaignBanner from '../components/CampaignBanner';
import InfiniteScrollFooter from '../components/InfiniteScrollFooter';
import { api, type UploadedFile } from '../lib/api';
import { campaignsApi, formatBRL, mediaUrl, statusLabel, statusTone } from '../lib/services';
import { useAccess } from '../lib/access';
import { BANNER_MIN, bannerProblem } from '../lib/image';
import { usePaginatedQuery } from '../lib/usePaginatedQuery';
import { useDataChanged } from '../lib/dataEvents';
import type { Campaign } from '../lib/types';

const empty = {
  name: '',
  objective: '',
  audience: '',
  budget: '',
  startDate: '',
  endDate: '',
  status: 'active' as 'draft' | 'active' | 'finished',
  store: '',
  /** Vazio = a imagem enviada já é a arte pronta. */
  bannerColor: '#173B57',
};

const BANNER_COLORS = [
  { value: '#173B57', label: 'Marinho' },
  { value: '#0F5FA6', label: 'Azul' },
  { value: '#A8141A', label: 'Vermelho' },
  { value: '#6B1230', label: 'Vinho' },
  { value: '#0B5A2B', label: 'Verde' },
  { value: '#5B2A86', label: 'Roxo' },
  { value: '#F39A45', label: 'Laranja' },
  { value: '#FFD23F', label: 'Amarelo' },
  { value: '#111214', label: 'Preto' },
];

const campaignKey = (item: Campaign) => String(item.documentId ?? item.id);

export default function NewCampaignPage() {
  const { stores } = useAccess();
  const list = usePaginatedQuery<Campaign>('campaigns', (page) => campaignsApi.list({ page }), campaignKey);
  const items = list.items;
  useDataChanged(() => { void list.refresh(); });
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const selectedStore = stores.find((s) => String(s.id) === String(form.store));
  const customColor = !!form.bannerColor && !BANNER_COLORS.some((c) => c.value === form.bannerColor);

  useEffect(() => {
    if (!form.store && stores[0]) setForm((f) => ({ ...f, store: String(stores[0].id) }));
  }, [stores]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError(null); setNotice(null);
    try {
      let bannerId: number | undefined;
      if (bannerFile) {
        const uploaded = await api.upload<UploadedFile[]>([bannerFile]);
        bannerId = uploaded[0]?.id;
      }
      await campaignsApi.create({
        name: form.name,
        objective: form.objective || undefined,
        audience: form.audience || undefined,
        budget: form.budget ? Number(form.budget) : undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        status: form.status,
        store: form.store ? Number(form.store) : undefined,
        banner: bannerId,
        bannerColor: form.bannerColor || undefined,
      } as any);
      setForm({ ...empty, store: form.store });
      clearBanner();
      setNotice('Campanha cadastrada com sucesso.');
      await list.refresh();
    } catch (e: any) {
      setError(e?.message || 'Falha ao cadastrar campanha.');
    } finally {
      setSaving(false);
    }
  }

  async function pickBanner(file: File | null) {
    if (!file) return;
    const problem = await bannerProblem(file);
    setBannerError(problem);
    if (problem) return;
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  }

  function clearBanner() {
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(null);
    setBannerPreview(null);
    setBannerError(null);
    if (bannerInput.current) bannerInput.current.value = '';
  }

  async function remove(item: Campaign) {
    if (!confirm(`Excluir a campanha "${item.name}"?`)) return;
    try { setBusyId(String(item.id)); await campaignsApi.remove(item.documentId ?? item.id); list.removeItem(campaignKey(item)); }
    catch (e: any) { setError(e?.message || 'Falha ao excluir campanha.'); }
    finally { setBusyId(null); }
  }

  async function setStatus(item: Campaign, status: Campaign['status']) {
    try { setBusyId(String(item.id)); await campaignsApi.update(item.documentId ?? item.id, { status }); list.updateItem(campaignKey(item), { status }); }
    catch (e: any) { setError(e?.message || 'Falha ao atualizar campanha.'); }
    finally { setBusyId(null); }
  }

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg sm:gap-gutter-xl items-start">
      <div className="xl:col-span-2 flex flex-col gap-gutter-lg">
        {(error || list.error) && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error || list.error}</div>}
        {notice && <div className="rounded-lg border border-success/20 bg-success-container px-4 py-3 text-on-success-container font-body text-body-sm">{notice}</div>}
        {stores.length === 0 && (
          <div className="rounded-lg border border-warning/20 bg-warning-container px-4 py-3 text-on-warning-container font-body text-body-sm flex items-center justify-between gap-gutter-md flex-wrap">
            <span>Você precisa estar vinculado a uma loja para criar campanhas.</span>
            <Link to="/vitrine-equipe" className="font-label text-label-md text-primary hover:underline">Ir para minha loja</Link>
          </div>
        )}

        <form className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md" onSubmit={submit}>
          <div className="flex items-center justify-between gap-gutter-md flex-wrap">
            <div>
              <h2 className="font-title text-title-md text-on-surface">Nova campanha</h2>
              <p className="font-label text-label-sm text-on-surface-variant">Cadastre campanhas reais no backend (Strapi).</p>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">Dados reais</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <Field label="Nome da campanha *">
              <input required value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls} placeholder="Ex.: Black Friday Auto Center" />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => set('status', e.target.value)} className={inputCls}>
                <option value="active">Ativa</option>
                <option value="draft">Rascunho</option>
                <option value="finished">Encerrada</option>
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Objetivo / chamada promocional">
                <input value={form.objective} onChange={(e) => set('objective', e.target.value)} className={inputCls} placeholder="Ex.: Taxa zero e bônus na troca do usado" />
              </Field>
            </div>
            <Field label="Público / alcance">
              <input value={form.audience} onChange={(e) => set('audience', e.target.value)} className={inputCls} placeholder="Ex.: Eunápolis e região" />
            </Field>
            <Field label="Orçamento (R$)">
              <input type="number" min="0" step="0.01" value={form.budget} onChange={(e) => set('budget', e.target.value)} className={inputCls} placeholder="5000" />
            </Field>
            <Field label="Data de início">
              <input type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Data de término">
              <input type="date" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Loja *">
              <select required value={form.store} onChange={(e) => set('store', e.target.value)} className={inputCls}>
                {stores.length === 0 && <option value="">Nenhuma loja vinculada</option>}
                {stores.map((s) => <option key={String(s.id)} value={String(s.id)}>{s.name}</option>)}
              </select>
            </Field>
            <fieldset className="md:col-span-2 min-w-0 flex flex-col gap-gutter-sm">
              <legend className="font-label text-label-md text-on-surface mb-gutter-xs">Cor do banner</legend>
              <div className="flex flex-wrap items-center gap-3">
                {BANNER_COLORS.map((c) => (
                  <label key={c.value} title={c.label} className="relative cursor-pointer">
                    <input type="radio" name="bannerColor" aria-label={c.label} checked={form.bannerColor === c.value} onChange={() => set('bannerColor', c.value)} className="peer sr-only" />
                    <span className={swatchCls} style={{ backgroundColor: c.value }} />
                  </label>
                ))}
                <label className={`relative inline-flex items-center gap-gutter-xs h-10 px-gutter-md rounded-full border cursor-pointer font-label text-label-sm text-on-surface focus-within:ring-2 focus-within:ring-primary ${customColor ? 'border-primary bg-primary-container' : 'border-outline-variant'}`}>
                  <span className="w-5 h-5 rounded-full border border-black/15" style={{ background: customColor ? form.bannerColor : 'conic-gradient(#e33,#f90,#ee0,#3b3,#39f,#93f,#e33)' }} />
                  Outra cor
                  <input type="color" aria-label="Escolher outra cor" value={form.bannerColor || empty.bannerColor} onChange={(e) => set('bannerColor', e.target.value.toUpperCase())} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                </label>
              </div>
              <label className="inline-flex items-center gap-gutter-sm font-body text-body-sm text-on-surface cursor-pointer w-fit">
                <input type="checkbox" checked={!form.bannerColor} onChange={(e) => set('bannerColor', e.target.checked ? '' : empty.bannerColor)} className="w-4 h-4 accent-primary" />
                Minha imagem já é o banner pronto (usar sem cor nem texto)
              </label>
            </fieldset>
            <div className="md:col-span-2 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{form.bannerColor ? 'Foto do banner' : 'Banner da campanha'}</span>
              <div className="flex flex-col sm:flex-row gap-gutter-md items-start">
                <div className="relative aspect-video w-full sm:w-64 rounded-lg overflow-hidden border-2 border-dashed border-outline-variant bg-background flex items-center justify-center">
                  {bannerPreview
                    ? <img src={bannerPreview} alt="Prévia do banner" className="w-full h-full object-cover" />
                    : <span className="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">image</span>}
                  {bannerPreview && (
                    <button type="button" onClick={clearBanner} aria-label="Remover banner" className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-surface/90 text-error border border-outline-variant flex items-center justify-center hover:bg-error-container">
                      <span className="material-symbols-outlined text-label-md" aria-hidden="true">close</span>
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <button type="button" onClick={() => bannerInput.current?.click()} className="px-gutter-md py-gutter-xs rounded-full bg-primary-container text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors">Escolher imagem</button>
                  <span className="font-label text-label-sm text-on-surface-variant">Ideal: 1280 × 720 (16:9) · mínimo {BANNER_MIN.width} × {BANNER_MIN.height} · JPG, PNG ou WEBP. A imagem é enviada ao salvar a campanha.</span>
                  {bannerError && <p role="alert" className="rounded-lg bg-error-container px-gutter-sm py-gutter-xs font-body text-body-sm text-on-error-container">{bannerError}</p>}
                </div>
              </div>
              <input ref={bannerInput} type="file" accept="image/*" className="hidden" onChange={(e) => { void pickBanner(e.target.files?.[0] || null); e.target.value = ''; }} />
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm justify-end">
            <Link to="/" className="px-gutter-lg py-gutter-sm rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-variant">Cancelar</Link>
            <button type="submit" disabled={saving || stores.length === 0} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">{saving ? 'Salvando...' : 'Salvar campanha'}</button>
          </div>
        </form>

        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-title text-title-md text-on-surface">Campanhas cadastradas</h2>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{list.total} total</span>
          </div>
          {list.loading || (items.length === 0 && list.hasMore) ? <p className="font-body text-body-sm text-on-surface-variant">Carregando...</p>
            : items.length === 0 ? <p className="font-body text-body-sm text-on-surface-variant">Nenhuma campanha cadastrada ainda.</p>
            : <div className="divide-y divide-outline-variant">
                {items.map((c) => (
                  <div key={String(c.id)} className="py-gutter-md flex items-center justify-between gap-gutter-md flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        <p className="font-label text-label-lg text-on-surface">{c.name}</p>
                        <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${statusTone(c.status)}`}>{statusLabel(c.status)}</span>
                      </div>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {c.objective || 'Sem objetivo'}{c.audience ? ` • ${c.audience}` : ''}{c.startDate ? ` • ${c.startDate}` : ''}{c.endDate ? ` até ${c.endDate}` : ''}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {c.budget ? formatBRL(c.budget) : 'Sem orçamento'}{c.store && typeof c.store === 'object' && 'name' in c.store ? ` • ${(c.store as any).name}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-gutter-xs flex-wrap">
                      {c.status !== 'active' && <ActionBtn disabled={busyId===String(c.id)} onClick={() => setStatus(c, 'active')} label="Ativar" />}
                      {c.status !== 'draft' && <ActionBtn disabled={busyId===String(c.id)} onClick={() => setStatus(c, 'draft')} label="Rascunho" muted />}
                      {c.status !== 'finished' && <ActionBtn disabled={busyId===String(c.id)} onClick={() => setStatus(c, 'finished')} label="Encerrar" muted />}
                      <ActionBtn disabled={busyId===String(c.id)} onClick={() => remove(c)} label="Excluir" danger />
                    </div>
                  </div>
                ))}
              </div>}
          <InfiniteScrollFooter list={list} />
        </section>
      </div>

      <aside className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Prévia da campanha</h2>
        <div className="bg-surface rounded-xl p-gutter-md shadow-sm flex flex-col gap-gutter-md">
          <CampaignBanner
            name={form.name || 'Nome da campanha'}
            offer={form.objective}
            color={form.bannerColor}
            image={bannerPreview}
            storeName={selectedStore?.name || 'Sua loja'}
            storeLogo={mediaUrl(selectedStore?.avatar)}
          />
          <div className="flex items-center justify-between text-on-surface-variant px-gutter-xs gap-gutter-sm flex-wrap">
            <span className="font-label text-label-sm tabular-nums">
              {form.startDate || 'Início'} {form.endDate ? `a ${form.endDate}` : ''}
            </span>
            <span className="px-gutter-sm py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
              {form.budget ? formatBRL(form.budget) : 'Sem orçamento'}
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant px-gutter-xs">{form.audience || 'Defina o público/alcance da campanha.'}</p>
        </div>

        <div className="rounded-lg bg-surface-variant px-4 py-3 font-body text-label-sm text-on-surface-variant">
          Esta tela agora usa o Strapi de verdade: criar, listar, ativar/pausar/encerrar e excluir campanhas. O painel abre no login quando não autenticado.
        </div>
      </aside>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-md text-on-surface">{label}</span>{children}</label>;
}
function ActionBtn({ onClick, label, muted, danger, disabled }: { onClick: () => void; label: string; muted?: boolean; danger?: boolean; disabled?: boolean }) {
  const cls = danger ? 'text-error hover:bg-error-container' : muted ? 'text-on-surface-variant hover:bg-surface-variant' : 'text-primary hover:bg-primary-container';
  return <button type="button" disabled={disabled} onClick={onClick} className={`px-gutter-sm py-gutter-xs rounded-DEFAULT font-label text-label-md disabled:opacity-50 ${cls}`}>{label}</button>;
}
const inputCls = "w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none";
const swatchCls = "block w-10 h-10 rounded-full border border-black/15 ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-primary peer-focus-visible:ring-2 peer-focus-visible:ring-secondary";
