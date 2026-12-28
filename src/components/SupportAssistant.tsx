import { useEffect, useRef, useState } from 'react';
import { CampaignDraftCard, ListingDraftCard, SiteImportCard, Thumb } from './AssistantCards';
import { fileToCompressedDataUrl } from '../lib/image';
import { assistantApi } from '../lib/services';
import type { AssistantAction, SiteImportJob } from '../lib/types';

type Message = {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  /** Fotos enviadas pelo usuário ou anexadas ao rascunho. */
  photos?: File[];
  action?: AssistantAction;
  job?: SiteImportJob;
};

let nextId = 1;
const message = (data: Omit<Message, 'id'>): Message => ({ ...data, id: nextId++ });

const WELCOME: Message = {
  id: 0,
  role: 'assistant',
  content: 'Olá! Eu cadastro anúncios, crio campanhas e importo o estoque do seu site. Me conte o que você precisa, envie uma foto ou cole o link. Nada é publicado sem a sua confirmação.',
};

const SUGGESTIONS = [
  'Quero criar um anúncio',
  'Quero importar os anúncios do meu site',
  'Quero criar uma campanha',
];

export default function SupportAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [attached, setAttached] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Fotos enviadas antes de existir um rascunho: entram no próximo que for criado. */
  const heldPhotos = useRef<File[]>([]);
  /** Muda ao iniciar outra conversa, para descartar respostas da anterior. */
  const session = useRef(0);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, open, sending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const patch = (id: number, data: Partial<Message>) =>
    setMessages((current) => current.map((item) => (item.id === id ? { ...item, ...data } : item)));

  async function send(text?: string) {
    const photos = text === undefined ? attached : [];
    const typed = (text ?? input).trim();
    if ((!typed && !photos.length) || sending) return;
    const content = typed || `Enviei ${photos.length} foto(s) para o anúncio.`;
    const next = [...messages, message({ role: 'user', content, photos })];
    const draft = [...messages].reverse().find((item) => item.action);
    const current = session.current;
    setMessages(next);
    setInput('');
    setAttached([]);
    setSending(true);
    setError(null);
    try {
      const res = await assistantApi.chat({
        messages: next.map(({ role, content }) => ({ role, content })),
        draft: draft?.action && { type: draft.action.type, draft: draft.action.draft },
        image: photos[0] && await fileToCompressedDataUrl(photos[0]),
      });
      if (current !== session.current) return;
      const { reply, action, job } = res.data;
      heldPhotos.current = [...heldPhotos.current, ...photos];
      let draftPhotos: File[] | undefined;
      if (action) {
        draftPhotos = heldPhotos.current;
        heldPhotos.current = [];
      }
      setMessages((list) => {
        const previous = action?.updated ? list.find((item) => item.id === draft?.id) : undefined;
        return [
          // O rascunho alterado substitui o cartão anterior e herda as fotos dele.
          ...(previous ? list.map((item) => (item.id === previous.id ? { ...item, action: undefined, photos: undefined } : item)) : list),
          message({ role: 'assistant', content: reply, action, job, photos: action && [...(previous?.photos || []), ...(draftPhotos || [])] }),
        ];
      });
    } catch (e: any) {
      if (current !== session.current) return;
      setError(e?.message || 'Não foi possível falar com o assistente agora.');
      // Devolve o que foi digitado para o usuário tentar de novo sem perder nada.
      setMessages(messages);
      setInput((value) => value || typed);
      setAttached((value) => (value.length ? value : photos));
    } finally {
      if (current === session.current) setSending(false);
    }
  }

  const say = (content: string) => setMessages((current) => [...current, message({ role: 'assistant', content })]);
  const closeCard = (id: number, content: string) => {
    patch(id, { action: undefined, photos: undefined });
    say(content);
  };

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  function reset() {
    session.current += 1;
    heldPhotos.current = [];
    setSending(false);
    setAttached([]);
    setMessages([WELCOME]);
    setError(null);
    setInput('');
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Fechar assistente' : 'Abrir assistente'}
        aria-expanded={open}
        className="fixed bottom-[10px] right-[20px] z-50 w-14 h-14 rounded-full bg-primary text-on-primary shadow-lg flex items-center justify-center hover:opacity-95 active:scale-95 transition"
      >
        <span className="material-symbols-outlined text-[26px]" style={{ fontVariationSettings: '"FILL" 1' }} aria-hidden="true">
          {open ? 'close' : 'support_agent'}
        </span>
      </button>

      {/* Fica montado ao fechar: rascunhos e importações em andamento não se perdem. */}
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="support-assistant-title"
          className={`fixed z-50 bottom-[78px] right-[10px] left-[10px] sm:left-auto sm:right-[20px] sm:w-[400px] h-[min(78vh,680px)] bg-surface border border-outline-variant rounded-xl shadow-2xl flex-col overflow-hidden ${open ? 'flex' : 'hidden'}`}
        >
          <header className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm border-b border-outline-variant bg-surface">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span className="w-9 h-9 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-md" style={{ fontVariationSettings: '"FILL" 1' }} aria-hidden="true">support_agent</span>
              </span>
              <div className="flex flex-col min-w-0">
                <h2 id="support-assistant-title" className="font-title text-title-sm text-on-surface truncate">Assistente Vitror</h2>
                <span className="font-label text-label-sm text-success flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                  Suporte online
                </span>
              </div>
            </div>
            <div className="flex items-center gap-gutter-xs shrink-0">
              <button type="button" onClick={reset} aria-label="Nova conversa" className="p-gutter-xs rounded-DEFAULT text-on-surface-variant hover:bg-background hover:text-primary">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">restart_alt</span>
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar assistente" className="p-gutter-xs rounded-DEFAULT text-on-surface-variant hover:bg-background hover:text-primary">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-sm bg-background">
            {messages.map((item) => (
              <div key={item.id} className="flex flex-col gap-gutter-sm">
                <div className={`max-w-[85%] rounded-xl px-gutter-md py-gutter-sm font-body text-body-sm whitespace-pre-wrap break-words ${item.role === 'user' ? 'self-end bg-primary text-on-primary rounded-br-sm' : 'self-start bg-surface text-on-surface border border-outline-variant rounded-bl-sm'}`}>
                  {item.content}
                </div>
                {item.role === 'user' && !!item.photos?.length && (
                  <div className="self-end flex flex-wrap justify-end gap-gutter-xs">{item.photos.map((file, index) => <Thumb key={index} file={file} />)}</div>
                )}
                {item.action?.type === 'listing' && (
                  <ListingDraftCard
                    draft={item.action.draft}
                    photos={item.photos || []}
                    onChange={(draft) => patch(item.id, { action: { type: 'listing', draft } })}
                    onPhotos={(photos) => patch(item.id, { photos })}
                    onSaved={(text) => closeCard(item.id, text)}
                    onDiscard={() => closeCard(item.id, 'Tudo bem, descartei esse rascunho.')}
                  />
                )}
                {item.action?.type === 'campaign' && (
                  <CampaignDraftCard
                    draft={item.action.draft}
                    photos={item.photos || []}
                    onChange={(draft) => patch(item.id, { action: { type: 'campaign', draft } })}
                    onPhotos={(photos) => patch(item.id, { photos })}
                    onSaved={(text) => closeCard(item.id, text)}
                    onDiscard={() => closeCard(item.id, 'Tudo bem, descartei esse rascunho.')}
                  />
                )}
                {item.job && <SiteImportCard initial={item.job} onFinished={say} />}
              </div>
            ))}
            {messages.length === 1 && (
              <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                {SUGGESTIONS.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => send(suggestion)} className="self-start text-left px-gutter-sm py-gutter-xs rounded-full border border-outline-variant bg-surface text-on-surface-variant font-label text-label-sm hover:border-primary hover:text-primary transition-colors">
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {sending && (
              <div className="self-start bg-surface border border-outline-variant rounded-xl rounded-bl-sm px-gutter-md py-gutter-sm flex items-center gap-1" aria-label="Assistente digitando">
                {[0, 1, 2].map((dot) => (
                  <span key={dot} className="w-1.5 h-1.5 rounded-full bg-on-surface-variant animate-pulse" style={{ animationDelay: `${dot * 150}ms` }} />
                ))}
              </div>
            )}
            {error && <div className="rounded-lg border border-error/20 bg-error-container px-3 py-2 text-on-error-container font-body text-body-sm" role="alert">{error}</div>}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="border-t border-outline-variant bg-surface p-gutter-sm flex flex-wrap items-end gap-gutter-xs"
          >
            {attached.length > 0 && (
              <div className="w-full flex flex-wrap gap-gutter-xs">
                {attached.map((file, index) => <Thumb key={index} file={file} onRemove={() => setAttached((list) => list.filter((_, i) => i !== index))} />)}
              </div>
            )}
            <button type="button" onClick={() => fileRef.current?.click()} aria-label="Anexar fotos" className="w-9 h-9 rounded-full text-primary flex items-center justify-center hover:bg-primary-container shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">add_a_photo</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { const files = [...(e.target.files || [])]; e.target.value = ''; setAttached((list) => [...list, ...files]); }} />
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              maxLength={4000}
              placeholder="Descreva o anúncio ou cole um link..."
              aria-label="Mensagem para o assistente"
              className="flex-1 min-w-0 resize-none max-h-28 rounded-DEFAULT border border-outline-variant bg-background px-gutter-sm py-gutter-xs font-body text-body-sm text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || (!input.trim() && !attached.length)}
              aria-label="Enviar mensagem"
              className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center disabled:opacity-40 shrink-0"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">send</span>
            </button>
          </form>
        </section>
    </>
  );
}
