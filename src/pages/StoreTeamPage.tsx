import { useEffect, useRef, useState } from 'react';
import { api, createSeller, type Seller, type UploadedFile } from '../lib/api';
import CityUfFields from '../components/CityUfFields';
import { formatCity, parseCity } from '../lib/locations';
import { instagramApi, storesApi } from '../lib/services';
import { storeSellerEntries, storeSellerIds, useAccess } from '../lib/access';
import { getUser } from '../lib/auth';
import type { InstagramStatus, Store } from '../lib/types';

type Media = { id?: number; url?: string } | null;

const empty = { name: '', category: 'vehicles', subtitle: '', description: '', city: 'Eunápolis', uf: 'BA', address: '', whatsapp: '', creci: '', active: true, verified: false, official: false };
const emptySeller = { username: '', email: '', password: '' };

function mediaUrl(url?: string) {
  if (!url) return undefined;
  return /^https?:\/\//i.test(url) ? url : api.base + url;
}

function releasePreview(url: string | null) {
  if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
}

export default function StoreTeamPage() {
  const { stores, sections, sectionByKey, loading, reload, error: accessError, ownedStoreIds, isStoreOwner } = useAccess();
  const me = getUser();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | string | null>(null);
  const [form, setForm] = useState(empty);
  const [avatar, setAvatar] = useState<Media>(null);
  const [cover, setCover] = useState<Media>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [sellerIds, setSellerIds] = useState<number[]>([]);
  const [pendingSellers, setPendingSellers] = useState<Seller[]>([]);
  const [newSeller, setNewSeller] = useState(emptySeller);
  const [creatingSeller, setCreatingSeller] = useState(false);
  const [creatingSellerError, setCreatingSellerError] = useState<string | null>(null);
  const [instagram, setInstagram] = useState<InstagramStatus | null>(null);
  const [instagramBusy, setInstagramBusy] = useState(false);
  const [instagramError, setInstagramError] = useState<string | null>(null);
  const isOwner = ownedStoreIds.length > 0;
  const canManageTeam = selectedId ? isStoreOwner(selectedId) : isOwner;

  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  function resetForm() {
    releasePreview(avatarPreview); releasePreview(coverPreview);
    setForm(empty);
    setAvatar(null); setCover(null);
    setAvatarFile(null); setCoverFile(null);
    setAvatarPreview(null); setCoverPreview(null);
    setSellerIds([]);
    setPendingSellers([]);
  }

  function fill(s: Store) {
    releasePreview(avatarPreview); releasePreview(coverPreview);
    const location = parseCity(s.city);
    setForm({ name: s.name || '', category: s.category || 'vehicles', subtitle: s.subtitle || '', description: s.description || '', city: location.city, uf: location.uf, address: s.address || '', whatsapp: s.whatsapp || '', creci: s.creci || '', active: s.active !== false, verified: !!s.verified, official: !!s.official });
    setAvatar(s.avatar || null);
    setCover(s.cover || null);
    setAvatarFile(null); setCoverFile(null);
    setAvatarPreview(null); setCoverPreview(null);
    setSellerIds(storeSellerIds(s));
    setPendingSellers([]);
  }

  useEffect(() => {
    const target = stores.find((s) => String(s.id) === String(selectedId)) || stores[0];
    if (target) { setSelectedId(target.id); fill(target); }
    else { setSelectedId(null); resetForm(); }
  }, [stores]);

  useEffect(() => {
    if (!selectedId || !canManageTeam) { setInstagram(null); return; }
    let alive = true;
    setInstagramError(null);
    instagramApi.status(selectedId)
      .then((res) => { if (alive) setInstagram(res.data); })
      .catch(() => { if (alive) setInstagram(null); });
    return () => { alive = false; };
  }, [selectedId, canManageTeam]);

  async function connectInstagram() {
    if (!selectedId) return;
    setInstagramBusy(true);
    setInstagramError(null);
    try {
      const res = await instagramApi.connectUrl(selectedId);
      window.location.href = res.data.url;
    } catch (e: any) {
      setInstagramError(e?.message || 'Não foi possível iniciar a conexão com o Instagram.');
      setInstagramBusy(false);
    }
  }

  async function disconnectInstagram() {
    if (!selectedId) return;
    if (!confirm('Desconectar o Instagram desta loja?')) return;
    setInstagramBusy(true);
    setInstagramError(null);
    try {
      await instagramApi.disconnect(selectedId);
      setInstagram({ connected: false, accounts: [] });
    } catch (e: any) {
      setInstagramError(e?.message || 'Não foi possível desconectar o Instagram.');
    } finally {
      setInstagramBusy(false);
    }
  }

  function pickImage(kind: 'avatar' | 'cover', file: File | null) {
    if (!file) return;
    if (kind === 'avatar') {
      releasePreview(avatarPreview);
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    } else {
      releasePreview(coverPreview);
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  }

  function clearImage(kind: 'avatar' | 'cover') {
    if (kind === 'avatar') {
      releasePreview(avatarPreview);
      setAvatar(null); setAvatarFile(null); setAvatarPreview(null);
      if (avatarInput.current) avatarInput.current.value = '';
    } else {
      releasePreview(coverPreview);
      setCover(null); setCoverFile(null); setCoverPreview(null);
      if (coverInput.current) coverInput.current.value = '';
    }
  }

  function toggleSeller(id: number) {
    setSellerIds((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError(null); setNotice(null);
    try {
      let avatarId = avatar?.id;
      let coverId = cover?.id;
      if (avatarFile) { const up = await api.upload<UploadedFile[]>([avatarFile]); avatarId = up[0].id; }
      if (coverFile) { const up = await api.upload<UploadedFile[]>([coverFile]); coverId = up[0].id; }

      const { uf, ...storeFields } = form;
      // O próprio usuário logado sempre permanece vinculado à loja que edita,
      // evitando que ele perca o acesso por engano.
      const idsToSave = me && !sellerIds.includes(me.id) ? [...sellerIds, me.id] : sellerIds;
      const payload: any = { ...storeFields, city: formatCity(form.city, uf), sellers: idsToSave };
      payload.avatar = avatarId ?? null;
      payload.cover = coverId ?? null;
      if (!payload.creci) delete payload.creci;

      if (selectedId) {
        const selectedStore = stores.find((s) => String(s.id) === String(selectedId));
        // Sem a equipe atual (backend antigo), enviar a lista desvincularia os funcionários.
        if (!selectedStore?.sellers) {
          if (pendingSellers.length) throw new Error('Não foi possível carregar a equipe atual da loja. Vincule o vendedor pela tela Equipe.');
          delete payload.sellers;
        }
        await storesApi.update(selectedStore?.documentId ?? selectedId, payload);
        setNotice('Loja atualizada com sucesso.');
        await reload();
      } else {
        const res = await storesApi.create(payload);
        setNotice('Loja cadastrada com sucesso.');
        setSelectedId(res.data.id);
        await reload();
      }
    } catch (e: any) { setError(e?.message || 'Falha ao salvar loja.'); }
    finally { setSaving(false); }
  }

  async function remove() {
    if (!selectedId) return;
    if (!confirm('Excluir esta loja?')) return;
    const selectedStore = stores.find((s) => String(s.id) === String(selectedId));
    try { await storesApi.remove(selectedStore?.documentId ?? selectedId); setNotice('Loja excluída.'); setSelectedId(null); resetForm(); await reload(); }
    catch (e: any) { setError(e?.message || 'Falha ao excluir loja.'); }
  }

  async function addSeller(e: React.FormEvent) {
    e.preventDefault();
    setCreatingSeller(true); setCreatingSellerError(null); setNotice(null);
    try {
      const created = await createSeller({
        username: newSeller.username,
        email: newSeller.email,
        password: newSeller.password,
      });
      if (created?.id) {
        setPendingSellers((list) => list.some((s) => Number(s.id) === Number(created.id)) ? list : [...list, created]);
        setSellerIds((ids) => ids.includes(Number(created.id)) ? ids : [...ids, Number(created.id)]);
      }
      setNewSeller(emptySeller);
      setNotice('Vendedor cadastrado. Salve a loja para vincular o vendedor a vitrine.');
    } catch (e: any) {
      setCreatingSellerError(e?.message || 'Falha ao cadastrar vendedor. Verifique a permissão de criação em /api/users.');
    } finally { setCreatingSeller(false); }
  }

  const avatarSrc = avatarPreview || mediaUrl(avatar?.url);
  const coverSrc = coverPreview || mediaUrl(cover?.url);
  const selectedStore = stores.find((s) => String(s.id) === String(selectedId)) || null;
  const linkedMembers = selectedStore ? storeSellerEntries(selectedStore) : [];
  const pendingIds = new Set(pendingSellers.map((s) => Number(s.id)));
  const teamMembers = [
    ...linkedMembers,
    ...pendingSellers
      .filter((s) => !linkedMembers.some((m) => m.id === Number(s.id)))
      .map((s) => ({ id: Number(s.id), name: s.name, username: s.username, email: s.email })),
  ];

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg sm:gap-gutter-xl items-start">
      <div className="xl:col-span-2 flex flex-col gap-gutter-lg">
        {accessError && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{accessError}</div>}
        {error && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error}</div>}
        {notice && <div className="rounded-lg border border-success/20 bg-success-container px-4 py-3 text-on-success-container font-body text-body-sm">{notice}</div>}

        <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md flex-wrap">
            <h2 className="font-title text-title-md text-on-surface">Loja / Vitrine</h2>
            {(isOwner || stores.length === 0) && (
              <button type="button" onClick={() => { setSelectedId(null); resetForm(); }} className="px-gutter-md py-gutter-xs rounded-full bg-primary-container text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors">Nova loja</button>
            )}
          </div>

          {loading ? <p className="font-body text-body-sm text-on-surface-variant">Carregando lojas...</p>
            : stores.length === 0 ? <p className="font-body text-body-sm text-on-surface-variant">Nenhuma loja cadastrada ainda. Preencha o formulário abaixo para criar a primeira.</p>
            : <div className="flex flex-wrap gap-gutter-sm">
                {stores.map((s) => (
                  <button key={String(s.id)} type="button" onClick={() => { setSelectedId(s.id); fill(s); }} className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md border transition-colors ${String(selectedId) === String(s.id) ? 'bg-primary text-on-primary border-primary' : 'bg-background text-on-surface border-outline-variant hover:bg-surface-variant'}`}>
                    {s.name}
                  </button>
                ))}
              </div>}
        </section>

        <form className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md" onSubmit={submit}>
          <h2 className="font-title text-title-md text-on-surface">{selectedId ? 'Editar loja' : 'Cadastrar loja'}</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <ImageField
                label="Foto de perfil da loja"
                hint="Quadrado · JPG, PNG ou WEBP"
                src={avatarSrc}
                fallback={(form.name || 'L').slice(0, 1).toUpperCase()}
                round
                inputRef={avatarInput}
                onPick={(file) => pickImage('avatar', file)}
                onClear={() => clearImage('avatar')}
              />
              <ImageField
                label="Imagem de capa"
                hint="Proporção 16:9 · JPG, PNG ou WEBP"
                src={coverSrc}
                inputRef={coverInput}
                onPick={(file) => pickImage('cover', file)}
                onClear={() => clearImage('cover')}
              />
            </div>

            <Field label="Nome da loja *"><input required value={form.name} onChange={e => set('name', e.target.value)} className={inputCls} placeholder="Auto Center" /></Field>
            <Field label="Categoria *">
              <select value={form.category} onChange={e => set('category', e.target.value)} className={inputCls}>
                {sections.filter((section) => section.active || section.key === form.category).map((section) => <option key={section.key} value={section.key}>{section.name}{section.active ? '' : ' (desativada)'}</option>)}
              </select>
            </Field>
            <Field label="Subtítulo"><input value={form.subtitle} onChange={e => set('subtitle', e.target.value)} className={inputCls} placeholder="Concessionária multimarcas" /></Field>
            <CityUfFields city={form.city} uf={form.uf} onChange={({ city, uf }) => setForm((f) => ({ ...f, city, uf }))} />
            <Field label="WhatsApp (somente números) *"><input required value={form.whatsapp} onChange={e => set('whatsapp', e.target.value)} className={inputCls} placeholder="5573999999999" /></Field>
            {(form.category === 'land' || form.creci) && <Field label="CRECI (opcional)"><input value={form.creci} onChange={e => set('creci', e.target.value)} className={inputCls} placeholder="12345-BA" /></Field>}
            <div className="md:col-span-2"><Field label="Endereço"><input value={form.address} onChange={e => set('address', e.target.value)} className={inputCls} placeholder="Av. Porto Seguro, 1240 - Centro - Eunápolis, BA" /></Field></div>
            <div className="md:col-span-2">
              <Field label="Descrição do perfil">
                <textarea rows={4} value={form.description} onChange={e => set('description', e.target.value)} className={inputCls} placeholder="Conte a história da loja, o que ela vende, diferenciais, horário de atendimento..." />
              </Field>
            </div>
            <label className={`inline-flex items-center gap-gutter-sm font-label text-label-md ${canManageTeam ? 'text-on-surface' : 'text-on-surface-variant/60'}`}><input type="checkbox" disabled={!canManageTeam} checked={form.verified} onChange={e => set('verified', e.target.checked)} className="accent-primary" />Loja verificada</label>
            <label className={`inline-flex items-center gap-gutter-sm font-label text-label-md ${canManageTeam ? 'text-on-surface' : 'text-on-surface-variant/60'}`}><input type="checkbox" disabled={!canManageTeam} checked={form.official} onChange={e => set('official', e.target.checked)} className="accent-primary" />Loja oficial</label>
            <div className="md:col-span-2 rounded-lg border border-outline-variant bg-background px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
              <label className={`inline-flex items-center gap-gutter-sm font-label text-label-md ${canManageTeam ? 'text-on-surface' : 'text-on-surface-variant/60'}`}>
                <input
                  type="checkbox"
                  disabled={!canManageTeam}
                  checked={!form.active}
                  onChange={e => {
                    const nextActive = !e.target.checked;
                    if (!nextActive && selectedId && !confirm(`Desativar a loja "${form.name || selectedStore?.name || ''}"? A loja e o catálogo deixarão de aparecer no app mobile.`)) {
                      e.target.checked = false;
                      return;
                    }
                    set('active', nextActive);
                  }}
                  className="accent-error"
                />
                Desativar loja
              </label>
              <span className="font-label text-label-sm text-on-surface-variant">
                Quando desativada, a loja, seus anúncios e o contato do catálogo ficam ocultos no app mobile. Os dados não são excluídos e a loja pode ser reativada a qualquer momento.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm justify-between flex-wrap">
            <div>{selectedId && canManageTeam && <button type="button" onClick={remove} className="px-gutter-md py-gutter-sm rounded-full text-error font-label text-label-md hover:bg-error-container">Excluir loja</button>}</div>
            <button type="submit" disabled={saving} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">{saving ? 'Salvando...' : selectedId ? 'Salvar alterações' : 'Cadastrar loja'}</button>
          </div>
        </form>

        {selectedId && canManageTeam && (
          <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <h2 className="font-title text-title-md text-on-surface flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-primary" aria-hidden="true">photo_camera</span>
                Instagram
              </h2>
              <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${instagram?.connected ? 'bg-success-container text-on-success-container' : 'bg-surface-variant text-on-surface-variant'}`}>
                {instagram?.connected ? 'Conectado' : 'Não conectado'}
              </span>
            </div>

            <p className="font-body text-body-sm text-on-surface-variant">
              Conecte a conta profissional da loja para importar publicações e criar anúncios. A conexão é opcional e pode ser removida a qualquer momento.
            </p>

            {instagramError && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{instagramError}</div>}

            {instagram?.connected ? (
              <>
                <div className="rounded-lg bg-surface-variant px-gutter-md py-gutter-sm flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">Conta principal</span>
                  <span className="font-label text-label-lg text-on-surface">@{instagram.igUsername || instagram.igUserId}</span>
                  {instagram.accounts && instagram.accounts.length > 1 && (
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Também compartilhadas: {instagram.accounts.slice(1).map((account) => `@${account.username || account.id}`).join(', ')}
                    </span>
                  )}
                  {instagram.expiresAt && (
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Token válido até {new Date(instagram.expiresAt).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-gutter-sm justify-end flex-wrap">
                  <button type="button" onClick={disconnectInstagram} disabled={instagramBusy} className="px-gutter-md py-gutter-sm rounded-full text-error font-label text-label-md hover:bg-error-container disabled:opacity-60">
                    Desconectar
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-gutter-sm flex-wrap">
                <button type="button" onClick={connectInstagram} disabled={instagramBusy} className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity disabled:opacity-60">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">link</span>
                  {instagramBusy ? 'Abrindo…' : 'Conectar Instagram'}
                </button>
                <span className="font-label text-label-sm text-on-surface-variant">Requer conta profissional (Business ou Creator).</span>
              </div>
            )}
          </section>
        )}

        {canManageTeam && <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
            <h2 className="font-title text-title-md text-on-surface">Equipe</h2>
            <span className="font-label text-label-sm text-on-surface-variant">{sellerIds.length} vendedor(es) vinculado(s)</span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Funcionários vinculados a esta loja. Ao entrar no painel, cada um acessa somente os dados das lojas às quais está vinculado.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {teamMembers.length === 0 && (
              <p className="font-body text-body-sm text-on-surface-variant">
                Nenhum funcionário vinculado a esta loja ainda. Cadastre um novo vendedor abaixo e salve a loja para vinculá-lo.
              </p>
            )}
            {teamMembers.map((member) => {
              const id = Number(member.id);
              const checked = sellerIds.includes(id);
              return (
                <label key={String(member.id)} className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg border cursor-pointer transition-colors ${checked ? 'border-primary bg-primary-container/30' : 'border-outline-variant bg-background hover:bg-surface-variant'}`}>
                  <input type="checkbox" checked={checked} onChange={() => toggleSeller(id)} className="accent-primary" />
                  <span className="flex flex-col min-w-0">
                    <span className="flex items-center gap-gutter-xs flex-wrap">
                      <span className="font-label text-label-md text-on-surface truncate">{memberName(member)}</span>
                      {pendingIds.has(id) && <span className="px-1.5 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">Novo</span>}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant truncate">{member.email || `Usuário #${id}`}</span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="rounded-lg bg-surface-variant px-4 py-3 font-body text-label-sm text-on-surface-variant">
            Funcionários vinculados entram no painel e acessam somente os dados desta loja. As telas liberadas para cada um são definidas na guia <strong className="text-on-surface">Equipe</strong>.
          </div>

          <form onSubmit={addSeller} className="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-sm text-on-surface">Cadastrar novo vendedor</h3>
            {creatingSellerError && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{creatingSellerError}</div>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <Field label="Usuário *"><input required value={newSeller.username} onChange={e => setNewSeller(s => ({ ...s, username: e.target.value }))} className={inputCls} placeholder="maria.souza" /></Field>
              <Field label="E-mail *"><input required type="email" value={newSeller.email} onChange={e => setNewSeller(s => ({ ...s, email: e.target.value }))} className={inputCls} placeholder="maria@loja.com" /></Field>
              <Field label="Senha *"><input required type="password" minLength={6} value={newSeller.password} onChange={e => setNewSeller(s => ({ ...s, password: e.target.value }))} className={inputCls} placeholder="Mínimo 6 caracteres" /></Field>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={creatingSeller} className="px-gutter-lg py-gutter-sm rounded-full border border-primary text-primary font-label text-label-md hover:bg-primary-container disabled:opacity-60">{creatingSeller ? 'Cadastrando...' : 'Cadastrar vendedor'}</button>
            </div>
          </form>
        </section>}
      </div>

      <aside className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Prévia da vitrine</h2>
        <div className="bg-surface rounded-xl overflow-hidden shadow-sm flex flex-col">
          <div className="h-28 bg-primary/90 relative">
            {coverSrc
              ? <img src={coverSrc} alt="Capa da loja" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-end p-gutter-md"><span className="text-on-primary/80 font-label text-label-sm">Imagem de capa da loja</span></div>}
          </div>
          <div className="px-gutter-lg pb-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-end justify-between -mt-7 relative z-10">
              <div className="w-14 h-14 rounded-full border-2 border-surface shadow-sm bg-primary-container text-primary flex items-center justify-center font-title text-title-md overflow-hidden">
                {avatarSrc ? <img src={avatarSrc} alt="Perfil da loja" className="w-full h-full object-cover" /> : (form.name || 'L').slice(0, 1).toUpperCase()}
              </div>
              <div className="flex items-center gap-gutter-xs">
                {!form.active && <span className="px-gutter-sm py-0.5 rounded-full bg-error-container text-on-error-container font-label text-label-sm">Desativada</span>}
                <span className="px-gutter-sm py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">{sectionByKey(form.category)?.name || form.category}</span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-gutter-xs">
                <h3 className="font-title text-title-md text-on-surface">{form.name || 'Nome da loja'}</h3>
                {form.verified && <span className="material-symbols-outlined text-secondary text-label-md" style={{ fontVariationSettings: '"FILL" 1' }} aria-hidden="true">verified</span>}
              </div>
              <p className="font-label text-label-sm text-on-surface-variant">{form.address || formatCity(form.city, form.uf) || 'Endereço da loja'}</p>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">{form.description || form.subtitle || 'Descrição do perfil da loja aparecerá aqui.'}</p>
            <p className="font-label text-label-sm text-on-surface-variant">WhatsApp: {form.whatsapp || '-'}</p>
            <p className="font-label text-label-sm text-on-surface-variant">Equipe: {sellerIds.length ? `${sellerIds.length} vendedor(es)` : 'sem vendedores vinculados'}</p>
          </div>
        </div>
        <div className="rounded-lg bg-surface-variant px-4 py-3 font-body text-label-sm text-on-surface-variant">A foto de perfil e a capa são enviadas ao salvar a loja. O vínculo dos vendedores também é salvo junto com a loja.</div>
      </aside>
    </main>
  );
}

function ImageField({ label, hint, src, fallback, round = false, inputRef, onPick, onClear }: {
  label: string; hint: string; src?: string; fallback?: string; round?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onPick: (file: File | null) => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-md text-on-surface">{label}</span>
      <div className={`relative border-2 border-dashed border-outline-variant bg-background overflow-hidden flex items-center justify-center ${round ? 'aspect-square max-w-40 rounded-full' : 'aspect-video rounded-lg'}`}>
        {src
          ? <img src={src} alt={label} className="w-full h-full object-cover" />
          : <span className="font-title text-title-lg text-primary">{fallback || <span className="material-symbols-outlined text-headline-md" aria-hidden="true">image</span>}</span>}
        {src && <button type="button" onClick={onClear} aria-label={`Remover ${label}`} className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-surface/90 text-error border border-outline-variant flex items-center justify-center hover:bg-error-container"><span className="material-symbols-outlined text-label-md" aria-hidden="true">close</span></button>}
      </div>
      <div className="flex items-center gap-gutter-sm flex-wrap">
        <button type="button" onClick={() => inputRef.current?.click()} className="px-gutter-md py-gutter-xs rounded-full bg-primary-container text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors">Escolher imagem</button>
        <span className="font-label text-label-sm text-on-surface-variant">{hint}</span>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onPick(e.target.files?.[0] || null); e.target.value = ''; }} />
    </div>
  );
}

function memberName(member: { id: number; name?: string; username?: string; email?: string }) {
  return member.name || member.username || member.email || `Usuário #${member.id}`;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-md text-on-surface">{label}</span>{children}</label>;
}
const inputCls = "w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none";
