import { Link } from 'react-router-dom';
import { BulletList, LegalPage, Section } from '../components/LegalLayout';
import { APP_NAME, COMPANY_ADDRESS, COMPANY_NAME, CONTACT_EMAIL, LEGAL_UPDATE } from '../lib/legal';

export default function TermsPage() {
  return (
    <LegalPage
      title="Termos de Uso"
      icon="description"
      subtitle={`Última atualização em ${LEGAL_UPDATE}`}
      intro={`Estes termos valem para o aplicativo ${APP_NAME}, o site e o portal do anunciante. Ao criar uma conta ou usar o serviço, você concorda com eles.`}
    >
      <Section id="servico" icon="storefront" title="O que é o serviço">
        <p>O {APP_NAME} é uma vitrine regional de veículos e imóveis. As lojas e imobiliárias publicam os anúncios, e você fala diretamente com elas pelo WhatsApp.</p>
        <p>O {APP_NAME} não vende, não compra, não intermedeia pagamentos e não participa da negociação entre você e o anunciante.</p>
      </Section>
      <Section id="conta" icon="person" title="Sua conta">
        <BulletList items={[
          'O serviço é destinado a maiores de 18 anos.',
          'Você pode navegar sem conta. Para sincronizar favoritos e receber avisos, é preciso se cadastrar.',
          'Informe dados verdadeiros e mantenha sua senha em segredo. Você responde pelo uso feito com a sua conta.',
        ]} />
      </Section>
      <Section id="anunciantes" icon="sell" title="Regras para anunciantes">
        <BulletList items={[
          'Anuncie apenas veículos e imóveis que você tem autorização para vender ou alugar.',
          'Preço, fotos, descrição e situação do bem devem ser verdadeiros e estar atualizados. Pause ou marque como vendido o que não estiver mais disponível.',
          'Use somente fotos e textos seus ou que você tenha direito de usar, inclusive ao importar anúncios de outro site.',
          'Ao publicar, você autoriza o Vitror a exibir o anúncio no aplicativo, no site e nas divulgações do serviço enquanto ele estiver ativo.',
          'O anunciante responde pelo conteúdo do anúncio e pela negociação com o interessado.',
        ]} />
      </Section>
      <Section id="proibido" icon="block" title="O que não é permitido">
        <BulletList items={[
          'Anúncios falsos, enganosos, ilegais ou de bens com origem irregular.',
          'Passar-se por outra pessoa ou empresa.',
          'Enviar spam, copiar dados em massa ou tentar burlar a segurança do serviço.',
        ]} />
        <p>Conteúdos e contas que descumpram estas regras podem ser removidos ou suspensos.</p>
      </Section>
      <Section id="cuidados" icon="shield" title="Cuidados antes de fechar negócio">
        <p>Visite o bem, confira a documentação e desconfie de pedidos de pagamento antecipado. As informações dos anúncios são de responsabilidade de quem anuncia.</p>
      </Section>
      <Section id="responsabilidade" icon="gavel" title="Disponibilidade e responsabilidade">
        <p>Trabalhamos para manter o serviço no ar, mas ele pode ficar indisponível para manutenção ou por falhas de terceiros. Nada nestes termos limita direitos garantidos pelo Código de Defesa do Consumidor.</p>
      </Section>
      <Section id="encerramento" icon="delete" title="Encerramento da conta">
        <p>
          Você pode excluir sua conta quando quiser, pelo aplicativo ou pela página{' '}
          <Link to="/excluir-conta" className="text-primary hover:underline">Exclusão de conta</Link>. O tratamento dos seus dados está descrito na{' '}
          <Link to="/privacidade" className="text-primary hover:underline">Política de Privacidade</Link>.
        </p>
      </Section>
      <Section id="alteracoes" icon="update" title="Mudanças e lei aplicável">
        <p>Podemos atualizar estes termos; a data no topo indica a versão atual. Aplicam-se as leis do Brasil, e o consumidor pode acionar a Justiça na cidade onde mora.</p>
      </Section>
      <Section id="contato" icon="mail" title="Contato">
        <p>{COMPANY_NAME} · {COMPANY_ADDRESS} · <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">{CONTACT_EMAIL}</a></p>
      </Section>
    </LegalPage>
  );
}
