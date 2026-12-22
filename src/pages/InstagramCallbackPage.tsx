import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getToken } from '../lib/auth';
import { instagramApi } from '../lib/services';
import type { InstagramCallbackResult } from '../lib/types';

export default function InstagramCallbackPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<InstagramCallbackResult | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const error = params.get('error_description') || params.get('error');
    const code = params.get('code');
    const oauthState = params.get('state');

    if (error) {
      setState('error');
      setMessage(error);
      return;
    }
    if (!code || !oauthState) {
      setState('error');
      setMessage('A Meta não retornou o código de autorização. Tente conectar novamente.');
      return;
    }
    if (!getToken()) {
      setState('error');
      setMessage('Sua sessão do painel expirou. Entre novamente e tente conectar o Instagram.');
      return;
    }

    instagramApi.callback(code, oauthState)
      .then((res) => { setResult(res.data); setState('success'); })
      .catch((e: any) => { setState('error'); setMessage(e?.message || 'Não foi possível concluir a conexão com o Instagram.'); });
  }, [params]);

  return (
    <div className="min-h-screen bg-background text-on-background font-body antialiased">
      <header className="bg-surface border-b border-outline-variant">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-gutter-xl py-gutter-md flex items-center gap-gutter-sm">
          <span className="w-9 h-9 rounded-lg bg-surface border border-outline-variant flex items-center justify-center overflow-hidden shrink-0">
            <img src="/vitror-logo.jpeg" alt="Vitror" className="w-full h-full object-contain" />
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-lg text-on-surface truncate">Vitror Empresas</span>
            <span className="font-label text-label-sm text-on-surface-variant truncate">Conexão com o Instagram</span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 sm:px-gutter-xl py-8 sm:py-gutter-xl">
        <section className="bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg sm:p-6 flex flex-col gap-gutter-md">
          {state === 'loading' && (
            <>
              <span className="w-12 h-12 rounded-xl bg-primary-container text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px] animate-pulse" aria-hidden="true">sync</span>
              </span>
              <h1 className="font-headline text-headline-md text-on-surface">Conectando sua conta…</h1>
              <p className="font-body text-body-sm text-on-surface-variant">Aguarde enquanto validamos a autorização com a Meta.</p>
            </>
          )}

          {state === 'success' && (
            <>
              <span className="w-12 h-12 rounded-xl bg-success-container text-on-success-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px]" aria-hidden="true">check_circle</span>
              </span>
              <h1 className="font-headline text-headline-md text-on-surface">Instagram conectado</h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Conta principal: <strong className="text-on-surface">@{result?.igUsername || result?.igUserId}</strong>
              </p>
              {result?.accounts && result.accounts.length > 1 && (
                <div className="rounded-lg bg-surface-variant px-gutter-md py-gutter-sm flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">Contas compartilhadas</span>
                  {result.accounts.map((account) => (
                    <span key={account.id} className="font-label text-label-md text-on-surface">@{account.username || account.id}</span>
                  ))}
                </div>
              )}
              <Link to="/vitrine-equipe" className="inline-flex items-center gap-gutter-sm self-start px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">storefront</span>
                Voltar para a loja
              </Link>
            </>
          )}

          {state === 'error' && (
            <>
              <span className="w-12 h-12 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px]" aria-hidden="true">error</span>
              </span>
              <h1 className="font-headline text-headline-md text-on-surface">Não foi possível conectar</h1>
              <p className="font-body text-body-sm text-on-surface-variant">{message}</p>
              <Link to="/vitrine-equipe" className="inline-flex items-center gap-gutter-sm self-start px-gutter-lg py-gutter-sm rounded-full border border-outline-variant text-on-surface font-label text-label-md hover:bg-surface-variant">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
                Tentar novamente na loja
              </Link>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
