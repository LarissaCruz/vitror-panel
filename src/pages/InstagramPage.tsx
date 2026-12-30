import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, type UploadedFile } from '../lib/api';
import { relationId, useAccess } from '../lib/access';
import { ART, absoluteUrl, drawArt, photoUrl, renderArt, type ArtSpec } from '../lib/instagramArt';
import { formatBRL, instagramApi, listingsApi } from '../lib/services';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import type { InstagramPublishResult, InstagramTemplate, InstagramTemplateState, Listing, Media, Store } from '../lib/types';

const MAX_PHOTOS = 10;
const MAX_CAPTION = 2200;

type Photo = { key: string; url: string };

const listingPhotos = (listing: Listing): Photo[] =>
  (Array.isArray(listing.photos) ? listing.photos : [listing.photos ?? null]).flatMap((media: Media) => {
    const url = photoUrl(media);
    return url ? [{ key: url, url }] : [];
  });

const priceText = (value: number | string | null | undefined) => (Number(value) > 0 ? formatBRL(value) : '');

function listingCaption(listing: Listing, store: Store) {
  const { vehicle, land } = listing;
  const details = [
    vehicle?.year ? `Ano ${vehicle.year}` : '',
    vehicle?.mileageKm ? `${Number(vehicle.mileageKm).toLocaleString('pt-BR')} km` : '',
    vehicle?.transmission,
    vehicle?.fuel,
    land?.transaction,
    land?.areaM2 ? `${land.areaM2} m²` : '',
  ].filter(Boolean).join(' • ');
  return [
    listing.title,
    details,
    priceText(listing.price) && `💰 ${priceText(listing.price)}`,
    listing.city && `📍 ${listing.city}`,
    listing.description?.trim() && `\n${listing.description.trim()}`,
    store.whatsapp && `\n📲 Fale com a gente no WhatsApp: ${store.whatsapp}`,
  ].filter(Boolean).join('\n').slice(0, MAX_CAPTION);
}

export default function InstagramPage() {
  const { stores } = useAccess();
  const [params] = useSearchParams();
  const listingId = params.get('anuncio');
  const [storeId, setStoreId] = useState(() => (stores[0] ? String(stores[0].id) : ''));
  const [initial, setInitial] = useState<Listing | null>(null);
  const [opening, setOpening] = useState(!!listingId);
  const [template, setTemplate] = useState<InstagramTemplateState | null>(null);
  const [tab, setTab] = useState<'post' | 'template'>('post');
  const [error, setError] = useState<string | null>(null);
  const store = stores.find((item) => String(item.id) === storeId);

  // Vindo do catálogo, abre com o anúncio escolhido e na loja dele.
  useEffect(() => {
    if (!listingId) return;
    let alive = true;
    listingsApi.get(listingId)
      .then(({ data }) => {
        if (!alive) return;
        setInitial(data);
        setStoreId((current) => relationId(data.store) ?? current);
      })
      .catch((e: any) => { if (alive) setError(e?.message || 'Não foi possível abrir o anúncio.'); })
      .finally(() => { if (alive) setOpening(false); });
    return () => { alive = false; };
  }, [listingId]);

  useEffect(() => {
    if (!storeId || opening) return;
    let alive = true;
    setTemplate(null);
    instagramApi.template(storeId)
      .then(({ data }) => { if (alive) { setTemplate(data); setError(null); } })
      .catch((e: any) => { if (alive) setError(e?.message || 'Não foi possível carregar o Instagram da loja.'); });
    return () => { alive = false; };
  }, [storeId, opening]);

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-md flex-wrap">
        <div className="flex gap-gutter-xs flex-wrap">
          <Tab active={tab === 'post'} onClick={() => setTab('post')} label="Criar post" />
          <Tab active={tab === 'template'} onClick={() => setTab('template')} label="Modelo da loja" />
        </div>
        {stores.length > 1 && (
          <select aria-label="Loja" value={storeId} onChange={(e) => { setStoreId(e.target.value); setInitial(null); }} className={`${inputCls} sm:w-72`}>
            {stores.map((item) => <option key={String(item.id)} value={String(item.id)}>{item.name}</option>)}
          </select>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {!store && <Notice>Cadastre sua loja em <Link className="underline" to="/vitrine-equipe">Vitrine e equipe</Link> para criar posts.</Notice>}
      {store && !template && !error && <p className="font-body text-body-sm text-on-surface-variant">Carregando...</p>}
      {store && template && (tab === 'post'
        ? <PostEditor key={storeId} store={store} template={template} initial={initial} onEditTemplate={() => setTab('template')} />
        : <TemplateEditor key={storeId} store={store} template={template} onSaved={(saved) => setTemplate({ ...template, ...saved, saved: true })} />)}
    </main>
  );
}

function PostEditor({ store, template, initial, onEditTemplate }: { store: Store; template: InstagramTemplateState; initial: Listing | null; onEditTemplate: () => void }) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState<'publish' | 'download' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<InstagramPublishResult | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const ownFiles = useRef<string[]>([]);

  useEffect(() => () => ownFiles.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const chooseListing = useCallback((next: Listing) => {
    const nextPhotos = listingPhotos(next);
    const keys = nextPhotos.slice(0, MAX_PHOTOS).map((photo) => photo.key);
    setListing(next);
    setPhotos(nextPhotos);
    setSelected(keys);
    setActive(keys[0] ?? null);
    setTitle(next.title);
    setPrice(priceText(next.price));
    setCaption(listingCaption(next, store));
    setPublished(null);
    setError(null);
  }, [store]);

  useEffect(() => { if (initial) chooseListing(initial); }, [initial, chooseListing]);

  function clearListing() {
    setListing(null); setPhotos([]); setSelected([]); setActive(null);
    setTitle(''); setPrice(''); setCaption(''); setPublished(null); setError(null);
  }

  function addFiles(files: FileList | null) {
    const added = Array.from(files ?? []).filter((file) => file.type.startsWith('image/')).map((file) => URL.createObjectURL(file));
    if (!added.length) return;
    ownFiles.current.push(...added);
    setPhotos((prev) => [...prev, ...added.map((url) => ({ key: url, url }))]);
    setSelected((prev) => [...prev, ...added].slice(0, MAX_PHOTOS));
    setActive(added[0]);
    setPublished(null);
  }

  function toggle(key: string) {
    setPublished(null);
    setActive(key);
    setSelected((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : prev.length < MAX_PHOTOS ? [...prev, key] : prev));
  }

  const specFor = useCallback((url: string | null): ArtSpec => ({
    template,
    backgroundUrl: template.background && absoluteUrl(template.background.url),
    logoUrl: template.logo && absoluteUrl(template.logo.url),
    storeName: store.name,
    photoUrl: url,
    title,
    price,
  }), [template, store.name, title, price]);
  const preview = useMemo(() => specFor(active), [specFor, active]);

  async function run(kind: 'publish' | 'download') {
    setBusy(kind);
    setError(null);
    try {
      const images: Blob[] = [];
      for (const key of selected) images.push(await renderArt(specFor(key)));
      if (kind === 'publish') setPublished((await instagramApi.publish(store.id, caption, images)).data);
      else images.forEach((image, i) => download(image, `instagram-${i + 1}.jpg`));
    } catch (e: any) {
      const uncertain = kind === 'publish' && (!e?.status || e.status >= 502);
      setError(uncertain && !(e instanceof Error)
        ? 'A conexão caiu durante a publicação. Confira o perfil da loja no Instagram antes de tentar de novo.'
        : e?.message || 'Não foi possível concluir. Tente novamente.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] gap-gutter-lg items-start">
      <div className="flex flex-col gap-gutter-lg min-w-0">
        {!template.saved && (
          <Notice>
            A loja ainda não tem um modelo. Envie o fundo e a logo para todos os posts saírem com a mesma cara.{' '}
            <button type="button" onClick={onEditTemplate} className="underline font-label">Montar modelo</button>
          </Notice>
        )}

        <Card title="O que publicar">
          {listing ? (
            <div className="flex items-center justify-between gap-gutter-md rounded-lg bg-surface-variant px-gutter-md py-gutter-sm">
              <span className="font-label text-label-lg text-on-surface min-w-0 break-words">{listing.title}</span>
              <button type="button" onClick={clearListing} disabled={!!busy} className={linkCls}>Trocar</button>
            </div>
          ) : <ListingPicker storeId={String(store.id)} onPick={chooseListing} />}
        </Card>

        <Card title="Fotos" aside={`${selected.length} de ${MAX_PHOTOS}`}>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-gutter-sm">
            {photos.map((photo) => {
              const order = selected.indexOf(photo.key) + 1;
              return (
                <button key={photo.key} type="button" onClick={() => toggle(photo.key)} disabled={!!busy} aria-pressed={order > 0} aria-label={order ? `Foto ${order} do post, clique para tirar` : 'Incluir foto no post'}
                  className={`relative aspect-square rounded-md overflow-hidden border-2 ${order ? 'border-primary' : 'border-outline-variant opacity-60'}`}>
                  <img src={photo.url} alt="" loading="lazy" className="w-full h-full object-cover" />
                  {order > 0 && <span className="absolute top-1 right-1 w-6 h-6 rounded-full bg-primary text-on-primary font-label text-label-sm flex items-center justify-center tabular-nums">{order}</span>}
                </button>
              );
            })}
            <button type="button" onClick={() => fileInput.current?.click()} disabled={!!busy} className="aspect-square rounded-md border-2 border-dashed border-outline-variant bg-background flex flex-col items-center justify-center gap-gutter-xs text-primary hover:bg-primary-container">
              <span className="material-symbols-outlined" aria-hidden="true">add_a_photo</span>
              <span className="font-label text-label-sm">Enviar foto</span>
            </button>
          </div>
          <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          <p className={hintCls}>Os números mostram a ordem. Com mais de uma foto, o post sai como carrossel.</p>
        </Card>

        <Card title="Textos">
          <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-gutter-md">
            <Field label="Título na imagem"><input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} disabled={!template.showTitle} className={inputCls} /></Field>
            <Field label="Preço na imagem"><input value={price} maxLength={24} onChange={(e) => setPrice(e.target.value)} disabled={!template.showPrice} className={inputCls} /></Field>
          </div>
          <Field label="Legenda">
            <textarea value={caption} rows={8} maxLength={MAX_CAPTION} onChange={(e) => setCaption(e.target.value)} className={`${inputCls} resize-y`} />
          </Field>
          <p className={`${hintCls} text-right tabular-nums`}>{caption.length} de {MAX_CAPTION}</p>
        </Card>
      </div>

      <aside className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md lg:sticky lg:top-gutter-lg">
        <h2 className="font-title text-title-md text-on-surface">Como vai ficar</h2>
        <ArtCanvas spec={preview} />
        {error && <Notice tone="error">{error}</Notice>}
        {published ? (
          <Notice tone="success">
            Publicado em @{published.account}.{' '}
            {published.permalink && <a href={published.permalink} target="_blank" rel="noreferrer" className="underline">Ver no Instagram</a>}
          </Notice>
        ) : template.account ? (
          <button type="button" onClick={() => run('publish')} disabled={!!busy || !selected.length} className={primaryCls}>
            {busy === 'publish' ? 'Publicando, aguarde...' : `Publicar em @${template.account}`}
          </button>
        ) : (
          <Notice>Para publicar daqui, conecte a conta em <Link to="/vitrine-equipe" className="underline">Vitrine e equipe</Link>.</Notice>
        )}
        <button type="button" onClick={() => run('download')} disabled={!!busy || !selected.length} className={secondaryCls}>
          {busy === 'download' ? 'Gerando...' : selected.length > 1 ? 'Baixar imagens' : 'Baixar imagem'}
        </button>
      </aside>
    </div>
  );
}

function ListingPicker({ storeId, onPick }: { storeId: string; onPick: (listing: Listing) => void }) {
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Listing[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const term = useDebouncedValue(search.trim());

  useEffect(() => {
    let alive = true;
    listingsApi.list({ pageSize: 8, status: 'published', search: term || undefined, storeId, photos: true })
      .then((res) => { if (alive) { setItems(res.data); setError(null); } })
      .catch((e: any) => { if (alive) setError(e?.message || 'Não foi possível carregar os anúncios.'); });
    return () => { alive = false; };
  }, [term, storeId]);

  // A lista vem resumida; descrição e detalhes da legenda só no anúncio completo.
  async function pick(item: Listing) {
    setOpeningId(String(item.id));
    try { onPick((await listingsApi.get(item.documentId ?? item.id)).data); }
    catch (e: any) { setError(e?.message || 'Não foi possível abrir o anúncio.'); setOpeningId(null); }
  }

  return (
    <>
      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar anúncio" placeholder="Buscar anúncio pelo título..." className={inputCls} />
      {error && <Notice tone="error">{error}</Notice>}
      {items && !items.length && <p className={hintCls}>Nenhum anúncio publicado encontrado.</p>}
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        {items?.map((item) => {
          const media = Array.isArray(item.photos) ? item.photos[0] : item.photos;
          const thumb = media?.formats?.thumbnail?.url || media?.url;
          return (
            <li key={String(item.id)}>
              <button type="button" onClick={() => pick(item)} disabled={!!openingId} className="w-full flex items-center gap-gutter-sm p-gutter-xs rounded-lg border border-outline-variant text-left hover:border-primary disabled:opacity-60">
                <span className="w-14 h-14 rounded-md bg-surface-variant overflow-hidden shrink-0">{thumb && <img src={absoluteUrl(thumb)} alt="" className="w-full h-full object-cover" />}</span>
                <span className="min-w-0 flex flex-col">
                  <span className="font-label text-label-md text-on-surface truncate">{item.title}</span>
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{openingId === String(item.id) ? 'Abrindo...' : priceText(item.price)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className={hintCls}>Ou faça um post livre: envie suas fotos abaixo, sem escolher um anúncio.</p>
    </>
  );
}

function TemplateEditor({ store, template, onSaved }: { store: Store; template: InstagramTemplateState; onSaved: (saved: InstagramTemplate) => void }) {
  const [form, setForm] = useState<InstagramTemplate>(template);
  const [files, setFiles] = useState<{ background?: File; logo?: File }>({});
  const [sample, setSample] = useState<Listing | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // Um anúncio da própria loja serve de exemplo na prévia.
  useEffect(() => {
    let alive = true;
    listingsApi.list({ pageSize: 1, status: 'published', storeId: String(store.id), photos: true })
      .then((res) => { if (alive) setSample(res.data[0] ?? null); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [store.id]);

  const backgroundUrl = useImageUrl(files.background, form.background?.url);
  const logoUrl = useImageUrl(files.logo, form.logo?.url);
  const preview = useMemo<ArtSpec>(() => ({
    template: form,
    backgroundUrl,
    logoUrl,
    storeName: store.name,
    photoUrl: sample ? listingPhotos(sample)[0]?.url : null,
    title: sample?.title ?? 'Título do anúncio',
    price: sample ? priceText(sample.price) : 'R$ 50.000',
  }), [form, backgroundUrl, logoUrl, store.name, sample]);

  function patch(next: Partial<InstagramTemplate>) { setForm((prev) => ({ ...prev, ...next })); setMessage(null); }

  function setImage(kind: 'background' | 'logo', file: File | null) {
    setFiles((prev) => ({ ...prev, [kind]: file ?? undefined }));
    patch(file ? {} : { [kind]: null });
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const next = { ...form };
      for (const kind of ['background', 'logo'] as const) {
        const file = files[kind];
        if (!file) continue;
        const [uploaded] = await api.upload<UploadedFile[]>([file]);
        next[kind] = { id: uploaded.id, url: uploaded.url };
      }
      const { data } = await instagramApi.saveTemplate(store.id, next);
      setForm(data);
      setFiles({});
      onSaved(data);
      setMessage({ tone: 'success', text: 'Modelo salvo. Os próximos posts já saem assim.' });
    } catch (e: any) {
      setMessage({ tone: 'error', text: e?.message || 'Não foi possível salvar o modelo.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] gap-gutter-lg items-start">
      <div className="flex flex-col gap-gutter-lg min-w-0">
        <Card title="Imagens">
          <ImageField label="Imagem de fundo" hint={`Em pé, de preferência ${ART.width} × ${ART.height} pixels. A foto do anúncio fica no centro.`} url={backgroundUrl} onChange={(file) => setImage('background', file)} />
          <ImageField label="Logo" hint="PNG com fundo transparente fica melhor. Aparece no alto da imagem." url={logoUrl} contain onChange={(file) => setImage('logo', file)} />
        </Card>
        <Card title="Textos e cor">
          <Field label="Cor das faixas de título e preço">
            <input type="color" value={form.color} onChange={(e) => patch({ color: e.target.value })} className="w-20 h-11 rounded-DEFAULT border border-outline-variant bg-background p-1" />
          </Field>
          <Check label="Mostrar o título do anúncio" checked={form.showTitle} onChange={(showTitle) => patch({ showTitle })} />
          <Check label="Mostrar o preço" checked={form.showPrice} onChange={(showPrice) => patch({ showPrice })} />
          <Field label="Frase no rodapé (opcional)">
            <input value={form.footerText} maxLength={40} onChange={(e) => patch({ footerText: e.target.value })} placeholder="Ex.: Fale com um consultor" className={inputCls} />
          </Field>
        </Card>
      </div>
      <aside className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md lg:sticky lg:top-gutter-lg">
        <h2 className="font-title text-title-md text-on-surface">Prévia</h2>
        <ArtCanvas spec={preview} />
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <button type="button" onClick={save} disabled={saving} className={primaryCls}>{saving ? 'Salvando...' : 'Salvar modelo'}</button>
      </aside>
    </div>
  );
}

/** Endereço do arquivo recém-escolhido ou, sem ele, da imagem já salva. */
function useImageUrl(file: File | undefined, saved: string | undefined): string | null {
  const [local, setLocal] = useState<string | null>(null);
  useEffect(() => {
    if (!file) { setLocal(null); return; }
    const url = URL.createObjectURL(file);
    setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (file && local) || (saved ? absoluteUrl(saved) : null);
}

function ArtCanvas({ spec }: { spec: ArtSpec }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (!canvas.current) return;
    drawArt(canvas.current, spec, () => alive)
      .then(() => { if (alive) setError(null); })
      .catch((e: any) => { if (alive) setError(e?.message || 'Não foi possível montar a prévia.'); });
    return () => { alive = false; };
  }, [spec]);
  return (
    <>
      <canvas ref={canvas} width={ART.width} height={ART.height} role="img" aria-label="Prévia da imagem do post" className="w-full max-w-sm mx-auto h-auto rounded-lg bg-surface-variant" />
      {error && <Notice tone="error">{error}</Notice>}
    </>
  );
}

function ImageField({ label, hint, url, contain, onChange }: { label: string; hint: string; url: string | null; contain?: boolean; onChange: (file: File | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-gutter-md">
      <div className="w-20 h-24 shrink-0 rounded-md border border-outline-variant bg-surface-variant overflow-hidden flex items-center justify-center">
        {url ? <img src={url} alt="" className={`w-full h-full ${contain ? 'object-contain p-1' : 'object-cover'}`} /> : <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">image</span>}
      </div>
      <div className="min-w-0 flex flex-col items-start gap-gutter-xs">
        <span className="font-label text-label-lg text-on-surface">{label}</span>
        <span className={hintCls}>{hint}</span>
        <div className="flex gap-gutter-md">
          <button type="button" onClick={() => input.current?.click()} className={linkCls}>{url ? 'Trocar' : 'Enviar imagem'}</button>
          {url && <button type="button" onClick={() => onChange(null)} className="font-label text-label-md text-error hover:underline">Remover</button>}
        </div>
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label={label} className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) onChange(file); e.target.value = ''; }} />
    </div>
  );
}

function download(image: Blob, name: string) {
  const url = URL.createObjectURL(image);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function Card({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-md text-on-surface">{title}</h2>
        {aside && <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Notice({ tone = 'info', children }: { tone?: 'info' | 'success' | 'error'; children: React.ReactNode }) {
  const cls = { info: 'bg-primary-container text-on-primary-container', success: 'bg-success-container text-on-success-container', error: 'bg-error-container text-on-error-container' }[tone];
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-lg px-4 py-3 font-body text-body-sm ${cls}`}>{children}</div>;
}

function Tab({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`px-gutter-lg py-gutter-sm rounded-full font-label text-label-md transition-colors ${active ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface shadow-sm hover:bg-surface-variant'}`}>{label}</button>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-md text-on-surface">{label}</span>{children}</label>;
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center gap-gutter-sm font-body text-body-md text-on-surface">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5 accent-primary" />
      {label}
    </label>
  );
}

const inputCls = 'w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none disabled:opacity-50';
const hintCls = 'font-body text-label-sm text-on-surface-variant';
const linkCls = 'shrink-0 font-label text-label-md text-primary hover:underline disabled:opacity-60';
const primaryCls = 'w-full px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60';
const secondaryCls = 'w-full px-gutter-lg py-gutter-sm rounded-full border border-outline-variant text-primary font-label text-label-md hover:bg-primary-container disabled:opacity-60';
