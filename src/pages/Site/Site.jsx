import './site.css';
import { useEffect, useRef, useState } from 'react';
import { DIRECT, INSTAGRAM, PLANOS, UNIDADES } from '../../lib/dados.js';
import { iniciarCena } from './cena3d.js';
import { ligarEfeitos } from './efeitos.js';
import FormAula from './FormAula.jsx';
import Calculadoras from './Calculadoras.jsx';

const externo = { target: '_blank', rel: 'noopener noreferrer' };
const mapa = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

const PERGUNTAS = [
  ['Posso treinar em qualquer unidade?', 'Sim. Aluno Xtreme tem livre acesso às 4 unidades: Xtreme 1 e 3 em Cupira, Xtreme 2 em Lagoa dos Gatos e Xtreme 4 em Agrestina.'],
  ['As aulas coletivas são pagas à parte?', 'Não. Ritbox, Step + Funcional e Dança estão inclusas no plano. Na Xtreme 2 também tem Zumba, Jump, Localizada e Jiu-Jítsu.'],
  ['Quais são as formas de pagamento?', 'À vista, Pix ou cartão de crédito (consulte a taxa do cartão na recepção).'],
  ['Qual o horário de funcionamento?', 'Cada unidade tem o seu. A Xtreme 4, em Agrestina, abre às 4h30 e também no domingo de manhã. Veja todos os horários em Unidades.'],
  ['A aula experimental é grátis?', 'Sim. Preencha o formulário e a equipe da unidade chama você no WhatsApp para marcar o dia.'],
  ['Nunca treinei. Vou ficar perdido?', 'Não. Os professores montam o seu treino e acompanham no salão, e o treino fica no seu celular pelo app.'],
];

function Cena3D() {
  const tela = useRef(null);
  useEffect(() => {
    try {
      return iniciarCena(tela.current);
    } catch (erro) {
      // Sem WebGL: a página segue com o fundo estático.
      console.warn('3D desligado:', erro);
      document.documentElement.classList.add('sem3d');
      return undefined;
    }
  }, []);
  return <canvas id="cena3d" ref={tela} aria-hidden="true" />;
}

function Topo() {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (!aberto) return undefined;
    const fechar = (e) => { if (e.key === 'Escape' || (e.type === 'click' && !e.target.closest('#menu, #botao-menu'))) setAberto(false); };
    document.addEventListener('keydown', fechar);
    document.addEventListener('click', fechar);
    return () => { document.removeEventListener('keydown', fechar); document.removeEventListener('click', fechar); };
  }, [aberto]);
  const fecharAoClicar = (e) => { if (e.target.closest('a')) setAberto(false); };

  return (
    <header className="topo" id="topo">
      <div className="wrap">
        <a className="marca" href="#hero" aria-label="Xtreme Fitness, início"><img src="/logo-xtreme.svg" alt="Xtreme Fitness" width="181" height="44" /></a>
        <button className="botao-menu" id="botao-menu" type="button" aria-expanded={aberto} aria-controls="menu" aria-label="Menu" onClick={() => setAberto(!aberto)}>
          <span /><span /><span />
        </button>
        <nav className={`menu${aberto ? ' aberto' : ''}`} id="menu" aria-label="Seções" onClick={fecharAoClicar}>
          <a href="#rede">Unidades</a>
          <a href="#planos">Planos</a>
          <a href="#beneficios">Aulas</a>
          <a href="#calculadoras">Calculadoras</a>
          <a href="#perguntas">Dúvidas</a>
          <a href="/app/">App do aluno</a>
          <a className="bt peq" href="#aula-gratis">Aula grátis</a>
        </nav>
      </div>
    </header>
  );
}

function Mapa() {
  return (
    <svg viewBox="0 0 420 330" role="img" aria-labelledby="t-mapa">
      <title id="t-mapa">Mapa ilustrativo das 4 unidades: Agrestina, Cupira (2 unidades) e Lagoa dos Gatos</title>
      <defs><pattern id="gr" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#1f1f25" strokeWidth="1" /></pattern></defs>
      <rect width="420" height="330" fill="url(#gr)" />
      <path d="M40 300 C90 230 70 170 130 120 S250 40 380 30" stroke="#24242b" strokeWidth="18" fill="none" strokeLinecap="round" />
      {['M200 60 L150 220', 'M200 60 L188 236', 'M150 220 L188 236', 'M188 236 L290 268', 'M150 220 L290 268'].map((d) => <path key={d} className="lig" d={d} />)}
      {[[200, 60, ''], [150, 220, 'd1'], [188, 236, 'd2'], [290, 268, 'd3']].map(([cx, cy, d]) => (
        <g key={cx}><circle className={`pulso ${d}`} cx={cx} cy={cy} r="8" /><circle cx={cx} cy={cy} r="8" fill="#e10600" /></g>
      ))}
      <text x="216" y="56" fontSize="20">AGRESTINA</text><text className="t2" x="216" y="76" fontSize="13">Xtreme 4</text>
      <text x="40" y="196" fontSize="20">CUPIRA</text><text className="t2" x="40" y="214" fontSize="13">Xtreme 1 e 3</text>
      <text x="238" y="302" fontSize="20">LAGOA DOS GATOS</text><text className="t2" x="238" y="320" fontSize="13">Xtreme 2</text>
      <text className="t3" x="20" y="32" fontSize="12">AGRESTE · PERNAMBUCO</text>
    </svg>
  );
}

const FAIXA1 = 'Vem ser Xtreme ✕ Treino sem limites ✕ '.repeat(3);
const FAIXA2 = 'Disciplina • Foco • Resultado • '.repeat(3);

export default function Site() {
  useEffect(() => ligarEfeitos(), []);

  return (
    <>
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <div id="prog" aria-hidden="true" />
      <Cena3D />
      <Topo />

      <main id="conteudo" tabIndex={-1}>
        <section id="hero" data-st="0" aria-labelledby="t-hero">
          <div className="wrap">
            <p className="tag">Rede de academias · Agreste de PE</p>
            <h1 id="t-hero">
              <span><i>Disciplina<b className="ponto">.</b></i></span>
              <span><i>Foco<b className="ponto">.</b></i></span>
              <span><i className="vm">Resultado.</i></span>
            </h1>
            <p className="sub">Há mais de 10 anos ajudando você a alcançar seus objetivos. Quatro unidades, um só plano: treine em qualquer Xtreme.</p>
            <div className="acoes">
              <a className="bt" href="#aula-gratis">Agendar aula grátis</a>
              <a className="bt vazio" href="#planos">Ver planos</a>
            </div>
            <div className="numeros">
              <div><b>10<em>+</em></b><small>anos de estrada</small></div>
              <div><b>4</b><small>unidades</small></div>
              <div><b><em>R$</em>50</b><small>por mês no anual</small></div>
            </div>
          </div>
          <div className="rola" aria-hidden="true">Role</div>
        </section>

        <div className="faixas" aria-hidden="true">
          <div className="fx fx1"><div>{FAIXA1}</div><div>{FAIXA1}</div></div>
          <div className="fx fx2"><div>{FAIXA2}</div><div>{FAIXA2}</div></div>
        </div>

        <section id="rede" data-st="1" aria-labelledby="t-rede">
          <div className="wrap">
            <p className="tag rv">Nossas unidades</p>
            <h2 className="rv" id="t-rede">Mais que uma academia,<br /><span className="vm">é a sua rede!</span></h2>
            <p className="sub rv">Aluno Xtreme tem livre acesso em todas as unidades. Treinou em Cupira de manhã, pode treinar em Agrestina à noite.</p>
            <div className="rede">
              <div className="painel mapa rv"><Mapa /></div>
              <div className="unidades">
                {UNIDADES.map((u) => (
                  <article className="painel uni rv" key={u.id}>
                    <span className="n" aria-hidden="true">{u.numero}</span>
                    <p className="cid">{u.cidade}</p>
                    <h3>{u.nome}</h3>
                    <address>{u.endereco}</address>
                    <dl>{u.horarios.map(([d, h]) => [<dt key={`${d}t`}>{d}</dt>, <dd key={`${d}d`}>{h}</dd>])}</dl>
                    <p className="links">
                      <a href={mapa(u.mapa)} {...externo}>Ver no mapa →</a>
                      <a href={`https://www.instagram.com/${u.instagram}/`} {...externo}>@{u.instagram}</a>
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="planos" data-st="2" aria-labelledby="t-planos">
          <div className="wrap">
            <p className="tag rv">Escolha o seu plano</p>
            <h2 className="rv" id="t-planos">Quanto mais tempo,<br /><span className="vm">menos você paga.</span></h2>
            <p className="sub rv">Todos os planos dão livre acesso às 4 unidades e às aulas coletivas.</p>
            <div className="planos">
              {PLANOS.map((p) => {
                const economia = (70 - p.mes) * p.meses;
                return (
                  <div className={`painel plano rv${p.destaque ? ' top' : ''}`} key={p.nome}>
                    {p.destaque && <p className="selo">Melhor preço</p>}
                    <h3>{p.nome}</h3>
                    <p className="dur">{p.meses} {p.meses === 1 ? 'mês' : 'meses'}</p>
                    <p className="preco"><sup>R$</sup><span className="num" data-v={p.mes}>{p.mes}</span><small>,00</small></p>
                    <p className="mes">por mês</p>
                    <p className="tot">Total R$ {p.mes * p.meses}</p>
                    {economia > 0 && <p className="eco">Economia R$ {economia}</p>}
                  </div>
                );
              })}
            </div>
            <p className="pag rv">Pagamento à vista, Pix ou cartão de crédito (consultar taxa). Economia comparada a pagar o mensal pelo mesmo período.</p>
          </div>
        </section>

        <section id="beneficios" data-st="3" aria-labelledby="t-bens">
          <div className="wrap">
            <p className="tag rv">Por que Xtreme</p>
            <h2 className="rv" id="t-bens">Treino sem limites.</h2>
            <div className="bens">
              <div className="painel bem rv">
                <svg className="ic" viewBox="0 0 54 54" fill="none" stroke="#e10600" strokeWidth="3.5" aria-hidden="true"><circle cx="16" cy="18" r="6" /><circle cx="38" cy="18" r="6" /><path d="M5 44c2-9 7-13 11-13s9 4 11 13M27 44c2-9 7-13 11-13s9 4 11 13" /></svg>
                <h3>Aulas coletivas grátis</h3>
                <p>Inclusas no plano, sem pagar nada a mais. Zumba, Jump, Localizada e Jiu-Jítsu na Xtreme 2.</p>
                <ul className="chips">{['Ritbox', 'Step + Funcional', 'Dança', 'Zumba', 'Jump', 'Localizada', 'Jiu-Jítsu'].map((a) => <li key={a}>{a}</li>)}</ul>
              </div>
              <div className="painel bem rv">
                <svg className="ic" viewBox="0 0 54 54" fill="none" stroke="#e10600" strokeWidth="3.5" aria-hidden="true"><rect x="15" y="4" width="24" height="46" rx="4" /><path d="M23 42h8M21 20l5 5 9-10" /></svg>
                <h3>App do aluno</h3>
                <p>Treino no celular, reserva de aulas, recordes e check-in na catraca.</p>
                <a className="mais" href="/app/">Ver o app →</a>
              </div>
              <div className="painel bem lista rv">
                <svg className="ic" viewBox="0 0 54 54" fill="none" stroke="#e10600" strokeWidth="3.5" aria-hidden="true"><path d="M4 27h46M10 17v20M16 13v28M44 17v20M38 13v28" /></svg>
                <h3>Na rede toda</h3>
                <ul><li>Livre acesso às 4 unidades</li><li>Estrutura completa</li><li>Professores qualificados</li></ul>
              </div>
            </div>
          </div>
        </section>

        <section id="aula-gratis" data-st="4" aria-labelledby="t-aula">
          <div className="wrap aula">
            <div>
              <p className="tag rv">Aula experimental</p>
              <h2 className="rv" id="t-aula">Agende sua<br /><span className="vm">aula grátis.</span></h2>
              <p className="sub rv">Preencha em 30 segundos. A equipe da unidade escolhida chama você no WhatsApp para confirmar o horário.</p>
              <ol className="passos rv">
                <li><b>1</b>Escolha a unidade</li>
                <li><b>2</b>A gente confirma no WhatsApp</li>
                <li><b>3</b>Vem treinar</li>
              </ol>
            </div>
            <FormAula />
          </div>
        </section>

        <section id="calculadoras" data-st="5" aria-labelledby="t-calc">
          <div className="wrap">
            <p className="tag rv">Ferramentas grátis</p>
            <h2 className="rv" id="t-calc">Calcule em segundos.</h2>
            <Calculadoras />
            <p className="nota rv">Valores aproximados. Para um plano certo para você, fale com os professores da sua unidade.</p>
          </div>
        </section>

        <section id="perguntas" data-st="6" aria-labelledby="t-faq">
          <div className="wrap">
            <p className="tag rv">Perguntas frequentes</p>
            <h2 className="rv" id="t-faq">Tire suas dúvidas.</h2>
            <div className="faq">
              {PERGUNTAS.map(([p, r]) => <details className="painel rv" key={p}><summary>{p}</summary><p>{r}</p></details>)}
            </div>
          </div>
        </section>

        <section id="vem" data-st="7" aria-labelledby="t-vem">
          <div className="wrap">
            <p className="tag centro rv">#VemSerXtreme</p>
            <h2 className="big rv" id="t-vem">Vem ser<br /><em>Xtreme</em></h2>
            <p className="sub rv">Escolha a unidade mais perto e comece amanhã às 5h.</p>
            <div className="acoes centro rv">
              <a className="bt" href="#aula-gratis">Agendar aula grátis</a>
              <a className="bt vazio" href={DIRECT} {...externo}>Chamar no direct</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <div className="wrap">
          <img src="/logo-xtreme.svg" alt="Xtreme Fitness" width="190" height="46" />
          <nav aria-label="Rodapé">
            <a href={INSTAGRAM} {...externo}>Instagram</a>
            <a href={DIRECT} {...externo}>Direct</a>
            <a href="/app/">App do aluno</a>
            <a href="/privacidade">Privacidade</a>
          </nav>
          <p><strong className="aviso">Projeto conceito · esboço</strong> Proposta de site e app apresentada à Xtreme Fitness. Não é o site oficial da rede.</p>
          <p>© {new Date().getFullYear()} Xtreme Fitness Academias · Cupira, Lagoa dos Gatos e Agrestina (PE)</p>
        </div>
      </footer>
    </>
  );
}
