import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login, register } from '../lib/api';
import { setSession } from '../lib/auth';

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = mode === 'login'
        ? await login(email.trim(), password)
        : await register({ username: name.trim() || email.trim().split('@')[0], email: email.trim(), password });
      setSession(res.jwt, { ...res.user, name: res.user.username || name.trim() }, res.refreshToken);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Não foi possível entrar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-on-background font-body antialiased">
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
        <aside className="hidden lg:flex bg-primary text-on-primary p-8 lg:p-12 flex-col justify-between gap-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-surface flex items-center justify-center shrink-0 overflow-hidden">
              <img src="/vitror-logo.jpeg" alt="Vitror" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-title text-title-md">Vitror Empresas</span>
              <span className="font-label text-label-sm text-on-primary/80">Portal do Anunciante</span>
            </div>
          </div>

          <div className="max-w-lg flex flex-col gap-6">
            <span className="self-start px-4 py-1.5 rounded-full bg-secondary text-on-secondary font-label text-label-sm">
              Concessionárias e Imobiliárias
            </span>
            <h1 className="font-headline text-[30px] leading-9 font-bold tracking-[-0.4px] text-balance">
              Gerencie seu estoque e receba contatos diretos no WhatsApp da loja.
            </h1>
            <p className="font-body text-body-md text-on-primary/85 text-pretty">
              Centralize seus veículos e terrenos em uma vitrine regional verificada, acompanhe o desempenho e destaque suas melhores ofertas.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="bg-white/10 rounded-xl p-4 flex flex-col gap-2">
                <span className="material-symbols-outlined text-accent text-[28px]" style={{ fontVariationSettings: '"FILL" 1' }} aria-hidden="true">verified</span>
                <span className="font-label text-label-lg">Identidade verificada</span>
                <span className="font-body text-body-sm text-on-primary/80">Sua marca e selo em destaque em cada anúncio.</span>
              </div>
              <div className="bg-white/10 rounded-xl p-4 flex flex-col gap-2">
                <span className="material-symbols-outlined text-accent text-[28px]" aria-hidden="true">trending_up</span>
                <span className="font-label text-label-lg">Métricas em tempo real</span>
                <span className="font-body text-body-sm text-on-primary/80">Acompanhe visualizações e interesse nos anúncios.</span>
              </div>
            </div>
          </div>

          <p className="font-label text-label-sm text-on-primary/70">
            Vitror Marketplace Regional • Atendimento Sul da Bahia
          </p>
        </aside>

        <main className="flex items-center justify-center p-6 sm:p-10">
          <section aria-labelledby="portal-login-title" className="w-full max-w-md bg-surface rounded-xl shadow-sm border border-outline-variant p-7 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h2 id="portal-login-title" className="font-headline text-headline-md text-on-surface">
                {mode === 'login' ? 'Acessar portal empresarial' : 'Criar conta no portal'}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {mode === 'login'
                  ? 'Entre com sua conta para gerenciar anúncios, vitrine e campanhas.'
                  : 'Cadastre sua conta para começar a usar o painel Vitror.'}
              </p>
            </div>

            <div className="flex gap-2 p-1 bg-surface-variant rounded-lg">
              <button type="button" onClick={() => setMode('login')} className={`flex-1 py-2 rounded-md font-label text-label-md transition-colors ${mode === 'login' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant'}`}>Entrar</button>
              <button type="button" onClick={() => setMode('register')} className={`flex-1 py-2 rounded-md font-label text-label-md transition-colors ${mode === 'register' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant'}`}>Criar conta</button>
            </div>

            <form className="flex flex-col gap-4" onSubmit={onSubmit}>
              {mode === 'register' && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Nome da loja / responsável</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} type="text" placeholder="Ex.: Auto Center" className="h-12 rounded-lg border border-outline-variant bg-surface px-4 font-body text-body-sm text-on-surface placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary" />
                </label>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">E-mail</span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required placeholder="voce@empresa.com.br" className="h-12 rounded-lg border border-outline-variant bg-surface px-4 font-body text-body-sm text-on-surface placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary" />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Senha</span>
                <div className="relative">
                  <input value={password} onChange={(e) => setPassword(e.target.value)} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} placeholder="Digite sua senha" className="h-12 w-full rounded-lg border border-outline-variant bg-surface px-4 pr-12 font-body text-body-sm text-on-surface placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{showPassword ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </label>

              {error && (
                <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="h-12 rounded-lg bg-primary text-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 transition-opacity mt-1">
                {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar no painel' : 'Criar conta e entrar'}
              </button>
            </form>

            <p className="font-body text-label-sm text-on-surface-variant text-center">
              Ao continuar, você concorda com os{' '}
              <Link to="/termos" className="font-label text-primary hover:underline">Termos de Uso</Link>{' '}e a{' '}
              <Link to="/privacidade" className="font-label text-primary hover:underline">Política de Privacidade</Link>.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
