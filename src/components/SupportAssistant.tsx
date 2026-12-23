import { useEffect, useRef, useState } from 'react';
import { assistantApi } from '../lib/services';

type Message = { role: 'user' | 'assistant'; content: string };

const WELCOME: Message = {
  role: 'assistant',
  content: 'Olá! Sou o assistente do painel Vitror. Posso ajudar com anúncios, catálogo, vitrine, equipe, permissões, campanhas e importação do seu site.',
};

const SUGGESTIONS = [
  'Como cadastrar um anúncio?',
  'Como importar o estoque do meu site?',
  'Como liberar acesso para um funcionário?',
];

export default function SupportAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, open, sending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setInput('');
    setSending(true);
    setError(null);
    try {
      const res = await assistantApi.chat(next);
      setMessages((current) => [...current, { role: 'assistant', content: res.data.reply }]);
    } catch (e: any) {
      setError(e?.message || 'Não foi possível falar com o assistente agora.');
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  function reset() {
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

      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="support-assistant-title"
          className="fixed z-50 bottom-[78px] right-[10px] left-[10px] sm:left-auto sm:right-[20px] sm:w-[380px] h-[min(70vh,560px)] bg-surface border border-outline-variant rounded-xl shadow-2xl flex flex-col overflow-hidden"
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
            {messages.map((message, index) => (
              <div key={index} className={`max-w-[85%] rounded-xl px-gutter-md py-gutter-sm font-body text-body-sm whitespace-pre-wrap ${message.role === 'user' ? 'self-end bg-primary text-on-primary rounded-br-sm' : 'self-start bg-surface text-on-surface border border-outline-variant rounded-bl-sm'}`}>
                {message.content}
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
            className="border-t border-outline-variant bg-surface p-gutter-sm flex items-end gap-gutter-xs"
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              maxLength={4000}
              placeholder="Digite sua dúvida..."
              aria-label="Mensagem para o assistente"
              className="flex-1 resize-none max-h-28 rounded-DEFAULT border border-outline-variant bg-background px-gutter-sm py-gutter-xs font-body text-body-sm text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Enviar mensagem"
              className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center disabled:opacity-40 shrink-0"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">send</span>
            </button>
          </form>
        </section>
      )}
    </>
  );
}
