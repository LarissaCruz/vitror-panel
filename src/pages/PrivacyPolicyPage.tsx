import { Link } from 'react-router-dom';

const LAST_UPDATE = '18 de dezembro de 2026';
const APP_NAME = 'Vitror';
const PACKAGE_ID = 'br.com.vitror.app';
const APP_VERSION = '1.0.0';
const SITE_URL = 'https://vitror.com.br';
const CONTACT_EMAIL = 'contato@vitror.com.br';
const COPYRIGHT_YEAR = new Date().getFullYear();

type SafetyTag = 'Coletado' | 'Compartilhado' | 'Opcional' | 'Vinculado à identidade';

type SafetyRow = {
  icon: string;
  title: string;
  detail: string;
  tags: SafetyTag[];
};

const safetyRows: SafetyRow[] = [
  {
    icon: 'badge',
    title: 'Informações pessoais',
    detail: 'Nome de usuário e e-mail, informados no cadastro ou no login com Google. A senha é guardada apenas como hash no servidor.',
    tags: ['Coletado', 'Vinculado à identidade'],
  },
  {
    icon: 'monitoring',
    title: 'Atividade no app',
    detail: 'Favoritos, buscas salvas, anúncios e lojas visualizados, preferências e estado de leitura das notificações.',
    tags: ['Coletado', 'Vinculado à identidade'],
  },
  {
    icon: 'notifications',
    title: 'IDs do dispositivo',
    detail: 'Token de notificações push, usado para enviar alertas de preço, novos anúncios e avisos da conta.',
    tags: ['Coletado', 'Vinculado à identidade'],
  },
  {
    icon: 'chat',
    title: 'Mensagens',
    detail: 'A conversa com a loja acontece no WhatsApp, fora do app. O Vitror não lê nem armazena o conteúdo das mensagens.',
    tags: ['Compartilhado'],
  },
];

const notCollected = [
  'Localização em segundo plano ou envio de coordenadas aos servidores',
  'Fotos, câmera, microfone ou contatos do seu celular',
  'Dados de saúde, financeiros ou biométricos',
  'Histórico de navegação em outros apps',
];

const appDetails = [
  { label: 'Aplicativo', value: `${APP_NAME} (Android e iOS)` },
  { label: 'Pacote Android', value: PACKAGE_ID },
  { label: 'Versão', value: `${APP_VERSION} · versionCode 1` },
  { label: 'Desenvolvedor', value: 'Vitror Marketplace Regional' },
  { label: 'Site', value: SITE_URL, href: SITE_URL },
  { label: 'Contato', value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
  { label: 'Localização', value: 'Eunápolis, Bahia, Brasil' },
  { label: 'Público-alvo', value: '18 anos ou mais' },
  { label: 'Categoria na Play', value: 'Compras' },
];

const tagStyle: Record<SafetyTag, string> = {
  Coletado: 'bg-primary-container text-on-primary-container',
  Compartilhado: 'bg-warning-container text-on-warning-container',
  Opcional: 'bg-surface-variant text-on-surface-variant',
  'Vinculado à identidade': 'bg-secondary-container text-on-secondary-container',
};

const sections = [
  { id: 'app-site', icon: 'smartphone', title: 'App e site' },
  { id: 'dados', icon: 'database', title: 'Dados coletados' },
  { id: 'site', icon: 'public', title: 'Site e portal do anunciante' },
  { id: 'permissoes', icon: 'key', title: 'Permissões do app' },
  { id: 'uso', icon: 'target', title: 'Como usamos' },
  { id: 'compartilhamento', icon: 'share', title: 'Compartilhamento' },
  { id: 'seguranca', icon: 'shield_lock', title: 'Segurança e retenção' },
  { id: 'exclusao', icon: 'delete', title: 'Exclusão de conta' },
  { id: 'direitos', icon: 'gavel', title: 'Seus direitos (LGPD)' },
  { id: 'notificacoes', icon: 'notifications', title: 'Notificações' },
  { id: 'criancas', icon: 'child_care', title: 'Crianças e público' },
  { id: 'alteracoes', icon: 'update', title: 'Alterações' },
  { id: 'contato', icon: 'mail', title: 'Contato' },
];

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
              <span className="font-label text-label-lg text-on-surface truncate">{APP_NAME}</span>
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
                Aplicativo {APP_NAME} · {PACKAGE_ID} · Última atualização em {LAST_UPDATE}
              </p>
            </div>
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            O {APP_NAME} é um marketplace regional para encontrar veículos e terrenos de lojas e imobiliárias verificadas em
            Eunápolis/BA e região. Esta política vale para o <strong className="text-on-surface">aplicativo mobile</strong>, para o
            site <strong className="text-on-surface">vitror.com.br</strong> e para o portal do anunciante. Ela explica quais dados
            tratamos, por quê, como protegemos e como você pode exercer seus direitos, em conformidade com a Google Play e com a
            LGPD (Lei nº 13.709/2018).
          </p>
          <div className="flex flex-wrap gap-gutter-sm">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">lock</span>
              Dados criptografados em trânsito
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">block</span>
              Não vendemos seus dados
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-surface-variant text-on-surface-variant font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
              Exclusão no app e na web
            </span>
          </div>
        </section>

        <section aria-labelledby="app-details" className="bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="px-gutter-lg pt-gutter-lg pb-gutter-md">
            <h2 id="app-details" className="font-title text-title-md text-on-surface">Identificação do app e do site</h2>
            <p className="font-body text-body-sm text-on-surface-variant">Informações exibidas na ficha da Google Play Console.</p>
          </div>
          <dl className="border-t border-outline-variant divide-y divide-outline-variant">
            {appDetails.map((row) => (
              <div key={row.label} className="px-gutter-lg py-gutter-sm grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-gutter-md items-baseline">
                <dt className="font-label text-label-md text-on-surface-variant">{row.label}</dt>
                <dd className="font-body text-body-sm text-on-surface break-words">
                  {row.href ? <a href={row.href} className="text-primary hover:underline">{row.value}</a> : row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="seguranca-resumo" className="bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="px-gutter-lg pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-xs">
            <h2 id="seguranca-resumo" className="font-title text-title-md text-on-surface">Segurança dos dados</h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Resumo compatível com o formulário de Segurança dos dados da Google Play Console.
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
          <div className="px-gutter-lg py-gutter-md bg-surface-variant flex flex-col gap-gutter-xs">
            <p className="font-label text-label-md text-on-surface">O app não coleta:</p>
            <ul className="flex flex-col gap-1">
              {notCollected.map((item) => (
                <li key={item} className="flex items-start gap-gutter-sm font-body text-label-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px] mt-0.5 shrink-0" aria-hidden="true">block</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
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
          <Section id="app-site" icon="smartphone" title="App e site">
            <p>
              Esta política se aplica a três superfícies do {APP_NAME}:
            </p>
            <BulletList items={[
              `Aplicativo mobile ${APP_NAME} para Android e iOS (pacote ${PACKAGE_ID}), disponível na Google Play.`,
              `Site público ${SITE_URL}, onde os anúncios de veículos e terrenos são exibidos.`,
              'Portal do anunciante, usado por lojas e imobiliárias para publicar anúncios, gerenciar a vitrine e campanhas.',
            ]} />
            <p>
              O controlador dos dados é a Vitror Marketplace Regional, com sede em Eunápolis, Bahia, Brasil. Contato do
              encarregado de dados: <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">{CONTACT_EMAIL}</a>.
            </p>
          </Section>

          <Section id="dados" icon="database" title="Dados coletados">
            <p>No aplicativo, coletamos apenas o necessário para operar o serviço:</p>
            <BulletList items={[
              'Dados de conta: nome de usuário, e-mail, identificador da conta e data de criação. Senha apenas como hash no servidor.',
              'Dados de uso: favoritos, buscas salvas, itens visualizados, região de busca escolhida, preferência por alertas e notificações lidas.',
              'Dados do dispositivo: token de notificações push e informações técnicas mínimas para autenticação e registro de erros.',
              'Dados de autenticação: sessão e tokens guardados no armazenamento seguro do aparelho (Expo SecureStore).',
              'Localização (opcional): com sua permissão, a cidade atual é identificada no aparelho e salva localmente para priorizar anúncios próximos. As coordenadas não são enviadas aos servidores.',
            ]} />
            <Note>
              Favoritos, usuário e itens recentes também ficam salvos localmente no aparelho (AsyncStorage). A cidade e o raio de
              busca não são enviados à API.
            </Note>
          </Section>

          <Section id="site" icon="public" title="Site e portal do anunciante">
            <p>
              No site e no portal do anunciante, além dos dados de conta, tratamos as informações que a loja publica:
              nome da loja, descrição, endereço, cidade/UF, WhatsApp, CRECI, imagens de perfil e capa, fotos e dados dos
              anúncios. Esses dados ficam visíveis publicamente quando vinculados a um anúncio.
            </p>
            <p>
              Usamos cookies e armazenamento local apenas para manter sua sessão autenticada e lembrar preferências. Não usamos
              cookies de publicidade de terceiros.
            </p>
          </Section>

          <Section id="permissoes" icon="key" title="Permissões do app">
            <BulletList items={[
              'Notificações (POST_NOTIFICATIONS): solicitada em tempo de execução para enviar alertas de preço e avisos. Pode ser negada ou desativada a qualquer momento.',
              'Localização (opcional): em primeiro plano, com sua permissão, para identificar sua cidade e priorizar anúncios próximos. As coordenadas não são enviadas aos servidores e o app não acessa localização em segundo plano.',
              'Internet e vibração: necessárias para carregar anúncios e autenticar sua conta.',
              'O app não usa câmera, microfone, contatos ou acesso a fotos do seu celular.',
            ]} />
          </Section>

          <Section id="uso" icon="target" title="Como usamos">
            <BulletList items={[
              'Criar e autenticar sua conta, inclusive pelo login com Google.',
              'Salvar favoritos, buscas e preferências e personalizar sua experiência.',
              'Enviar alertas de preço, novos anúncios e avisos da conta.',
              'Exibir anúncios de lojas verificadas e conectar você ao WhatsApp do anunciante.',
              'Prestar suporte, prevenir fraudes, manter a segurança e cumprir obrigações legais.',
            ]} />
            <Note>
              O tratamento se apoia na execução do contrato, no seu consentimento e no legítimo interesse, conforme o art. 7º da LGPD.
            </Note>
          </Section>

          <Section id="compartilhamento" icon="share" title="Compartilhamento">
            <p>Não vendemos nem alugamos seus dados. Compartilhamos apenas quando necessário com:</p>
            <BulletList items={[
              'Lojas e imobiliárias anunciantes, somente quando você inicia uma conversa pelo WhatsApp.',
              'Provedores de infraestrutura, hospedagem, login Google e serviço de push, que tratam dados em nosso nome.',
              'Autoridades públicas, quando houver obrigação legal.',
            ]} />
            <p>Fornecedores recebem somente os dados necessários e são contratualmente obrigados a protegê-los.</p>
          </Section>

          <Section id="seguranca" icon="shield_lock" title="Segurança e retenção">
            <p>Aplicamos medidas técnicas e administrativas para proteger suas informações:</p>
            <BulletList items={[
              'HTTPS em todas as comunicações e senhas armazenadas com hash irreversível.',
              'Sessão e tokens no armazenamento seguro do dispositivo.',
              'Controle de acesso por perfil, monitoramento e backup dos dados.',
            ]} />
            <p>
              Mantemos seus dados enquanto a conta existir ou pelo período necessário para cumprir obrigações legais, fiscais
              e contratuais. Registros de acesso são conservados pelo prazo legal de 6 meses. Após a exclusão, backups podem
              reter os dados por até 90 dias.
            </p>
            <p>
              Nenhum sistema é totalmente imune a incidentes. Em caso de vazamento relevante, notificaremos os titulares
              afetados e a ANPD, conforme a legislação.
            </p>
          </Section>

          <Section id="exclusao" icon="delete" title="Exclusão de conta">
            <p>Você pode excluir sua conta e seus dados de duas formas:</p>
            <BulletList items={[
              'Pelo app: Perfil → Excluir minha conta → confirmar em Excluir.',
              `Pela web: envie um e-mail para ${CONTACT_EMAIL} com o assunto "Exclusão de conta", a partir do endereço cadastrado.`,
            ]} />
            <p>
              A conta é apagada do servidor e a sessão, favoritos e preferências salvos no dispositivo são removidos.
              Responderemos em até 30 dias após confirmar sua identidade. Registros exigidos por lei podem ser mantidos
              pelo prazo legal, com acesso restrito.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=Exclus%C3%A3o%20de%20conta`}
              className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity self-start"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
              Solicitar exclusão por e-mail
            </a>
          </Section>

          <Section id="direitos" icon="gavel" title="Seus direitos (LGPD)">
            <p>A LGPD garante a você, a qualquer momento e gratuitamente:</p>
            <BulletList items={[
              'Confirmação de tratamento e acesso aos seus dados.',
              'Correção de dados incompletos, inexatos ou desatualizados.',
              'Anonimização, bloqueio ou eliminação de dados desnecessários.',
              'Portabilidade e informação sobre compartilhamentos.',
              'Revogação do consentimento e oposição a tratamentos.',
            ]} />
            <p>Para exercer esses direitos, use o e-mail da seção de contato. Podemos pedir confirmação de identidade para sua segurança.</p>
          </Section>

          <Section id="notificacoes" icon="notifications" title="Notificações">
            <p>
              Você pode desativar as notificações nas configurações do Android ou dentro do app, em Meu perfil → Alertas de preço.
              A desativação não impede o uso das demais funcionalidades.
            </p>
          </Section>

          <Section id="criancas" icon="child_care" title="Crianças e público">
            <p>
              O {APP_NAME} é destinado a maiores de 18 anos e não é direcionado a menores de 13 anos. Não coletamos
              intencionalmente dados de crianças ou adolescentes. Se identificarmos esse tipo de dado, ele será excluído.
            </p>
          </Section>

          <Section id="alteracoes" icon="update" title="Alterações">
            <p>
              Podemos atualizar esta política para refletir mudanças no serviço ou na legislação. A data de última atualização
              será sempre exibida no topo, e mudanças relevantes serão comunicadas no aplicativo ou por e-mail.
            </p>
          </Section>

          <Section id="contato" icon="mail" title="Contato">
            <p>Dúvidas, solicitações ou reclamações sobre privacidade podem ser enviadas ao nosso encarregado de dados:</p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-95 transition-opacity self-start"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">mail</span>
              {CONTACT_EMAIL}
            </a>
            <p className="text-label-sm">
              Vitror Marketplace Regional · Eunápolis, Bahia, Brasil · {SITE_URL}. Você também pode acionar a ANPD em gov.br/anpd.
            </p>
          </Section>
        </div>

        <footer className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm border-t border-outline-variant pt-gutter-lg pb-gutter-md">
          <p className="font-body text-label-sm text-on-surface-variant">© {COPYRIGHT_YEAR} Vitror. Todos os direitos reservados.</p>
          <div className="flex items-center gap-gutter-md">
            <a href="#app-site" className="font-label text-label-sm text-on-surface-variant hover:text-primary">App e site</a>
            <a href="#exclusao" className="font-label text-label-sm text-on-surface-variant hover:text-primary">Exclusão de conta</a>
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
