import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import SectionPreview from '../components/SectionPreview';
import {
  clearAdminSession, getAdminSession, sectionsApi, SectionsError,
  type AdminSession, type FieldType, type Section, type SectionField, type SectionsMeta,
} from '../lib/sections';

type DraftField = SectionField & { uid: number };
type Draft = { id: string | null; name: string; icon: string; active: boolean; system: boolean; coreFields: string[]; fields: DraftField[] };

const NEW = 'nova';
const TYPES: Array<{ value: FieldType; label: string }> = [
  { value: 'select', label: 'Lista de opções' },
  { value: 'number', label: 'Número' },
  { value: 'boolean', label: 'Sim ou não' },
  { value: 'text', label: 'Texto livre' },
];

const SECURE_URL = 'https://vitror-panel.laryssa-gomes-cruz.workers.dev/secoes';
// A senha do Strapi não pode passar por um endereço sem criptografia.
const insecure = window.location.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(window.location.hostname);

let nextUid = 1;
const toDraft = (section: Section): Draft => ({
  id: section.id, name: section.name, icon: section.icon, active: section.active, system: section.system,
  coreFields: section.coreFields, fields: section.fields.map((field) => ({ ...field, uid: nextUid++ })),
});
const emptyDraft = (): Draft => ({ id: null, name: '', icon: 'category', active: false, system: false, coreFields: [], fields: [] });
const toInput = (draft: Draft) => ({
  name: draft.name, icon: draft.icon, active: draft.active,
  fields: draft.fields.map(({ uid: _uid, ...field }) => field),
});

export default function SectionsPage() {
  const [session, setSession] = useState<AdminSession | null>(getAdminSession);
  const [sections, setSections] = useState<Section[] | null>(null);
  const [meta, setMeta] = useState<SectionsMeta>({ icons: [], commonFields: [] });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const dirty = !!draft && JSON.stringify(toInput(draft)) !== saved;

  const open = useCallback((next: Draft) => {
    setDraft(next);
    setSaved(JSON.stringify(toInput(next)));
  }, []);

  const fail = useCallback((e: unknown) => {
    // Acesso vencido: pede a senha de novo sem perder o que está na tela.
    if (e instanceof SectionsError && e.status === 401) setSession(null);
    else {
      setError(e instanceof Error ? e.message : 'Algo deu errado. Tente de novo.');
      top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setNotice(null);
  }, []);

  const loaded = sections !== null;
  useEffect(() => {
    if (!session || loaded) return;
    let alive = true;
    sectionsApi.list().then(({ data, meta: info }) => {
      if (!alive) return;
      setSections(data);
      setMeta(info);
      if (data[0]) open(toDraft(data[0]));
    }).catch((e) => { if (alive) fail(e); });
    return () => { alive = false; };
  }, [session, loaded, open, fail]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const canLeave = () => !dirty || confirm('Descartar as alterações que ainda não foram salvas?');

  function select(next: Draft) {
    if (!canLeave()) return;
    setError(null); setNotice(null);
    open(next);
  }

  function logout() {
    if (!canLeave()) return;
    clearAdminSession();
    setSession(null); setSections(null); setDraft(null); setError(null); setNotice(null);
  }

  async function run(action: () => Promise<string>) {
    setBusy(true); setError(null); setNotice(null);
    try { setNotice(await action()); }
    catch (e) { fail(e); }
    finally { setBusy(false); }
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || !sections) return;
    void run(async () => {
      const { data } = draft.id ? await sectionsApi.update(draft.id, toInput(draft)) : await sectionsApi.create(toInput(draft));
      setSections(draft.id ? sections.map((item) => item.id === data.id ? data : item) : [...sections, data]);
      open(toDraft(data));
      top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return `Seção ${data.name} salva.`;
    });
  }

  function move(index: number, step: number) {
    if (!sections) return;
    const next = [...sections];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    void run(async () => {
      setSections((await sectionsApi.order(next.map((item) => item.id))).data);
      return 'Ordem das abas atualizada.';
    });
  }

  function remove() {
    if (!draft?.id || !sections || !confirm(`Excluir a seção "${draft.name}" e os campos dela? Não dá para desfazer.`)) return;
    const id = draft.id;
    void run(async () => {
      await sectionsApi.remove(id);
      const rest = sections.filter((item) => item.id !== id);
      setSections(rest);
      open(rest[0] ? toDraft(rest[0]) : emptyDraft());
      return 'Seção excluída.';
    });
  }

  if (!session && !loaded) {
    return <div className="min-h-screen bg-background flex items-center justify-center p-4"><AdminLogin onLogin={setSession} /></div>;
  }

  const set = (patch: Partial<Draft>) => setDraft((current) => current && { ...current, ...patch });
  const setField = (uid: number, patch: Partial<SectionField>) =>
    setDraft((current) => current && { ...current, fields: current.fields.map((field) => field.uid === uid ? { ...field, ...patch } : field) });
  const moveField = (index: number, step: number) => draft && set({
    fields: draft.fields.map((field, i, all) => i === index ? all[index + step] : i === index + step ? all[index] : field),
  });
  const addField = () => draft && set({
    fields: [...draft.fields, { uid: nextUid++, label: '', type: 'select', options: [], unit: '', required: false, filter: true, card: false }],
  });

  const previewTabs = (sections ?? [])
    .filter((item) => item.active || item.id === draft?.id)
    .map((item) => item.id === draft?.id ? { id: item.id, name: draft.name, icon: draft.icon } : item);
  if (draft && !draft.id) previewTabs.push({ id: NEW, name: draft.name, icon: draft.icon } as Section);

  return (
    <div className="min-h-screen bg-background">
      {!session && (
        <div role="dialog" aria-modal="true" aria-label="Entrar novamente" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <AdminLogin onLogin={setSession} again />
        </div>
      )}

      <header className="bg-surface border-b border-outline-variant px-4 sm:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <img src="/vitror-logo.jpeg" alt="" className="w-10 h-10 rounded-lg border border-outline-variant object-contain shrink-0" />
          <div className="min-w-0">
            <h1 className="font-headline text-title-md sm:text-headline-lg text-on-surface truncate">Seções do app</h1>
            <p className="font-body text-body-sm text-on-surface-variant hidden sm:block">Abas, filtros e campos dos anúncios.</p>
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm shrink-0">
          <span className="hidden md:block font-label text-label-md text-on-surface-variant">{session?.name}</span>
          <button type="button" onClick={logout} className={outlineCls}>Sair</button>
        </div>
      </header>

      <main ref={top} className="p-4 sm:p-gutter-xl grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_340px] gap-gutter-lg items-start">
        <div aria-live="polite" className="lg:col-span-2 xl:col-span-3 empty:hidden">
          {error && <p className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error}</p>}
          {notice && <p className="rounded-lg border border-success/20 bg-success-container px-4 py-3 text-on-success-container font-body text-body-sm">{notice}</p>}
        </div>

        {!sections ? (!error && <p className="font-body text-body-sm text-on-surface-variant">Carregando...</p>) : (
          <nav aria-label="Seções" className="bg-surface rounded-xl shadow-sm p-gutter-sm flex flex-col gap-gutter-xs">
            {sections.map((item, index) => {
              const selected = draft?.id === item.id;
              return (
                <div key={item.id} className={`flex items-center rounded-DEFAULT ${selected ? 'bg-primary-container' : 'hover:bg-background'}`}>
                  <button type="button" aria-current={selected || undefined} disabled={busy} onClick={() => !selected && select(toDraft(item))} className="flex-1 min-w-0 flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm text-left">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">{item.icon}</span>
                    <span className="min-w-0">
                      <span className="block font-label text-label-lg text-on-surface truncate">{item.name}</span>
                      {!item.active && <span className="block font-label text-label-sm text-on-surface-variant">Desativada</span>}
                    </span>
                  </button>
                  <IconBtn icon="arrow_upward" label={`Subir ${item.name}`} disabled={busy || index === 0} onClick={() => move(index, -1)} />
                  <IconBtn icon="arrow_downward" label={`Descer ${item.name}`} disabled={busy || index === sections.length - 1} onClick={() => move(index, 1)} />
                </div>
              );
            })}
            <button type="button" disabled={busy} onClick={() => select(emptyDraft())} className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-DEFAULT font-label text-label-lg text-primary hover:bg-primary-container ${draft && !draft.id ? 'bg-primary-container' : ''}`}>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>Nova seção
            </button>
          </nav>
        )}

        {draft && (
          <form onSubmit={save} className="flex flex-col gap-gutter-lg min-w-0">
            <fieldset disabled={busy} className="contents">
              <section className="bg-surface rounded-xl shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-md text-on-surface">{draft.id ? 'Aba' : 'Nova seção'}</h2>
                <label className="flex flex-col gap-gutter-xs max-w-md">
                  <span className="font-label text-label-md text-on-surface">Nome da aba</span>
                  <input required minLength={2} maxLength={24} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Eletrônicos" className={inputCls} />
                </label>
                <fieldset className="min-w-0">
                  <legend className="font-label text-label-md text-on-surface mb-gutter-xs">Ícone</legend>
                  <div className="flex flex-wrap gap-gutter-xs">
                    {meta.icons.map((icon) => (
                      <label key={icon} className="cursor-pointer">
                        <input type="radio" name="icon" aria-label={icon.replace(/_/g, ' ')} checked={draft.icon === icon} onChange={() => set({ icon })} className="peer sr-only" />
                        <span className="w-10 h-10 rounded-DEFAULT border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-background peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:ring-2 peer-focus-visible:ring-secondary">
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {draft.system
                  ? <p className="font-body text-body-sm text-on-surface-variant">Esta seção já tem anúncios publicados, por isso fica sempre ativa e não pode ser excluída.</p>
                  : <div>
                      <Check checked={draft.active} onChange={(active) => set({ active })}>Seção ativa</Check>
                      <p className="font-body text-label-sm text-on-surface-variant mt-gutter-xs">O formulário do lojista e o app ainda não usam as seções novas. Por enquanto, a configuração fica só guardada.</p>
                    </div>}
              </section>

              <section className="bg-surface rounded-xl shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
                <div>
                  <h2 className="font-title text-title-md text-on-surface">Campos do anúncio</h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Já fazem parte: {[...meta.commonFields, ...draft.coreFields].join(', ')}. Acrescente aqui só o que faltar.
                  </p>
                </div>
                {draft.fields.map((field, index) => (
                  <FieldEditor
                    key={field.uid}
                    field={field}
                    first={index === 0}
                    last={index === draft.fields.length - 1}
                    onChange={(patch) => setField(field.uid, patch)}
                    onMove={(step) => moveField(index, step)}
                    onRemove={() => { if (!field.key || confirm(`Remover o campo "${field.label}"?`)) set({ fields: draft.fields.filter((item) => item.uid !== field.uid) }); }}
                  />
                ))}
                <button type="button" onClick={addField} className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-primary-container text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>Adicionar campo
                </button>
              </section>

              <div className="sticky bottom-0 bg-surface rounded-xl shadow-md border border-outline-variant p-gutter-md flex items-center gap-gutter-sm flex-wrap">
                {draft.id && !draft.system && <button type="button" onClick={remove} className="px-gutter-md py-gutter-sm rounded-full font-label text-label-md text-error hover:bg-error-container">Excluir seção</button>}
                <span className="ml-auto font-label text-label-sm text-on-surface-variant">{dirty ? 'Alterações não salvas' : ''}</span>
                <button type="submit" disabled={busy || !dirty} className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-50">{busy ? 'Salvando...' : 'Salvar seção'}</button>
              </div>
            </fieldset>
          </form>
        )}

        {draft && (
          <aside aria-label="Prévia" className="lg:col-start-2 xl:col-start-auto min-w-0 flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">Prévia</h2>
            <SectionPreview tabs={previewTabs} current={draft.id ?? NEW} fields={draft.fields} coreFields={draft.coreFields} />
          </aside>
        )}
      </main>
    </div>
  );
}

function FieldEditor({ field, first, last, onChange, onMove, onRemove }: {
  field: DraftField; first: boolean; last: boolean;
  onChange: (patch: Partial<SectionField>) => void; onMove: (step: number) => void; onRemove: () => void;
}) {
  const name = field.label || 'campo novo';
  return (
    <div role="group" aria-label={name} className="rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">Nome do campo</span>
          <input required minLength={2} maxLength={40} value={field.label} onChange={(e) => onChange({ label: e.target.value })} placeholder="Ex.: Marca" className={inputCls} />
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">Tipo</span>
          <select value={field.type} onChange={(e) => onChange({ type: e.target.value as FieldType })} className={inputCls}>
            {TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </label>
        {field.type === 'select' && (
          <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Opções, uma por linha</span>
            <textarea required rows={4} value={field.options.join('\n')} onChange={(e) => onChange({ options: e.target.value.split('\n') })} placeholder={'Samsung\nApple\nMotorola'} className={inputCls} />
          </label>
        )}
        {field.type === 'number' && (
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Unidade (opcional)</span>
            <input maxLength={10} value={field.unit} onChange={(e) => onChange({ unit: e.target.value })} placeholder="Ex.: GB" className={inputCls} />
          </label>
        )}
      </div>
      <div className="flex items-center gap-x-gutter-lg gap-y-gutter-sm flex-wrap">
        {field.type !== 'boolean' && <Check checked={field.required} onChange={(required) => onChange({ required })}>Obrigatório</Check>}
        {field.type !== 'text' && <Check checked={field.filter} onChange={(filter) => onChange({ filter })}>Usar no filtro</Check>}
        <Check checked={field.card} onChange={(card) => onChange({ card })}>Mostrar no cartão</Check>
        <span className="ml-auto flex">
          <IconBtn icon="arrow_upward" label={`Subir ${name}`} disabled={first} onClick={() => onMove(-1)} />
          <IconBtn icon="arrow_downward" label={`Descer ${name}`} disabled={last} onClick={() => onMove(1)} />
          <IconBtn icon="delete" label={`Remover ${name}`} danger onClick={onRemove} />
        </span>
      </div>
    </div>
  );
}

function AdminLogin({ onLogin, again = false }: { onLogin: (session: AdminSession) => void; again?: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null);
    try { onLogin(await sectionsApi.login(email, password)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível entrar.'); setBusy(false); }
  }

  if (insecure) {
    return (
      <div className="w-full max-w-sm bg-surface rounded-xl shadow-md p-gutter-xl flex flex-col gap-gutter-md">
        <h1 className="font-headline text-headline-md text-on-surface">Abra pelo endereço seguro</h1>
        <p className="font-body text-body-sm text-on-surface-variant">Este endereço não tem criptografia. Para proteger sua senha do Strapi, esta tela só abre pelo link seguro.</p>
        <a href={SECURE_URL} className="py-gutter-sm rounded-full bg-primary text-on-primary text-center font-label text-label-lg">Abrir endereço seguro</a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm bg-surface rounded-xl shadow-md p-gutter-xl flex flex-col gap-gutter-md">
      <img src="/vitror-logo.jpeg" alt="Vitror" className="w-14 h-14 rounded-lg border border-outline-variant object-contain" />
      <div>
        <h1 className="font-headline text-headline-md text-on-surface">{again ? 'Entre novamente' : 'Seções do app'}</h1>
        <p className="font-body text-body-sm text-on-surface-variant">
          {again ? 'Seu acesso expirou. O que você digitou continua na tela.' : 'Área restrita. Use o e-mail e a senha de administrador do Strapi.'}
        </p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-error-container px-gutter-md py-gutter-sm text-on-error-container font-body text-body-sm">{error}</p>}
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">E-mail do Strapi</span>
        <input type="email" required autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </label>
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">Senha do Strapi</span>
        <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
      </label>
      <button type="submit" disabled={busy} className="py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-lg disabled:opacity-60">{busy ? 'Entrando...' : 'Entrar'}</button>
      {!again && <Link to="/" className="text-center font-label text-label-md text-primary hover:underline">Voltar ao painel</Link>}
    </form>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="inline-flex items-center gap-gutter-sm font-body text-body-sm text-on-surface cursor-pointer w-fit">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-primary" />{children}
    </label>
  );
}

function IconBtn({ icon, label, onClick, disabled, danger }: { icon: string; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={`w-8 h-8 shrink-0 rounded-DEFAULT flex items-center justify-center disabled:opacity-25 ${danger ? 'text-error hover:bg-error-container' : 'text-on-surface-variant hover:bg-surface-variant'}`}>
      <span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>
    </button>
  );
}

const inputCls = 'w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none';
const outlineCls = 'px-gutter-md py-gutter-sm rounded-DEFAULT border border-outline-variant bg-background text-on-surface font-label text-label-md hover:bg-surface-variant transition-colors';
