import { Link } from 'react-router-dom';

const LAST_UPDATE = '18 de dezembro de 2026';
const CONTACT_EMAIL = 'privacidade@vitror.com.br';

type SafetyRow = {
  icon: string;
  title: string;
  detail: string;
  tags: Array<'Coletado' | 'Compartilhado' | 'Opcional'>;
};

const safetyRows: SafetyRow[] = [
  {
    icon: 'badge',
    title: 'Informações pessoais',
    detail: 'Nome, e-mail, telefone/WhatsApp e dados da loja que você cadastra no portal.',
    tags: ['Coletado'],
  },
  {
    icon: 'location_on',
    title: 'Localização',
    detail: 'Cidade e UF informadas nos anúncios e na vitrine da loja. Não rastreamos sua localização em segundo plano.',
    tags: ['Coletado'],
  },
  {
    icon: 'photo_camera',
    title: 'Fotos e arquivos',
    detail: 'Imagens de veículos, terrenos, logo e capa enviadas por você para publicar anúncios.',
    tags: ['Coletado', 'Opcional'],
  },
  {
    icon: 'monitoring',
    title: 'Atividade no app',
    detail: 'Visualizações, contatos gerados e interações com seus anúncios, usados para relatórios de desempenho.',
    tags: ['Coletado'],
  },
  {
    icon: 'share',
    title: 'Compartilhamento com terceiros',
    detail: 'Não vendemos seus dados. Compartilhamos apenas o necessário com provedores de hospedagem, e-mail e WhatsApp para operar o serviço.',
    tags: ['Compartilhado'],
  },
];

const sections = [
  { id: 'dados', icon: 'database', title: '1. Quais dados coletamos' },
  { id: 'uso', icon: 'target', title: '2. Como usamos seus dados' },
  { id: 'compartilhamento', icon: 'share', title: '3. Compartilhamento' },
  { id: 'seguranca', icon: 'shield_lock', title: '4. Segurança dos dados' },
  { id: 'retencao', icon: 'schedule', title: '5. Retenção e exclusão' },
  { id: 'direitos', icon: 'gavel', title: '6. Seus direitos (LGPD)' },
  { id: 'cookies', icon: 'cookie', title: '7. Cookies' },
  { id: 'menores', icon: 'child_care', title: '8. Dados de menores' },
  { id: 'alteracoes', icon: 'update', title: '9. Alterações nesta política' },
  { id: 'contato', icon: 'mail', title: '10. Contato' },
];

const tagStyle: Record<SafetyRow['tags'][number], string> = {
  Coletado: 'bg-primary-container text-on-primary-container',
  Compartilhado: 'bg-warning-container text-on-warning-container',
  Opcional: 'bg-surface-variant text-on-surface-variant',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-on-background font-body antialiased">
      <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur border-b border-outline-variant">
        <div className="mx-auto w-full max-w-4xl px-4 sm:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
          <Link to="/login" className="flex items-center gap-gutter-sm min-w-0">
            <span className="w-9 h-9 rounded-lg bg-surface border border-outline-variant flex items-center justify-center overflow-hidden shrink-0">
              <img src="/vitror-logo.jpeg" alt="Vitror" className="w-full h-full object-contain" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-on-surface truncate">Vitror Empresas</span>
              <span className="font-label text-label-sm text-on-surface-variant truncate">Política de Privacidade</span>
            </span>
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-full border border-outline-variant bg-background text-on-surface font-label text-label-md hover:bg-surface-variant transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span className="hidden sm:inline">Voltar ao portal</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 sm:px-gutter-xl py-6 sm:py-gutter-xl flex flex-col gap-gutter-lg sm:gap-gutter-xl">
        <section className="bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg sm:p-6 flex flex-col gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <span className="w-12 h-12 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]" style={{ fontVariationSettings: '"FILL" 1' }} aria-hidden="true">shield</span>
            </span>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h1 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">Política de Privacidade</h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Vitror Empresas · Portal do anunciante · Última atualização em {LAST_UPDATE}
              </p>
            </div>
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            Esta política explica quais dados o portal Vitror Empresas coleta, por que coleta, como protege essas informações
            e quais escolhas você tem. Tratamos seus dados conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).
          </p>
          <div className="flex flex-wrap gap-gutter-sm">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">lock</span>
              Dados protegidos em trânsito
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">block</span>
              Não vendemos seus dados
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-surface-variant text-on-surface-variant font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
              Exclusão sob solicitação
            </span>
          </div>
        </section>

        <section aria-labelledby="seguranca-resumo" className="bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="px-gutter-lg pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-xs">
            <h2 id="seguranca-resumo" className="font-title text-title-md text-on-surface">Segurança dos dados</h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Resumo dos dados tratados pelo Vitror Empresas, no mesmo formato da seção de segurança do Google Play.
            </p>
          </div>
          <ul className="divide-y divide-outline-variant border-t border-outline-variant">
            {safetyRows.map((row) => (
              <li key={row.title} className="px-gutter-lg py-gutter-md flex items-start gap-gutter-md">
                <span className="w-9 h-9 rounded-full bg-surface-variant text-on-surface-variant flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{row.icon}</span>
                </span>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <div className="flex items-center gap-gutter-sm flex-wrap">
                    <span className="font-label text-label-lg text-on-surface">{row.title}</span>
                    {row.tags.map((tag) => (
                      <span key={tag} className={`px-2 py-0.5 rounded-full font-label text-label-sm ${tagStyle[tag]}`}>{tag}</span>
                    ))}
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">{row.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="px-gutter-lg py-gutter-md bg-surface-variant flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">verified_user</span>
            <p className="font-body text-label-sm text-on-surface-variant">
              Dados criptografados em trânsito. Você pode solicitar acesso, correção ou exclusão a qualquer momento.
            </p>
          </div>
        </section>

        <nav aria-label="Índice da política" className="bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-label text-label-lg text-on-surface">Nesta política</h2>
          <div className="flex flex-wrap gap-gutter-xs">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="px-gutter-sm py-1 rounded-full border border-outline-variant bg-background text-on-surface-variant font-label text-label-sm hover:bg-primary-container hover:text-primary hover:border-primary/30 transition-colors"
              >
                {s.title}
              </a>
            ))}
          </div>
        </nav>

        <div className="flex flex-col gap-gutter-lg">
          <Section id="dados" icon="database" title={sections[0].title}>
            <p>Coletamos apenas o necessário para operar o portal do anunciante:</p>
            <BulletList items={[
              'Dados de conta: nome, e-mail, nome de usuário e senha (armazenada de forma criptografada).',
              'Dados da loja: nome, descrição, endereço, cidade/UF, WhatsApp, CRECI e imagens de perfil e capa.',
              'Dados de anúncios: informações de veículos e terrenos, fotos, preço e localização.',
              'Dados de uso: páginas acessadas, visualizações de anúncios e contatos iniciados.',
              'Dados técnicos: endereço IP, navegador e dispositivo, registrados automaticamente por segurança.',
            ]} />
          </Section>

          <Section id="uso" icon="target" title={sections[1].title}>
            <p>Usamos seus dados para as seguintes finalidades:</p>
            <BulletList items={[
              'Criar e manter sua conta e autenticar seu acesso ao portal.',
              'Publicar seus anúncios e sua vitrine para potenciais compradores.',
              'Conectar interessados ao WhatsApp da sua loja.',
              'Gerar relatórios de desempenho e melhorar seus resultados.',
              'Prevenir fraudes, cumprir obrigações legais e responder solicitações.',
            ]} />
            <Note>
              O tratamento é feito com base na execução do contrato, no seu consentimento e no legítimo interesse, conforme o art. 7º da LGPD.
            </Note>
          </Section>

          <Section id="compartilhamento" icon="share" title={sections[2].title}>
            <p>Não vendemos nem alugamos seus dados pessoais. Compartilhamos apenas quando necessário com:</p>
            <BulletList items={[
              'Provedores de hospedagem e banco de dados que operam a plataforma.',
              'Serviços de mensageria e e-mail usados para comunicação com você.',
              'Autoridades públicas, quando houver obrigação legal.',
            ]} />
            <p>Fornecedores recebem somente os dados necessários e são contratualmente obrigados a protegê-los.</p>
          </Section>

          <Section id="seguranca" icon="shield_lock" title={sections[3].title}>
            <p>Aplicamos medidas técnicas e administrativas para proteger suas informações, entre elas:</p>
            <BulletList items={[
              'Criptografia em trânsito (HTTPS) e senhas com hash irreversível.',
              'Controle de acesso por perfil e autenticação de usuário.',
              'Monitoramento de acessos e backup dos dados.',
            ]} />
            <p>
              Nenhum sistema é totalmente imune a incidentes. Em caso de vazamento relevante, notificaremos os titulares afetados
              e a Autoridade Nacional de Proteção de Dados (ANPD), conforme a legislação.
            </p>
          </Section>

          <Section id="retencao" icon="schedule" title={sections[4].title}>
            <p>
              Mantemos seus dados enquanto sua conta estiver ativa ou pelo período necessário para cumprir obrigações legais,
              fiscais e contratuais. Anúncios removidos podem permanecer por até 90 dias em backups, e registros de acesso
              são conservados pelo prazo legal de 6 meses.
            </p>
            <Note>
              Para excluir sua conta e seus dados, envie uma solicitação para {CONTACT_EMAIL}. Responderemos em até 15 dias.
            </Note>
          </Section>

          <Section id="direitos" icon="gavel" title={sections[5].title}>
            <p>A LGPD garante a você, a qualquer momento e gratuitamente:</p>
            <BulletList items={[
              'Confirmação de que tratamos seus dados e acesso a eles.',
              'Correção de dados incompletos, inexatos ou desatualizados.',
              'Anonimização, bloqueio ou eliminação de dados desnecessários.',
              'Portabilidade e informação sobre compartilhamentos.',
              'Revogação do consentimento e oposição a tratamentos.',
            ]} />
            <p>Para exercer esses direitos, use o e-mail da seção de contato. Podemos pedir uma confirmação de identidade para sua segurança.</p>
          </Section>

          <Section id="cookies" icon="cookie" title={sections[6].title}>
            <p>
              Usamos cookies e armazenamento local estritamente para manter sua sessão autenticada e lembrar preferências.
              Não utilizamos cookies de publicidade de terceiros no portal. Você pode limpar esses dados no navegador, mas isso
              encerrará sua sessão.
            </p>
          </Section>

          <Section id="menores" icon="child_care" title={sections[7].title}>
            <p>
              O Vitror Empresas é destinado a maiores de 18 anos. Não coletamos intencionalmente dados de crianças ou
              adolescentes. Se identificarmos esse tipo de dado, ele será excluído.
            </p>
          </Section>

          <Section id="alteracoes" icon="update" title={sections[8].title}>
            <p>
              Podemos atualizar esta política para refletir mudanças no serviço ou na legislação. A data de última atualização
              será sempre exibida no topo, e mudanças relevantes serão comunicadas no portal ou por e-mail.
            </p>
          </Section>

          <Section id="contato" icon="mail" title={sections[9].title}>
            <p>Dúvidas, solicitações ou reclamações sobre privacidade podem ser enviadas ao nosso encarregado de dados:</p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity self-start"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">mail</span>
              {CONTACT_EMAIL}
            </a>
            <p className="text-label-sm">
              Vitror Marketplace Regional · Eunápolis, Bahia, Brasil. Você também pode acionar a ANPD em gov.br/anpd.
            </p>
          </Section>
        </div>

        <footer className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm border-t border-outline-variant pt-gutter-lg pb-gutter-md">
          <p className="font-body text-label-sm text-on-surface-variant">© {new Date().getFullYear()} Vitror. Todos os direitos reservados.</p>
          <div className="flex items-center gap-gutter-md">
            <a href="#dados" className="font-label text-label-sm text-on-surface-variant hover:text-primary">Termos de uso</a>
            <Link to="/login" className="font-label text-label-sm text-primary hover:underline">Acessar portal</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}

function Section({ id, icon, title, children }: { id: string; icon: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg sm:p-6 flex flex-col gap-gutter-md">
      <div className="flex items-center gap-gutter-sm">
        <span className="w-8 h-8 rounded-lg bg-primary-container text-primary flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{icon}</span>
        </span>
        <h2 className="font-title text-title-md text-on-surface">{title}</h2>
      </div>
      <div className="flex flex-col gap-gutter-md font-body text-body-sm text-on-surface-variant [&_p]:text-body-sm">
        {children}
      </div>
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-gutter-sm">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-gutter-sm">
          <span className="material-symbols-outlined text-[18px] text-secondary mt-0.5 shrink-0" aria-hidden="true">check_circle</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-gutter-sm rounded-lg bg-surface-variant px-gutter-md py-gutter-sm">
      <span className="material-symbols-outlined text-[18px] text-on-surface-variant mt-0.5 shrink-0" aria-hidden="true">info</span>
      <p className="font-body text-label-sm text-on-surface-variant">{children}</p>
    </div>
  );
}
