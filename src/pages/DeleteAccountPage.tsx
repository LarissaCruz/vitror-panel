import { useState } from 'react';
import { BulletList, LegalPage, Section } from '../components/LegalLayout';
import { deleteAccount } from '../lib/api';
import { clearSession, getUser } from '../lib/auth';
import { APP_NAME } from '../lib/legal';

const inputCls = 'h-12 rounded-lg border border-outline-variant bg-background px-4 font-body text-body-md text-on-surface focus:border-primary focus:outline-none';

export default function DeleteAccountPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const identifier = email.trim().toLowerCase();
      await deleteAccount(identifier, password);
      if (getUser()?.email?.toLowerCase() === identifier) clearSession();
      setDone(true);
    } catch (err: any) {
      setError(err?.message === 'Invalid identifier or password' ? 'E-mail ou senha inválidos.' : err?.message || 'Não foi possível excluir a conta. Tente novamente.');
    } finally {
      setPassword('');
      setBusy(false);
    }
  }

  return (
    <LegalPage
      title="Exclusão de conta"
      icon="delete"
      subtitle={`Aplicativo ${APP_NAME} · br.com.vitror.app`}
      intro={`Aqui você exclui sua conta do ${APP_NAME} e os dados ligados a ela, sem precisar do aplicativo.`}
    >
      <Section id="web" icon="public" title="Excluir por esta página">
        {done ? (
          <p role="status" className="rounded-lg bg-success-container text-on-success-container px-gutter-md py-gutter-sm">Sua conta foi excluída.</p>
        ) : (
          <form onSubmit={onSubmit} className="max-w-md flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">E-mail da conta</span>
              <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Senha</span>
              <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
            </label>
            <label className="flex items-start gap-gutter-sm">
              <input required type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1" />
              <span>Entendo que a exclusão é imediata e não pode ser desfeita.</span>
            </label>
            {error && <p role="alert" className="rounded-lg bg-error-container text-on-error-container px-gutter-md py-gutter-sm">{error}</p>}
            <button type="submit" disabled={busy || !confirmed} className="self-start px-gutter-lg py-gutter-sm rounded-full border border-error text-error font-label text-label-md hover:bg-error-container disabled:opacity-50">
              {busy ? 'Excluindo...' : 'Excluir minha conta'}
            </button>
          </form>
        )}
      </Section>
      <Section id="app" icon="smartphone" title="Excluir pelo aplicativo">
        <p>Abra o {APP_NAME}, toque em Perfil, depois em Excluir minha conta e confirme. Se você entra com o Google e não tem senha, use este caminho.</p>
      </Section>
      <Section id="lojas" icon="storefront" title="Se você é dono de uma loja">
        <p>Exclua primeiro a loja no portal do anunciante, em Vitrine e equipe → Excluir loja. Depois volte a esta página.</p>
      </Section>
      <Section id="dados" icon="database" title="O que é excluído">
        <BulletList items={[
          'Nome de usuário, e-mail e senha.',
          'Favoritos e avisos recebidos.',
          'Registro do aparelho para notificações.',
          'Vínculos com equipes de lojas.',
        ]} />
        <p>Cópias de segurança podem guardar os dados por até 90 dias. Registros exigidos por lei são mantidos pelo prazo legal. Os dados salvos no celular saem ao excluir pelo aplicativo ou ao desinstalá-lo.</p>
      </Section>
    </LegalPage>
  );
}
