import { useMemo, useState } from 'react';
import InfiniteScrollFooter from '../components/InfiniteScrollFooter';
import { createSeller } from '../lib/api';
import { storeSellerEntries, useAccess } from '../lib/access';
import { PERMISSION_LABEL, PERMISSION_OPTIONS, isPanelPermission, type PanelPermission } from '../lib/permissions';
import { teamApi } from '../lib/services';
import { usePaginatedQuery } from '../lib/usePaginatedQuery';
import type { TeamCandidate, TeamMember } from '../lib/types';

type TeamUser = { id: number; name?: string; username?: string; email?: string };
type TeamRow = {
  key: string;
  user: TeamUser;
  storeId?: string;
  storeName?: string;
  permissions: PanelPermission[];
  active: boolean;
  phone?: string;
  profileId?: string;
};

type TeamForm = {
  username: string;
  email: string;
  password: string;
  phone: string;
  store: string;
  permissions: PanelPermission[];
  active: boolean;
};

const emptyForm: TeamForm = { username: '', email: '', password: '', phone: '', store: '', permissions: ['dashboard', 'catalog'], active: true };
const inputCls = 'w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none';

export default function TeamPage() {
  const { stores, ownedStoreIds, isStoreOwner, reload } = useAccess();
  const [candidates, setCandidates] = useState<TeamCandidate[]>([]);
  const [activeTotal, setActiveTotal] = useState<number | null>(null);
  const list = usePaginatedQuery<TeamMember>(
    'team',
    async (page) => {
      const res = await teamApi.list(page);
      if (page === 1) {
        setCandidates(res.meta?.candidates || []);
        setActiveTotal(res.meta?.activeTotal ?? null);
      }
      return res;
    },
    (profile) => String(profile.documentId ?? profile.id),
  );
  const { items: profiles, loading, hasMore } = list;
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TeamRow | null>(null);
  const [form, setForm] = useState<TeamForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupUser, setLookupUser] = useState<TeamCandidate | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isOwner = ownedStoreIds.length > 0;

  const rows = useMemo<TeamRow[]>(() => {
    const result: TeamRow[] = [];
    const seen = new Set<string>();

    for (const profile of profiles) {
      const userId = Number(profile.user?.id);
      if (!Number.isFinite(userId)) continue;
      const storeId = profile.store?.id !== undefined ? String(profile.store.id) : undefined;
      const key = `${userId}:${storeId ?? ''}`;
      seen.add(key);
      result.push({
        key,
        user: { id: userId, name: profile.user?.name, username: profile.user?.username, email: profile.user?.email },
        storeId,
        storeName: profile.store?.name,
        permissions: (profile.permissions || []).filter(isPanelPermission),
        active: profile.active !== false,
        phone: profile.phone,
        profileId: profile.documentId ?? String(profile.id),
      });
    }

    // Vendedores vinculados que ainda não têm perfil de permissões também entram na lista,
    // mas só no fim da rolagem: antes disso não dá para saber quem está sem perfil.
    if (isOwner && !hasMore) {
      for (const store of stores) {
        for (const seller of storeSellerEntries(store)) {
          const key = `${seller.id}:${String(store.id)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          result.push({
            key,
            user: seller,
            storeId: String(store.id),
            storeName: store.name,
            permissions: [],
            active: true,
          });
        }
      }

      // Usuários que já aparecem como responsáveis por anúncios da loja.
      for (const candidate of candidates) {
        const key = `${candidate.id}:${candidate.storeId ?? ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        result.push({
          key,
          user: { id: candidate.id, username: candidate.username, email: candidate.email },
          storeId: candidate.storeId ? String(candidate.storeId) : undefined,
          storeName: candidate.storeName,
          permissions: [],
          active: true,
        });
      }
    }

    return result.sort((a, b) => memberName(a.user).localeCompare(memberName(b.user)));
  }, [profiles, candidates, stores, isOwner, hasMore]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, store: String(stores[0]?.id ?? '') });
    setFormError(null);
    setMode('new');
    setLookupEmail('');
    setLookupUser(null);
    setLookupError(null);
    setShowPassword(false);
    setOpen(true);
  }

  async function lookup() {
    setLooking(true);
    setLookupError(null);
    setLookupUser(null);
    try {
      const found = await teamApi.lookup(lookupEmail.trim());
      setLookupUser(found);
    } catch (e: any) {
      setLookupError(e?.message || 'Nenhum usuário encontrado com este e-mail.');
    } finally {
      setLooking(false);
    }
  }

  function openEdit(row: TeamRow) {
    setEditing(row);
    setForm({
      username: row.user.username || '',
      email: row.user.email || '',
      password: '',
      store: row.storeId || '',
      permissions: row.permissions,
      active: row.active,
      phone: row.phone || '',
    });
    setFormError(null);
    setOpen(true);
  }

  function togglePermission(permission: PanelPermission) {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((item) => item !== permission)
        : [...current.permissions, permission],
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setNotice(null);
    try {
      if (!form.store) throw new Error('Selecione a loja do funcionário.');

      if (!editing) {
        let userId: number;
        if (mode === 'existing') {
          if (!lookupUser) throw new Error('Busque e selecione um funcionário existente.');
          userId = Number(lookupUser.id);
        } else {
          if (!form.username.trim() || !form.email.trim() || form.password.length < 6) {
            throw new Error('Preencha usuário, e-mail e uma senha com pelo menos 6 caracteres.');
          }
          const created = await createSeller({
            username: form.username.trim(),
            email: form.email.trim(),
            password: form.password,
          });
          userId = Number(created.id);
        }
        await teamApi.create({
          user: userId,
          store: Number(form.store),
          permissions: form.permissions,
          active: form.active,
          phone: form.phone,
        });
        setNotice(mode === 'existing'
          ? 'Funcionário vinculado com as permissões definidas.'
          : 'Funcionário cadastrado. Ele já pode entrar no painel com o e-mail e a senha definidos.');
      } else if (editing.profileId) {
        await teamApi.update(editing.profileId, { permissions: form.permissions, active: form.active, phone: form.phone });
        setNotice('Permissões atualizadas.');
      } else {
        await teamApi.create({
          user: editing.user.id,
          store: Number(form.store),
          permissions: form.permissions,
          active: form.active,
          phone: form.phone,
        });
        setNotice('Perfil de permissões criado para o funcionário.');
      }

      setOpen(false);
      setEditing(null);
      setError(null);
      await list.refresh();
      await reload();
    } catch (err: any) {
      const message: string = err?.message || 'Não foi possível salvar o funcionário.';
      if (!editing && mode === 'new' && /already taken|já est[áa] em uso|já existe/i.test(message)) {
        setMode('existing');
        setLookupEmail(form.email);
        setLookupUser(null);
        setLookupError(null);
        setFormError('Este e-mail ou usuário já tem conta. Confirme o e-mail abaixo e clique em Buscar para vincular a conta existente.');
      } else {
        setFormError(message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: TeamRow) {
    if (!row.profileId) return;
    if (!confirm(`Remover as permissões de ${memberName(row.user)}?`)) return;
    try {
      await teamApi.remove(row.profileId);
      setNotice('Permissões removidas.');
      setError(null);
      await list.refresh();
      await reload();
    } catch (e: any) {
      setError(e?.message || 'Falha ao remover as permissões.');
    }
  }

  // Com páginas pendentes, os totais vêm do backend; depois, da própria lista completa.
  const memberCount = hasMore ? list.total : rows.length;
  const activeLoaded = rows.filter((row) => row.active && row.permissions.length > 0).length;
  const activeCount = hasMore ? activeTotal ?? activeLoaded : activeLoaded;

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl flex flex-col gap-gutter-lg">
      {(error || list.error) && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error || list.error}</div>}
      {notice && <div className="rounded-lg border border-success/20 bg-success-container px-4 py-3 text-on-success-container font-body text-body-sm">{notice}</div>}

      <section className="bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-title text-title-md text-on-surface">Equipe do painel</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Cadastre funcionários e escolha quais telas cada um pode acessar ao entrar no painel.
          </p>
        </div>
        {isOwner && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">person_add</span>
            Novo funcionário
          </button>
        )}
      </section>

      <section aria-label="Resumo da equipe" className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <Summary icon="group" label="Funcionários" value={String(memberCount)} tone="bg-primary-container text-primary" />
        <Summary icon="verified_user" label="Com acesso ativo" value={String(activeCount)} tone="bg-success-container text-on-success-container" />
        <Summary icon="storefront" label="Lojas gerenciadas" value={String(stores.length)} tone="bg-secondary-container text-on-secondary-container" />
      </section>

      <section aria-label="Lista de funcionários" className="bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden">
        {loading
          ? <p className="p-gutter-xl font-body text-body-sm text-on-surface-variant">Carregando equipe...</p>
          : rows.length === 0
            ? <p className="p-gutter-xl font-body text-body-sm text-on-surface-variant">Nenhum funcionário cadastrado ainda.</p>
            : <ul className="divide-y divide-outline-variant">
                {rows.map((row) => {
                  const canManage = row.storeId ? isStoreOwner(row.storeId) : false;
                  return (
                    <li key={row.key} className="p-gutter-lg flex flex-col sm:flex-row sm:items-center gap-gutter-md">
                      <div className="flex items-center gap-gutter-md min-w-0 flex-1">
                        <span className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center font-label text-label-md shrink-0">
                          {initials(row.user)}
                        </span>
                        <div className="flex flex-col min-w-0 gap-0.5">
                          <div className="flex items-center gap-gutter-sm flex-wrap">
                            <span className="font-label text-label-lg text-on-surface truncate">{memberName(row.user)}</span>
                            <span className={`px-2 py-0.5 rounded-full font-label text-label-sm ${row.active ? 'bg-success-container text-on-success-container' : 'bg-surface-variant text-on-surface-variant'}`}>
                              {row.active ? 'Ativo' : 'Inativo'}
                            </span>
                          </div>
                          <span className="font-label text-label-sm text-on-surface-variant truncate">{row.user.email || 'Sem e-mail'}</span>
                          {row.phone && (
                            <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant">
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">call</span>
                              {row.phone}
                            </span>
                          )}
                          {row.storeName && (
                            <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant">
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">storefront</span>
                              {row.storeName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-gutter-xs sm:max-w-[38%]">
                        {row.permissions.length === 0
                          ? <span className="px-2 py-0.5 rounded-full bg-surface-variant text-on-surface-variant font-label text-label-sm">Sem acesso ao painel</span>
                          : row.permissions.map((permission) => (
                              <span key={permission} className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                                {PERMISSION_LABEL[permission]}
                              </span>
                            ))}
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-gutter-xs shrink-0 sm:justify-end">
                          <button type="button" onClick={() => openEdit(row)} className="px-gutter-sm py-gutter-xs rounded-DEFAULT text-primary font-label text-label-md hover:bg-primary-container">
                            {row.profileId ? 'Editar' : 'Configurar'}
                          </button>
                          {row.profileId && (
                            <button type="button" onClick={() => remove(row)} className="px-gutter-sm py-gutter-xs rounded-DEFAULT text-error font-label text-label-md hover:bg-error-container">
                              Remover
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>}
        <InfiniteScrollFooter list={list} />
      </section>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="team-modal-title" onClick={() => { if (!saving) setOpen(false); }}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface rounded-xl shadow-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <h2 id="team-modal-title" className="font-title text-title-md text-on-surface">
                  {editing ? 'Permissões do funcionário' : mode === 'existing' ? 'Vincular funcionário' : 'Novo funcionário'}
                </h2>
                <p className="font-label text-label-sm text-on-surface-variant">
                  {editing
                    ? memberName(editing.user)
                    : mode === 'existing'
                      ? 'O funcionário já tem conta no painel e receberá as permissões definidas.'
                      : 'O funcionário entra no painel com o e-mail e a senha cadastrados.'}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} disabled={saving} aria-label="Fechar" className="text-on-surface-variant hover:text-primary p-gutter-xs">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>

            {formError && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{formError}</div>}

            {!editing && (
              <div className="flex gap-2 p-1 bg-surface-variant rounded-lg">
                <button type="button" onClick={() => setMode('new')} className={`flex-1 py-2 rounded-md font-label text-label-md transition-colors ${mode === 'new' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant'}`}>Criar novo acesso</button>
                <button type="button" onClick={() => { setMode('existing'); if (form.email.trim()) setLookupEmail(form.email.trim()); }} className={`flex-1 py-2 rounded-md font-label text-label-md transition-colors ${mode === 'existing' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant'}`}>Vincular existente</button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {!editing && mode === 'new' && (
                <>
                  <Field label="Usuário *"><input required value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} className={inputCls} placeholder="maria.souza" /></Field>
                  <Field label="E-mail *"><input required type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputCls} placeholder="maria@loja.com" /></Field>
                  <Field label="Senha inicial *">
                    <div className="relative">
                      <input required type={showPassword ? 'text' : 'password'} minLength={6} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} className={`${inputCls} pr-12`} placeholder="Mínimo 6 caracteres" />
                      <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary p-gutter-xs">
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{showPassword ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                  </Field>
                </>
              )}
              {!editing && mode === 'existing' && (
                <div className="md:col-span-2 flex flex-col gap-gutter-sm">
                  <Field label="E-mail do funcionário *">
                    <div className="flex gap-gutter-sm">
                      <input type="email" value={lookupEmail} onChange={(e) => { setLookupEmail(e.target.value); setLookupUser(null); setLookupError(null); }} className={inputCls} placeholder="maria@loja.com" />
                      <button type="button" onClick={lookup} disabled={looking || !lookupEmail.trim()} className="px-gutter-md rounded-DEFAULT bg-primary-container text-primary font-label text-label-md whitespace-nowrap disabled:opacity-60">{looking ? 'Buscando...' : 'Buscar'}</button>
                    </div>
                  </Field>
                  {lookupError && <p className="font-label text-label-sm text-error">{lookupError}</p>}
                  {lookupUser && (
                    <div className="flex items-center gap-gutter-sm rounded-lg border border-success/20 bg-success-container px-gutter-md py-gutter-sm">
                      <span className="material-symbols-outlined text-on-success-container" aria-hidden="true">person_check</span>
                      <span className="font-label text-label-md text-on-success-container">{lookupUser.username || lookupUser.email} · {lookupUser.email}</span>
                    </div>
                  )}
                </div>
              )}
              <Field label="Telefone (opcional)">
                <input type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputCls} placeholder="73999999999" />
                <span className="font-label text-label-sm text-on-surface-variant">Usado no botão "Tenho interesse" dos anúncios. Se ficar vazio, o contato usa o telefone da loja.</span>
              </Field>
              <Field label="Loja *">
                <select required value={form.store} onChange={(e) => setForm((f) => ({ ...f, store: e.target.value }))} disabled={!!editing?.profileId} className={`${inputCls} disabled:opacity-70`}>
                  {stores.length === 0 && <option value="">Nenhuma loja disponível</option>}
                  {stores.map((store) => <option key={String(store.id)} value={String(store.id)}>{store.name}</option>)}
                </select>
              </Field>
              <label className="inline-flex items-center gap-gutter-sm font-label text-label-md text-on-surface md:self-end md:pb-gutter-sm">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="accent-primary" />
                Acesso ativo
              </label>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <span className="font-label text-label-md text-on-surface">Telas liberadas</span>
                <span className="font-label text-label-sm text-on-surface-variant">{form.permissions.length} selecionada(s)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                {PERMISSION_OPTIONS.map((option) => {
                  const checked = form.permissions.includes(option.key);
                  return (
                    <label key={option.key} className={`flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg border cursor-pointer transition-colors ${checked ? 'border-primary bg-primary-container/30' : 'border-outline-variant bg-background hover:bg-surface-variant'}`}>
                      <input type="checkbox" checked={checked} onChange={() => togglePermission(option.key)} className="accent-primary mt-0.5" />
                      <span className="flex flex-col min-w-0">
                        <span className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface">
                          <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">{option.icon}</span>
                          {option.label}
                        </span>
                        <span className="font-label text-label-sm text-on-surface-variant">{option.description}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="font-label text-label-sm text-on-surface-variant">
                O funcionário só vê as lojas às quais está vinculado e as telas marcadas acima.
              </p>
            </div>

            <div className="flex items-center justify-end gap-gutter-sm">
              <button type="button" onClick={() => setOpen(false)} disabled={saving} className="px-gutter-lg py-gutter-sm rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-variant disabled:opacity-60">Cancelar</button>
              <button type="submit" disabled={saving} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60">
                {saving ? 'Salvando...' : editing ? 'Salvar permissões' : mode === 'existing' ? 'Vincular funcionário' : 'Cadastrar funcionário'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function Summary({ icon, label, value, tone }: { icon: string; label: string; value: string; tone: string }) {
  return (
    <article className="bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg flex items-center gap-gutter-md">
      <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${tone}`}>
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>
      </span>
      <div className="flex flex-col">
        <span className="font-label text-label-sm text-on-surface-variant">{label}</span>
        <span className="font-headline text-headline-md text-on-surface tabular-nums">{value}</span>
      </div>
    </article>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-gutter-xs"><span className="font-label text-label-md text-on-surface">{label}</span>{children}</label>;
}

function memberName(user: TeamUser) {
  return user.name || user.username || user.email || `Usuário #${user.id}`;
}

function initials(user: TeamUser) {
  const source = user.name || user.username || user.email || 'U';
  return source.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'U';
}
