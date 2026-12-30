import { Link } from 'react-router-dom';
import { LegalPage, Section } from '../components/LegalLayout';
import { APP_NAME, CONTACT_EMAIL, SUPPORT_WHATSAPP, SUPPORT_WHATSAPP_LABEL } from '../lib/legal';

const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`Olá! Preciso de ajuda com o ${APP_NAME}.`)}`;
const emailUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Suporte ${APP_NAME}`)}`;
const reportUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Denúncia de anúncio no ${APP_NAME}`)}`;

const contactCls = 'flex items-center gap-gutter-md rounded-lg border border-outline-variant bg-background px-gutter-md py-gutter-md hover:bg-surface-variant transition-colors min-w-0';
const linkCls = 'text-primary underline';

export default function SupportPage() {
  return (
    <LegalPage
      title="Suporte"
      icon="support_agent"
      subtitle={`Aplicativo ${APP_NAME} · br.com.vitror.app`}
      intro={`Precisa de ajuda com o ${APP_NAME}? Fale com a gente pelo WhatsApp ou por e-mail.`}
    >
      <Section id="contato" icon="chat" title="Fale conosco">
        <div className="grid gap-gutter-md sm:grid-cols-2">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={contactCls}>
            <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">chat</span>
            <span className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-on-surface-variant">WhatsApp</span>
              <span className="font-title text-title-md text-on-surface">{SUPPORT_WHATSAPP_LABEL}</span>
            </span>
          </a>
          <a href={emailUrl} className={contactCls}>
            <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">mail</span>
            <span className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-on-surface-variant">E-mail</span>
              <span className="font-title text-title-md text-on-surface break-all">{CONTACT_EMAIL}</span>
            </span>
          </a>
        </div>
      </Section>
      <Section id="anuncio" icon="directions_car" title="Dúvida sobre um veículo ou imóvel">
        <p>Preço, visita e negociação são tratados direto com a loja. Abra o anúncio no aplicativo e toque em Tenho interesse para falar com ela.</p>
      </Section>
      <Section id="denuncia" icon="flag" title="Denunciar um anúncio ou uma loja">
        <p>Viu um anúncio falso, ofensivo ou com informação errada? <a href={reportUrl} className={linkCls}>Envie um e-mail</a> com o nome da loja, o título do anúncio e o que há de errado.</p>
      </Section>
      <Section id="conta" icon="person" title="Conta e senha">
        <p>Não consegue entrar? Fale com a gente informando o e-mail da sua conta. Nunca envie sua senha.</p>
        <p>Para apagar sua conta e seus dados, use a página de <Link to="/excluir-conta" className={linkCls}>exclusão de conta</Link>.</p>
      </Section>
      <Section id="lojas" icon="storefront" title="Tem uma loja ou imobiliária?">
        <p>Cadastre e gerencie seus anúncios no <Link to="/login" className={linkCls}>portal do anunciante</Link>.</p>
      </Section>
    </LegalPage>
  );
}
