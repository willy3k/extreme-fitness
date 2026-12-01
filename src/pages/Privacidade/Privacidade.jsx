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

        <h2>Dados de alunos e do aplicativo</h2>
        <p>Quando a recepção matricula um aluno, registra nome, e-mail, telefone, unidade, plano, situação e datas de matrícula e vencimento, e cria o acesso ao aplicativo. No app, podem ser registrados dados de treinos, reservas, recordes e avaliações físicas, como peso, percentual de gordura e massa magra.</p>
        <p>Os dados de avaliação física são pessoais e podem ser considerados dados sensíveis. A academia deve definir e informar a base legal e o prazo de conservação aplicáveis antes de usar esses recursos. O acesso pelo app é limitado ao próprio aluno e à equipe autorizada.</p>

        <h2>Para que usamos</h2>
        <ul>
          <li>Entrar em contato para agendar e confirmar sua aula experimental.</li>
          <li>Responder suas dúvidas sobre planos e horários.</li>
          <li>Administrar a matrícula e permitir o acesso do aluno à agenda, aos treinos e às informações da própria conta.</li>
        </ul>
        <p>Para pedidos de aula experimental, a base legal é o consentimento (art. 7º, I, da LGPD), dado ao marcar a caixa no formulário. A base legal para dados de matrícula e, especialmente, avaliações físicas deve ser confirmada pela academia antes da publicação.</p>

        <h2>Por quanto tempo guardamos</h2>
        <p>Até 12 meses após o contato, ou até você pedir para apagar. Se você se matricular, os dados passam a seguir o contrato de matrícula.</p>

        <h2>Com quem compartilhamos</h2>
        <p>Não vendemos seus dados. Eles ficam no banco de dados da academia (Supabase). A equipe autorizada pode administrar os cadastros; no aplicativo, cada aluno acessa apenas os próprios dados.</p>

        <h2>Seus direitos</h2>
        <p>Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados, ou retirar seu consentimento. Basta chamar no direct do Instagram <Direct /> ou falar na recepção da sua unidade.</p>

        <h2>Segurança</h2>
        <p>O site usa conexão criptografada (HTTPS), o acesso ao painel é protegido por senha e os dados são guardados apenas o tempo necessário.</p>

        <p><a href="/">Voltar ao site</a></p>
      </main>
    </>
  );
}
