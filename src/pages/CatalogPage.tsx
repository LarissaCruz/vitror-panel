import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type UploadedFile } from '../lib/api';
import CityListField from '../components/CityListField';
import SectionFields from '../components/SectionFields';
import { extrasSummary, listingSection, toExtraValues, type ExtraValues, type StoreSection } from '../lib/storeSections';
import InfiniteScrollFooter from '../components/InfiniteScrollFooter';
import { formatCity, parseCity } from '../lib/locations';
import { formatBRL, listingsApi, statusLabel, statusTone } from '../lib/services';
import { relationId, useAccess } from '../lib/access';
import { useCampaignOptions } from '../lib/useCampaignOptions';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { usePaginatedQuery } from '../lib/usePaginatedQuery';
import { useDataChanged } from '../lib/dataEvents';
import { useVehicleOptions } from '../lib/useVehicleOptions';
import type { Listing, ListingSummary, Media } from '../lib/types';

const listingKey = (item: Listing) => String(item.documentId ?? item.id);

export default function CatalogPage() {
  const [summary, setSummary] = useState<ListingSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [editForm, setEditForm] = useState(emptyEdit);
  const [editBusy, setEditBusy] = useState(false);
  const [editPhotos, setEditPhotos] = useState<Media[]>([]);
  const [editNewPhotos, setEditNewPhotos] = useState<{ file: File; url: string }[]>([]);
  const editPhotoInput = useRef<HTMLInputElement>(null);
  const [editExtras, setEditExtras] = useState<ExtraValues>({});
  const { sellersOf, sectionByKey, can } = useAccess();
  const editSection = editing ? sectionByKey(listingSection(editing)) : undefined;
  const sellers = sellersOf(relationId(editing?.store));
  const campaigns = useCampaignOptions({ enabled: !!editing });
  const { brands: vehicleBrands, models: vehicleModels, brandsLoading, modelsLoading } = useVehicleOptions(editForm.kind === 'moto' ? 'moto' : 'car', editForm.brand, editForm.model);
  const setEdit = (k: string, v: string) => setEditForm((f) => ({ ...f, [k]: v }));

  // Filtro, busca e ordenação são resolvidos no Strapi, que já restringe às lojas do usuário.
  const debouncedSearch = useDebouncedValue(search.trim());
  const list = usePaginatedQuery<Listing>(
    JSON.stringify({ status, search: debouncedSearch }),
    (page) => listingsApi.list({ page, status: status || undefined, search: debouncedSearch || undefined }),
    listingKey,
  );
  const items = list.items;

  const loadSummary = useCallback(
    () => listingsApi.summary().then(setSummary).catch(() => undefined),
    [],
  );
  useEffect(() => { void loadSummary(); }, [loadSummary]);
  useDataChanged(() => { void list.refresh(); void loadSummary(); });

  const counts = {
    all: summary?.total ?? 0,
    published: summary?.published ?? 0,
    paused: summary?.paused ?? 0,
    sold: summary?.sold ?? 0,
  };

  /** Reflete a alteração na lista já carregada, sem voltar ao início da rolagem. */
  function syncItem(item: Listing, patch: Partial<Listing>) {
    if (status && patch.status && patch.status !== status) list.removeItem(listingKey(item));
    else list.updateItem(listingKey(item), patch);
    void loadSummary();
  }

  async function setItemStatus(item: Listing, next: Listing['status']) {
    try { setError(null); setBusyId(String(item.id)); await listingsApi.update(item.documentId ?? item.id, { status: next }); syncItem(item, { status: next }); }
    catch (e: any) { setError(e?.message || 'Não foi possível atualizar o anúncio.'); }
    finally { setBusyId(null); }
  }

  async function remove(item: Listing) {
    if (!confirm(`Excluir o anúncio "${item.title}"?`)) return;
    try { setError(null); setBusyId(String(item.id)); await listingsApi.remove(item.documentId ?? item.id); list.removeItem(listingKey(item)); void loadSummary(); }
    catch (e: any) { setError(e?.message || 'Não foi possível excluir o anúncio.'); }
    finally { setBusyId(null); }
  }

  async function removeAll() {
    if (!counts.all) return;
    const confirmed = confirm(`Excluir TODOS os ${counts.all} anúncio(s) do catálogo?\n\nEsses anúncios serão removidos permanentemente da base de dados e não poderão ser recuperados.`);
    if (!confirmed) return;
    try {
      setDeletingAll(true);
      setError(null);
      const res = await listingsApi.removeAll();
      await Promise.all([list.refresh(), loadSummary()]);
      if (!res?.data?.deleted) setError('Nenhum anúncio foi excluído.');
    } catch (e: any) {
      setError(e?.message || 'Não foi possível excluir todos os anúncios.');
    } finally {
      setDeletingAll(false);
    }
  }

  function clearNewPhotos() {
    for (const photo of editNewPhotos) URL.revokeObjectURL(photo.url);
    setEditNewPhotos([]);
  }

  function closeEdit() {
    clearNewPhotos();
    setEditing(null);
  }

  function addEditPhotos(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files)
      .filter((file) => file.type.startsWith('image/'))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    if (incoming.length) setEditNewPhotos((prev) => [...prev, ...incoming]);
  }

  function removeNewPhoto(index: number) {
    setEditNewPhotos((prev) => {
      URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
  }

  // A lista traz só as colunas da tabela; fotos, descrição e vínculos vêm ao abrir a edição.
  async function openEdit(item: Listing) {
    try { setError(null); setBusyId(String(item.id)); startEdit((await listingsApi.get(item.documentId ?? item.id)).data); }
    catch (e: any) { setError(e?.message || 'Não foi possível abrir o anúncio para edição.'); }
    finally { setBusyId(null); }
  }

  function startEdit(item: Listing) {
    clearNewPhotos();
    const location = parseCity(item.city);
    setEditing(item);
    setEditExtras(toExtraValues(item.extras));
    setEditPhotos(Array.isArray(item.photos) ? item.photos.filter(Boolean) as Media[] : item.photos ? [item.photos] : []);
    setEditForm({
      title: item.title || '',
      price: item.price !== undefined && item.price !== null ? String(item.price) : '',
      city: location.city,
      uf: location.uf,
      cities: (item.cities || []).filter((cityName) => cityName.toLowerCase() !== item.city.toLowerCase()),
      status: item.status || 'published',
      seller: item.seller?.id !== undefined ? String(item.seller.id) : '',
      campaign: item.campaign?.id !== undefined ? String(item.campaign.id) : '',
      description: item.description || '',
      kind: item.kind,
      brand: item.vehicle?.brand || '',
      model: item.vehicle?.model || '',
      year: item.vehicle?.year !== undefined ? String(item.vehicle.year) : '',
      mileageKm: item.vehicle?.mileageKm !== undefined ? String(item.vehicle.mileageKm) : '',
      fuel: item.vehicle?.fuel || '',
      transmission: item.vehicle?.transmission || '',
      bodyType: item.vehicle?.bodyType || '',
      condition: item.vehicle?.condition || '',
      transaction: item.land?.transaction || '',
      areaM2: item.land?.areaM2 !== undefined ? String(item.land.areaM2) : '',
      zoning: item.land?.zoning || '',
      topography: item.land?.topography || '',
    });
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setEditBusy(true); setError(null);
    try {
      const uploadedIds: number[] = [];
      if (editNewPhotos.length) {
        const uploaded = await api.upload<UploadedFile[]>(editNewPhotos.map((p) => p.file));
        uploadedIds.push(...uploaded.map((u) => u.id));
      }
      const existingIds = editPhotos
        .map((photo) => photo?.id)
        .filter((id): id is number => typeof id === 'number');

      const payload: any = {
        title: editForm.title,
        price: Number(editForm.price || 0),
        city: formatCity(editForm.city, editForm.uf),
        cities: [formatCity(editForm.city, editForm.uf), ...editForm.cities],
        status: editForm.status,
        campaign: editForm.campaign ? Number(editForm.campaign) : null,
        photos: [...existingIds, ...uploadedIds],
        description: editForm.description || undefined,
      };
      // Só envia o vendedor quando ele muda, para uma edição comum nunca desfazer o vínculo.
      const currentSeller = editing.seller?.id !== undefined ? String(editing.seller.id) : '';
      if (editForm.seller !== currentSeller) payload.seller = editForm.seller ? Number(editForm.seller) : null;
      if (editSection?.fields.length) payload.extras = editExtras;
      if (editing.kind === 'item') {
        // Só os campos da seção, já incluídos em `extras`.
      } else if (editing.kind === 'land') {
        payload.land = {
          transaction: editForm.transaction || undefined,
          areaM2: editForm.areaM2 ? Number(editForm.areaM2) : undefined,
          zoning: editForm.zoning || undefined,
          topography: editForm.topography || undefined,
        };
      } else {
        payload.kind = editForm.kind;
        payload.vehicle = {
          brand: editForm.brand || undefined,
          model: editForm.model || undefined,
          year: editForm.year ? Number(editForm.year) : undefined,
          mileageKm: editForm.mileageKm ? Number(editForm.mileageKm) : undefined,
          fuel: editForm.fuel || undefined,
          transmission: editForm.transmission || undefined,
          bodyType: editForm.kind === 'moto' ? 'Moto' : editForm.bodyType || undefined,
          condition: editForm.condition || undefined,
        };
      }
      await listingsApi.update(editing.documentId ?? editing.id, payload);
      syncItem(editing, {
        kind: payload.kind ?? editing.kind,
        title: payload.title,
        price: payload.price,
        city: payload.city,
        cities: payload.cities,
        status: payload.status,
        ...(payload.extras ? { extras: payload.extras } : {}),
        ...(editing.kind === 'item' ? {} : editing.kind === 'land'
          ? { land: { ...editing.land, ...payload.land } }
          : { vehicle: { ...editing.vehicle, ...payload.vehicle } }),
      });
      closeEdit();
    } catch (e: any) { setError(e?.message || 'Não foi possível editar o anúncio.'); }
    finally { setEditBusy(false); }
  }

  function renderActions(item: Listing) {
    const busy = busyId === String(item.id);
    return (
      <>
        <ActionBtn disabled={busy} onClick={() => openEdit(item)} label="Editar" />
        {item.status !== 'published' && <ActionBtn disabled={busy} onClick={() => setItemStatus(item, 'published')} label="Publicar" />}
        {item.status !== 'paused' && <ActionBtn disabled={busy} onClick={() => setItemStatus(item, 'paused')} label="Pausar" muted />}
        {item.status !== 'sold' && <ActionBtn disabled={busy} onClick={() => setItemStatus(item, 'sold')} label="Vendido" muted />}
        {item.status === 'published' && can('campaigns') && (
          <Link to={`/instagram?anuncio=${item.documentId ?? item.id}`} className="px-gutter-sm py-gutter-xs rounded-DEFAULT font-label text-label-md text-primary hover:bg-primary-container">Instagram</Link>
        )}
        <ActionBtn disabled={busy} onClick={() => remove(item)} label="Excluir" danger />
      </>
    );
  }

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl flex flex-col gap-gutter-lg">
      {(error || list.error) && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error || list.error}</div>}

      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm flex-wrap" aria-label="Status dos anúncios">
          <FilterBtn active={status===''} onClick={() => setStatus('')} label={`Todos (${counts.all})`} />
          <FilterBtn active={status==='published'} onClick={() => setStatus('published')} label={`Publicados (${counts.published})`} />
          <FilterBtn active={status==='paused'} onClick={() => setStatus('paused')} label={`Pausados (${counts.paused})`} />
          <FilterBtn active={status==='sold'} onClick={() => setStatus('sold')} label={`Vendidos (${counts.sold})`} />
        </div>

        <div className="w-full sm:w-auto flex flex-wrap items-center gap-gutter-sm">
          <form role="search" className="w-full sm:w-80 flex items-center bg-surface border border-outline-variant rounded-full px-gutter-md py-gutter-xs gap-gutter-sm focus-within:border-primary"
            onSubmit={(e) => { e.preventDefault(); }}>
            <span className="material-symbols-outlined text-on-surface-variant text-title-md shrink-0" aria-hidden="true">search</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} type="search" aria-label="Buscar no catálogo" placeholder="Buscar título..." className="w-full border-0 bg-transparent p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none" />
          </form>
          {counts.all > 0 && (
            <button
              type="button"
              onClick={removeAll}
              disabled={deletingAll}
              className="px-gutter-md py-gutter-sm rounded-full border border-error text-error font-label text-label-md whitespace-nowrap hover:bg-error-container disabled:opacity-50"
            >
              {deletingAll ? 'Excluindo...' : 'Excluir todos'}
            </button>
          )}
          <Link to="/anuncios/novo" className="px-gutter-md py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md whitespace-nowrap">Novo anúncio</Link>
        </div>
      </section>

      <section aria-label="Lista de anúncios" className="bg-surface rounded-xl shadow-sm overflow-hidden">
        {list.loading || (items.length === 0 && list.hasMore) ? <div className="p-gutter-xl font-body text-body-sm text-on-surface-variant">Carregando anúncios...</div>
          : items.length === 0 ? <div className="p-gutter-xl flex flex-col gap-gutter-md items-start">
              <p className="font-body text-body-sm text-on-surface-variant">Nenhum anúncio encontrado. Cadastre o primeiro para aparecer aqui.</p>
              {/* <div className="flex gap-gutter-sm flex-wrap">
                <Link to="/anuncios/novo" className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md">Cadastrar veículo</Link>
                <Link to="/anuncios/novo-terreno" className="px-gutter-md py-gutter-xs rounded-full bg-surface border border-outline-variant text-primary font-label text-label-md">Cadastrar terreno</Link>
              </div> */}
            </div>
          : <>
          {/* Celular e telas estreitas: cartões, sem precisar arrastar para o lado. */}
          <ul className="xl:hidden divide-y divide-outline-variant">
            {items.map((item) => (
              <li key={String(item.id)} className="p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <p className="font-label text-label-lg text-on-surface min-w-0 break-words">{item.title}</p>
                  <span className={`shrink-0 px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${statusTone(item.status)}`}>{statusLabel(item.status)}</span>
                </div>
                <p className="font-label text-label-lg text-primary tabular-nums">{formatBRL(item.price)}</p>
                <p className="font-label text-label-sm text-on-surface-variant break-words">{cardDetails(item, sectionByKey(listingSection(item)))}</p>
                <div className="flex flex-wrap gap-gutter-xs -mx-gutter-sm">{renderActions(item)}</div>
              </li>
            ))}
          </ul>
          <div className="hidden xl:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead>
                <tr className="border-b border-outline-variant bg-background">
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">Anúncio</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">Tipo</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">Loja</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">Preço</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">Status</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">Cidade</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {items.map((item) => (
                  <tr key={String(item.id)} className="hover:bg-background transition-colors">
                    <td className="px-gutter-lg py-gutter-md">
                      <div>
                        <p className="font-label text-label-lg text-on-surface">{item.title}</p>
                        <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                          {item.vehicle?.year ? `${item.vehicle.year}` : ''} {item.vehicle?.mileageKm ? `• ${item.vehicle.mileageKm} km` : ''} {item.land?.transaction ? `• ${item.land.transaction}` : ''} {item.land?.areaM2 ? `• ${item.land.areaM2} m²` : ''} {extrasSummary(sectionByKey(listingSection(item)), item.extras).join(' • ')} {item.id ? `• #${item.id}` : ''}
                        </p>
                      </div>
                    </td>
                    <td className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface">{kindLabel(item, sectionByKey(listingSection(item)))}</td>
                    <td className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface">{item.store && typeof item.store === 'object' && 'name' in item.store ? (item.store as any).name : '-'}</td>
                    <td className="px-gutter-lg py-gutter-md font-label text-label-lg text-primary tabular-nums">{formatBRL(item.price)}</td>
                    <td className="px-gutter-lg py-gutter-md"><span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${statusTone(item.status)}`}>{statusLabel(item.status)}</span></td>
                    <td className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface-variant">{item.cities?.length ? item.cities.join(' · ') : item.city}</td>
                    <td className="px-gutter-lg py-gutter-md text-right">
                      <div className="inline-flex items-center gap-gutter-xs flex-wrap justify-end">
                        {renderActions(item)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>}
        <InfiniteScrollFooter list={list} />
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="edit-listing-title" onClick={() => { if (!editBusy) closeEdit(); }}>
          <form onSubmit={saveEdit} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface rounded-xl shadow-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <h2 id="edit-listing-title" className="font-title text-title-md text-on-surface">Editar anúncio</h2>
                <p className="font-label text-label-sm text-on-surface-variant">{editing.title}</p>
              </div>
              <button type="button" onClick={closeEdit} disabled={editBusy} aria-label="Fechar edição" className="text-on-surface-variant hover:text-primary p-gutter-xs">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <Field label="Título *"><input required value={editForm.title} onChange={(e) => setEdit('title', e.target.value)} className={inputCls} /></Field>
              <Field label="Preço (R$) *"><input required type="number" min="0" step="0.01" value={editForm.price} onChange={(e) => setEdit('price', e.target.value)} className={inputCls} /></Field>
              <CityListField
                city={editForm.city}
                uf={editForm.uf}
                extras={editForm.cities}
                onChange={({ city, uf }) => setEditForm((f) => ({ ...f, city, uf }))}
                onExtrasChange={(cities) => setEditForm((f) => ({ ...f, cities }))}
              />
              <Field label="Status">
                <select value={editForm.status} onChange={(e) => setEdit('status', e.target.value)} className={inputCls}>
                  <option value="published">Publicado</option>
                  <option value="paused">Pausado</option>
                  <option value="sold">Vendido</option>
                </select>
              </Field>
              <Field label="Vendedor responsável">
                <select value={editForm.seller} onChange={(e) => setEdit('seller', e.target.value)} className={inputCls}>
                  <option value="">Sem vendedor (atendimento geral)</option>
                  {editing.seller && !sellers.some((s) => s.id === Number(editing.seller?.id)) && (
                    <option value={String(editing.seller.id)}>{sellerLabel({ ...editing.seller, id: Number(editing.seller.id) })}</option>
                  )}
                  {sellers.map((s) => <option key={String(s.id)} value={String(s.id)}>{sellerLabel(s)}</option>)}
                </select>
              </Field>
              <Field label="Campanha vinculada (opcional)">
                <select value={editForm.campaign} onChange={(e) => setEdit('campaign', e.target.value)} className={inputCls}>
                  <option value="">Sem campanha</option>
                  {campaigns.map((c) => <option key={String(c.id)} value={String(c.id)}>{c.name}</option>)}
                </select>
              </Field>
              <div className="md:col-span-2"><Field label="Descrição"><textarea rows={3} value={editForm.description} onChange={(e) => setEdit('description', e.target.value)} className={inputCls} /></Field></div>

              <div className="md:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Imagens do anúncio</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                  {editPhotos.map((photo, index) => photo && (
                    <div key={`existing-${photo.id ?? index}`} className="relative aspect-[4/3] rounded-md overflow-hidden border border-outline-variant bg-surface-variant">
                      {mediaThumb(photo)
                        ? <img src={mediaThumb(photo)} alt={`Imagem ${index + 1}`} className="w-full h-full object-cover" />
                        : <span className="w-full h-full flex items-center justify-center text-on-surface-variant"><span className="material-symbols-outlined" aria-hidden="true">image</span></span>}
                      {index === 0 && <span className="absolute bottom-1.5 left-1.5 px-gutter-xs py-0.5 rounded-sm bg-surface text-primary border border-outline-variant font-label text-label-sm">Capa</span>}
                      <button type="button" onClick={() => setEditPhotos((prev) => prev.filter((_, i) => i !== index))} aria-label={`Remover imagem ${index + 1}`} className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-surface/90 text-error border border-outline-variant flex items-center justify-center hover:bg-error-container">
                        <span className="material-symbols-outlined text-label-md" aria-hidden="true">close</span>
                      </button>
                    </div>
                  ))}
                  {editNewPhotos.map((photo, index) => (
                    <div key={photo.url} className="relative aspect-[4/3] rounded-md overflow-hidden border-2 border-primary">
                      <img src={photo.url} alt={`Nova imagem ${index + 1}`} className="w-full h-full object-cover" />
                      <span className="absolute bottom-1.5 left-1.5 px-gutter-xs py-0.5 rounded-sm bg-primary text-on-primary font-label text-label-sm">Nova</span>
                      <button type="button" onClick={() => removeNewPhoto(index)} aria-label={`Remover nova imagem ${index + 1}`} className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-surface/90 text-error border border-outline-variant flex items-center justify-center hover:bg-error-container">
                        <span className="material-symbols-outlined text-label-md" aria-hidden="true">close</span>
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => editPhotoInput.current?.click()} className="aspect-[4/3] rounded-md border-2 border-dashed border-outline-variant bg-background flex flex-col items-center justify-center gap-gutter-xs text-primary hover:bg-primary-container transition-colors">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">add_a_photo</span>
                    <span className="font-label text-label-sm">Adicionar foto</span>
                  </button>
                </div>
                <input ref={editPhotoInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addEditPhotos(e.target.files); e.target.value = ''; }} />
                <span className="font-label text-label-sm text-on-surface-variant">A primeira imagem é usada como capa. As novas fotos são enviadas ao salvar.</span>
              </div>

              <SectionFields section={editSection} values={editExtras} onChange={setEditExtras} />
              {editing.kind === 'item' ? null : editing.kind === 'land' ? (
                <>
                  <Field label="Venda ou aluguel *">
                    <select required value={editForm.transaction} onChange={(e) => setEdit('transaction', e.target.value)} className={inputCls}>
                      <option value="">Selecione</option>
                      <option>Venda</option><option>Aluguel</option>
                    </select>
                  </Field>
                  <Field label="Área total (m²)"><input type="number" min="0" value={editForm.areaM2} onChange={(e) => setEdit('areaM2', e.target.value)} className={inputCls} /></Field>
                  <Field label="Zoneamento / finalidade">
                    <select value={editForm.zoning} onChange={(e) => setEdit('zoning', e.target.value)} className={inputCls}>
                      <option value="">Não informado</option>
                      <option>Residencial</option><option>Comercial</option><option>Rural / Chácara</option><option>Industrial</option><option>Misto</option>
                    </select>
                  </Field>
                  <Field label="Topografia">
                    <select value={editForm.topography} onChange={(e) => setEdit('topography', e.target.value)} className={inputCls}>
                      <option value="">Não informado</option>
                      <option>Plano</option><option>Aclive</option><option>Declive</option><option>Irregular</option>
                    </select>
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Tipo *">
                    <select value={editForm.kind} onChange={(e) => setEditForm(f => ({ ...f, kind: e.target.value, bodyType: '', brand: '', model: '' }))} className={inputCls}>
                      <option value="car">Carro</option>
                      <option value="moto">Moto</option>
                    </select>
                  </Field>
                  <Field label="Marca">
                    <select value={editForm.brand} onChange={(e) => setEditForm(f => ({ ...f, brand: e.target.value, model: '' }))} disabled={brandsLoading} className={`${inputCls} disabled:opacity-60`}>
                      <option value="">{brandsLoading ? 'Carregando marcas...' : 'Selecione a marca'}</option>
                      {vehicleBrands.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </Field>
                  <Field label="Modelo">
                    <select value={editForm.model} onChange={(e) => setEdit('model', e.target.value)} disabled={!editForm.brand || modelsLoading} className={`${inputCls} disabled:opacity-60`}>
                      <option value="">{!editForm.brand ? 'Escolha a marca primeiro' : modelsLoading ? 'Carregando modelos...' : 'Selecione o modelo'}</option>
                      {vehicleModels.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </Field>
                  <Field label="Ano"><input type="number" value={editForm.year} onChange={(e) => setEdit('year', e.target.value)} className={inputCls} /></Field>
                  <Field label="Quilometragem (km)"><input type="number" min="0" value={editForm.mileageKm} onChange={(e) => setEdit('mileageKm', e.target.value)} className={inputCls} /></Field>
                  <Field label="Combustível">
                    <select value={editForm.fuel} onChange={(e) => setEdit('fuel', e.target.value)} className={inputCls}>
                      <option value="">Não informado</option>
                      <option>Flex</option><option>Gasolina</option><option>Híbrido</option><option>Diesel</option><option>Etanol</option><option>Elétrico</option>
                    </select>
                  </Field>
                  <Field label="Câmbio">
                    <select value={editForm.transmission} onChange={(e) => setEdit('transmission', e.target.value)} className={inputCls}>
                      <option value="">Não informado</option>
                      <option>Automático</option><option>Manual</option><option>CVT</option><option>Automatizado</option>
                    </select>
                  </Field>
                  {editForm.kind !== 'moto' && (
                    <Field label="Carroceria">
                      <select value={editForm.bodyType} onChange={(e) => setEdit('bodyType', e.target.value)} className={inputCls}>
                        <option value="">Não informado</option>
                        <option>Hatch</option><option>Sedan</option><option>SUV</option><option>Picape</option><option>Van</option>
                      </select>
                    </Field>
                  )}
                  <Field label="Condição">
                    <select value={editForm.condition} onChange={(e) => setEdit('condition', e.target.value)} className={inputCls}>
                      <option value="">Não informado</option>
                      <option>Novo</option><option>Seminovo</option><option>Seminovo / Usado</option>
                    </select>
                  </Field>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-gutter-sm">
              <button type="button" onClick={closeEdit} disabled={editBusy} className="px-gutter-lg py-gutter-sm rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-variant disabled:opacity-60">Cancelar</button>
              <button type="submit" disabled={editBusy} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">{editBusy ? 'Salvando...' : 'Salvar alterações'}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function FilterBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return <button type="button" onClick={onClick} className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md tabular-nums transition-colors ${active ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface shadow-sm hover:bg-surface-variant'}`}>{label}</button>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-md text-on-surface">{label}</span>{children}</label>;
}
function ActionBtn({ onClick, label, muted, danger, disabled }: { onClick: () => void; label: string; muted?: boolean; danger?: boolean; disabled?: boolean }) {
  const cls = danger ? 'text-error hover:bg-error-container' : muted ? 'text-on-surface-variant hover:bg-surface-variant' : 'text-primary hover:bg-primary-container';
  return <button type="button" disabled={disabled} onClick={onClick} className={`px-gutter-sm py-gutter-xs rounded-DEFAULT font-label text-label-md disabled:opacity-50 ${cls}`}>{label}</button>;
}
function cardDetails(item: Listing, section?: StoreSection) {
  const store = item.store && typeof item.store === 'object' && 'name' in item.store ? (item.store as any).name : '';
  return [
    kindLabel(item, section),
    ...extrasSummary(section, item.extras),
    item.land?.transaction,
    item.vehicle?.year,
    item.vehicle?.mileageKm ? `${item.vehicle.mileageKm} km` : '',
    item.land?.areaM2 ? `${item.land.areaM2} m²` : '',
    store,
    item.cities?.length ? item.cities.join(', ') : item.city,
    item.id ? `#${item.id}` : '',
  ].filter(Boolean).join(' • ');
}
function kindLabel(item: Listing, section?: StoreSection) { return ({ car: 'Carro', moto: 'Moto', land: 'Imóvel' } as Record<string,string>)[item.kind] || section?.name || item.section || '-'; }
function sellerLabel(seller: { id: number; name?: string; username?: string; email?: string }) {
  return seller.name || seller.username || seller.email || `Usuário #${seller.id}`;
}

const emptyEdit = {
  title: '', price: '', city: '', uf: '', cities: [] as string[], status: 'published', seller: '', campaign: '', description: '',
  kind: '', brand: '', model: '', year: '', mileageKm: '', fuel: '', transmission: '', bodyType: '', condition: '',
  transaction: '', areaM2: '', zoning: '', topography: '',
};
function mediaThumb(media: Media): string | undefined {
  if (!media) return undefined;
  const raw = media.formats?.thumbnail?.url || media.formats?.small?.url || media.url;
  if (!raw) return undefined;
  return /^https?:\/\//.test(raw) ? raw : api.base + raw;
}
const inputCls = "w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none";
