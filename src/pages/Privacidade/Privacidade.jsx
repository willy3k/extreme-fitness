import '../Admin/admin.css';
import { useEffect } from 'react';
import { DIRECT } from '../../lib/dados.js';

// Texto de exemplo do projeto conceito: revisar com o dono (e, se possível, com um advogado) antes de publicar.
// Ao mudar o texto, mude também POLITICA_VERSAO em src/lib/dados.js.
const Direct = () => <a href={DIRECT} target="_blank" rel="noopener noreferrer">@xtremefitnessacademiasx</a>;

export default function Privacidade() {
  useEffect(() => { document.title = 'Política de privacidade | Xtreme Fitness'; }, []);
  return (
    <>
      <header className="topo">
        <div className="topo-dentro">
          <a className="marca" href="/"><span className="marca-x">X</span>TREME <span className="marca-fit">FITNESS</span></a>
          <a className="botao botao-pequeno" href="/#aula-gratis">Aula grátis</a>
        </div>
      </header>
      <main className="pagina-texto">
        <h1>Política de privacidade</h1>
        <p>Última atualização: 30/11/2026. <strong>Esboço:</strong> texto de exemplo do projeto conceito, a revisar com a academia.</p>

        <h2>Quem cuida dos seus dados</h2>
        <p>Rede Xtreme Fitness Academias: Xtreme 1 (Av. Juscelino Kubitschek, Cupira-PE), Xtreme 2 (Av. Sete de Setembro, 339, Centro, Lagoa dos Gatos-PE), Xtreme 3 (Rua dos Correios, Cupira-PE) e Xtreme 4 (Final da Rua 21 de Abril, Agrestina-PE). Contato para assuntos de dados pessoais: direct do Instagram <Direct />.</p>

        <h2>Quais dados coletamos no site</h2>
        <ul>
          <li>Quando você pede uma aula experimental: nome, WhatsApp, e-mail (se informar), unidade, modalidade, período e dia de preferência e a mensagem que escrever.</li>
          <li>De qual anúncio ou link você chegou (quando houver), para sabermos quais campanhas funcionam.</li>
        </ul>
        <p>O site não usa cookies de propaganda nem ferramentas de rastreamento de terceiros.</p>

        <h2>Para que usamos</h2>
        <ul>
          <li>Entrar em contato para agendar e confirmar sua aula experimental.</li>
          <li>Responder suas dúvidas sobre planos e horários.</li>
        </ul>
        <p>Base legal: seu consentimento (art. 7º, I, da LGPD), dado ao marcar a caixa no formulário.</p>

        <h2>Por quanto tempo guardamos</h2>
        <p>Até 12 meses após o contato, ou até você pedir para apagar. Se você se matricular, os dados passam a seguir o contrato de matrícula.</p>

        <h2>Com quem compartilhamos</h2>
        <p>Não vendemos seus dados. Eles ficam no banco de dados da academia (Supabase) e só a equipe tem acesso.</p>

        <h2>Seus direitos</h2>
        <p>Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados, ou retirar seu consentimento. Basta chamar no direct do Instagram <Direct /> ou falar na recepção da sua unidade.</p>

        <h2>Segurança</h2>
        <p>O site usa conexão criptografada (HTTPS), o acesso ao painel é protegido por senha e os dados são guardados apenas o tempo necessário.</p>

        <p><a href="/">Voltar ao site</a></p>
      </main>
    </>
  );
}
