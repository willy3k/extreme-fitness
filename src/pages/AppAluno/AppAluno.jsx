import './app.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DIRECT, UNIDADES } from '../../lib/dados.js';
import { supabase } from '../../lib/supabase.js';
import * as api from './apiSupabase.js';

// ---------- utilidades ----------
const CAMINHOS = {
  casa: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>,
  agenda: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  haltere: <path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" />,
  trofeu: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" /></>,
  pessoa: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  sino: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></>,
  whats: <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z" />,
  qr: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h1M20 14h1" /></>,
  esquerda: <path d="M15 18l-6-6 6-6" />,
  direita: <path d="M9 18l6-6-6-6" />,
  coracao: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" />,
  vazio: <><circle cx="12" cy="12" r="8" /><path d="M6 18L18 6" /></>,
};
const Icone = ({ nome }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{CAMINHOS[nome]}</svg>;

const num = (n, casas = 1) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: casas });
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const deIso = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
const dataCurta = (iso) => iso ? deIso(iso.slice(0, 10)).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—';
const unidadeDe = (id) => UNIDADES.find((unidade) => unidade.id === id)?.nome || id;
const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const Barra = ({ pct, ...resto }) => <div className="barra-progresso" {...resto}><span style={{ width: `${pct}%` }} /></div>;

function BotaoInstalarApp({ instalado, onInstalar, mensagem }) {
  if (instalado) return null;
  return (
    <div className="instalar-app">
      <button type="button" className="botao-app botao-app-largo" onClick={onInstalar}>Instalar o app</button>
      {mensagem && <p className="suave" role="status">{mensagem}</p>}
    </div>
  );
}

// Carrega dados de uma função assíncrona; recarrega quando "chave" muda.
function useDados(carregar, chave) {
  const [estado, setEstado] = useState({ dados: undefined, erro: null }); // undefined = carregando
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    let ativo = true;
    setEstado({ dados: undefined, erro: null });
    carregar().then((dados) => ativo && setEstado({ dados, erro: null }), (erro) => ativo && setEstado({ dados: undefined, erro }));
    return () => { ativo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, versao]);
  return { ...estado, recarregar: () => setVersao((v) => v + 1) };
}

function Carregando({ erro, recarregar }) {
  if (!erro) return <p className="suave carregando">Carregando…</p>;
  return <div className="erro-tela"><p>{erro.message || 'Algo deu errado.'}</p><button type="button" className="botao-app" onClick={recarregar}>Tentar de novo</button></div>;
}

// ---------- telas ----------
function Inicio({ avisar }) {
  const { dados, erro, recarregar } = useDados(() => Promise.all([api.perfil(), api.timeline()]), 'inicio');
  const [curtindo, setCurtindo] = useState(null);
  if (!dados) return <Carregando erro={erro} recarregar={recarregar} />;
  const [perfil, posts] = dados;
  const meta = 20;
  const curtir = async (post) => {
    setCurtindo(post.id);
    try {
      await api.definirCurtida(post.id, !post.curtido);
      recarregar();
    } catch (falha) {
      avisar(falha.message || 'Não foi possível registrar a curtida.');
    } finally {
      setCurtindo(null);
    }
  };
  return (
    <>
      <section className="cartao boas-vindas">
        <p className="suave">Olá, {perfil.nome.split(' ')[0]}!</p>
        <strong>{perfil.treinosNoMes} treinos este mês</strong>
        <Barra pct={Math.min(100, Math.round((perfil.treinosNoMes / meta) * 100))} role="progressbar" aria-valuemin={0} aria-valuemax={meta} aria-valuenow={perfil.treinosNoMes} aria-label="Meta de treinos do mês" />
        <p className="suave">Meta do mês: faltam {Math.max(0, meta - perfil.treinosNoMes)} treinos para chegar a {meta}.</p>
      </section>
      <h2 className="titulo-secao">Mural da academia</h2>
      {posts.map((p) => (
        <article className="cartao post" key={p.id}>
          <div className="post-topo">
            <div className="post-logo" aria-hidden="true">X</div>
            <div><p className="post-autor">{p.autor}</p><p className="suave">{new Date(p.data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</p></div>
          </div>
          <h3>{p.titulo}</h3>
          <p>{p.texto}</p>
          <div className="post-acoes"><button type="button" aria-pressed={p.curtido} disabled={curtindo === p.id} onClick={() => curtir(p)}><Icone nome="coracao" />{p.curtido ? 'Curtido' : 'Curtir'}</button></div>
        </article>
      ))}
    </>
  );
}

function Agenda({ param, avisar }) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const sel = param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? deIso(param) : hoje;
  const iso = isoLocal(sel);
  const { dados: aulas, erro, recarregar } = useDados(() => api.agenda(iso), iso);
  const [ocupado, setOcupado] = useState('');

  const inicioSemana = new Date(sel); inicioSemana.setDate(sel.getDate() - sel.getDay());
  const pular = (dias) => { const d = new Date(sel); d.setDate(d.getDate() + dias); return `#/agenda/${isoLocal(d)}`; };
  const passou = sel < hoje;

  async function alternar(aula) {
    setOcupado(aula.id);
    const r = await (aula.reservada ? api.cancelar(aula.id) : api.reservar(aula.id));
    setOcupado('');
    avisar(r.ok ? (aula.reservada ? 'Reserva cancelada.' : `Vaga reservada: ${aula.nome} às ${aula.inicio}.`) : r.motivo);
    recarregar();
  }

  return (
    <>
      <div className="semana-topo">
        <a className="icone-botao" href={pular(-7)} aria-label="Semana anterior"><Icone nome="esquerda" /></a>
        <h2>{sel.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
        <a className="icone-botao" href={pular(7)} aria-label="Próxima semana"><Icone nome="direita" /></a>
      </div>
      <div className="semana">
        {Array.from({ length: 7 }, (_, i) => {
          const d = new Date(inicioSemana); d.setDate(inicioSemana.getDate() + i);
          const classes = ['dia', d.getTime() === hoje.getTime() && 'hoje', d < hoje && 'passado'].filter(Boolean).join(' ');
          return (
            <a key={i} className={classes} href={`#/agenda/${isoLocal(d)}`} aria-current={d.getTime() === sel.getTime() ? 'date' : undefined}
              aria-label={d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}>
              <small>{DIAS[i]}</small><span>{d.getDate()}</span>
            </a>
          );
        })}
      </div>
      {!aulas ? <Carregando erro={erro} recarregar={recarregar} /> : aulas.length === 0 ? (
        <div className="descanso"><Icone nome="vazio" /><strong>Dia de descanso!</strong>Este dia não tem aulas coletivas.</div>
      ) : aulas.map((a) => {
        const lotada = a.ocupadas >= a.vagas && !a.reservada;
        const rotulo = passou ? 'Encerrada' : a.reservada ? 'Cancelar' : lotada ? 'Lotada' : 'Reservar';
        return (
          <article className="cartao aula" key={a.id}>
            <div className="aula-hora">{a.inicio}<small>{a.fim}</small></div>
            <div>
              <h3>{a.nome}</h3>
              <p className="suave">{[a.professor, unidadeDe(a.unidade)].filter(Boolean).join(' · ')}</p>
              <Barra pct={Math.round((a.ocupadas / a.vagas) * 100)} aria-hidden="true" />
              <p className="suave">{a.ocupadas}/{a.vagas} vagas{a.reservada ? ' · você vai' : ''}</p>
            </div>
            <button type="button" className={`botao-app${a.reservada ? ' botao-app-contorno' : ''}`} disabled={passou || lotada || ocupado === a.id}
              aria-label={`${rotulo} ${a.nome} às ${a.inicio}`} onClick={() => alternar(a)}>{rotulo}</button>
          </article>
        );
      })}
    </>
  );
}

function Treino({ avisar }) {
  const { dados: treino, erro, recarregar } = useDados(api.treino, 'treino');
  const [feitos, setFeitos] = useState(() => new Set());
  const [salvando, setSalvando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  if (treino === undefined) return <Carregando erro={erro} recarregar={recarregar} />;
  if (treino === null) return <p className="vazio-texto">A equipe ainda não cadastrou um treino para você.</p>;
  const total = treino.exercicios.length;
  const qtd = treino.exercicios.filter((e) => feitos.has(e.nome)).length;
  const marcar = (nome, sim) => { const n = new Set(feitos); if (sim) n.add(nome); else n.delete(nome); setFeitos(n); };
  const concluir = async () => {
    setSalvando(true);
    try {
      await api.concluirTreino(treino.id);
      setConcluido(true);
      avisar('Treino registrado. Bom trabalho!');
    } catch (falha) {
      avisar(falha.message || 'Não foi possível registrar o treino.');
    } finally {
      setSalvando(false);
    }
  };
  if (!total) return <p className="vazio-texto">A equipe ainda não adicionou exercícios ao seu treino.</p>;
  return (
    <>
      <section className="cartao">
        <h3>{treino.nome}</h3>
        <p className="suave">{qtd} de {total} exercícios</p>
        <Barra pct={(qtd / total) * 100} aria-hidden="true" />
      </section>
      {treino.exercicios.map((ex, i) => (
        <label className={`cartao exercicio${feitos.has(ex.nome) ? ' feito' : ''}`} htmlFor={`ex-${i}`} key={ex.nome}>
          <input type="checkbox" id={`ex-${i}`} checked={feitos.has(ex.nome)} onChange={(e) => marcar(ex.nome, e.target.checked)} />
          <div>
            <h3>{ex.nome}</h3>
            <div className="chips">
              <span className="chip">{ex.series} séries</span><span className="chip">{ex.repeticoes} reps</span>
              <span className="chip">{ex.carga}</span><span className="chip">descanso {ex.descanso}</span>
            </div>
          </div>
        </label>
      ))}
      <button type="button" className="botao-app botao-app-largo" disabled={qtd < total || salvando || concluido} onClick={concluir}>
        {concluido ? 'Treino registrado' : salvando ? 'Registrando…' : 'Concluir treino'}
      </button>
    </>
  );
}

function Grafico({ historico, unidade }) {
  const L = 320, A = 150, M = 28;
  const valores = historico.map((p) => p.valor);
  const min = Math.min(...valores), max = Math.max(...valores), faixa = max - min || 1;
  const x = (i) => M + (i * (L - 2 * M)) / Math.max(1, historico.length - 1);
  const y = (v) => A - M - ((v - min) / faixa) * (A - 2 * M);
  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Evolução: de ${num(valores[0])} para ${num(valores.at(-1))} ${unidade}`}>
      <polyline points={historico.map((p, i) => `${x(i)},${y(p.valor)}`).join(' ')} />
      {historico.map((p, i) => (
        <g key={`${p.data}-${i}`}><circle cx={x(i)} cy={y(p.valor)} r="5" /><text x={x(i)} y={y(p.valor) - 12} textAnchor="middle">{num(p.valor)}</text></g>
      ))}
    </svg>
  );
}

function Recorde({ id, avisar, definirTitulo }) {
  const { dados: r, erro, recarregar } = useDados(() => api.recorde(id), id);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { if (r) definirTitulo(r.nome); }, [r, definirTitulo]);
  if (r === null) return <p className="suave">Exercício não encontrado. <a href="#/recordes">Voltar</a></p>;
  if (!r) return <Carregando erro={erro} recarregar={recarregar} />;
  const historico = r.historico;
  const valores = historico.map((p) => p.valor);
  const melhor = r.menorEMelhor ? Math.min(...valores) : Math.max(...valores);
  const hoje = isoLocal(new Date());
  const registrar = async (e) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    const form = e.currentTarget;
    const f = new FormData(e.currentTarget);
    setSalvando(true);
    try {
      await api.novoRecorde(r, String(f.get('data')), Number(f.get('valor')));
      form.reset();
      recarregar();
      avisar('Recorde registrado.');
    } catch (falha) {
      avisar(falha.message || 'Não foi possível registrar o recorde.');
    } finally {
      setSalvando(false);
    }
  };
  return (
    <>
      <a className="voltar" href="#/recordes"><Icone nome="esquerda" />Recordes</a>
      <section className="cartao">
        <p className="suave">{r.grupo}</p>
        <p className="recorde-melhor">{num(melhor)} <small>{r.unidade}</small></p>
        <p className="suave">{r.menorEMelhor ? 'Melhor tempo' : 'Melhor marca'}</p>
        <Grafico historico={historico} unidade={r.unidade} />
      </section>
      <h2 className="titulo-secao">Novo recorde</h2>
      <section className="cartao">
        <form className="form-recorde" onSubmit={registrar}>
          <label htmlFor="novo-valor">Valor ({r.unidade})<input type="number" inputMode="decimal" step="any" min="0" required id="novo-valor" name="valor" /></label>
          <label htmlFor="nova-data">Data<input type="date" required id="nova-data" name="data" defaultValue={hoje} max={hoje} /></label>
          <button type="submit" className="botao-app" disabled={salvando}>{salvando ? 'Salvando…' : 'Registrar'}</button>
        </form>
      </section>
      <h2 className="titulo-secao">Histórico</h2>
      <section className="cartao">
        <ul className="historico">{[...historico].reverse().map((p, i) => <li key={`${p.data}-${i}`}><span>{dataCurta(p.data)}</span><strong>{num(p.valor)} {r.unidade}</strong></li>)}</ul>
      </section>
    </>
  );
}

function Recordes() {
  const { dados: lista, erro, recarregar } = useDados(api.recordes, 'recordes');
  const [busca, setBusca] = useState('');
  const [grupo, setGrupo] = useState('');
  if (!lista) return <Carregando erro={erro} recarregar={recarregar} />;
  const grupos = [...new Set(lista.map((r) => r.grupo))];
  const termo = busca.trim().toLowerCase();
  const itens = lista.filter((r) => (!grupo || r.grupo === grupo) && r.nome.toLowerCase().includes(termo));
  return (
    <>
      <div className="filtros">
        <label htmlFor="busca">Pesquisar por nome<input type="search" id="busca" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
        <label htmlFor="grupo">Grupo<select id="grupo" value={grupo} onChange={(e) => setGrupo(e.target.value)}><option value="">Todos</option>{grupos.map((g) => <option key={g} value={g}>{g}</option>)}</select></label>
      </div>
      <ul className="lista-recordes">
        {itens.length ? itens.map((r) => (
          <li key={r.id}><a href={`#/recordes/${r.id}`}><strong>{r.nome}</strong><span className="valor">{num(r.melhor)} {r.unidade}<Icone nome="direita" /></span></a></li>
        )) : <li className="vazio-texto">Nenhum exercício encontrado.</li>}
      </ul>
    </>
  );
}

function Perfil({ onSair, instalacao }) {
  const { dados: p, erro, recarregar } = useDados(api.perfil, 'perfil');
  if (!p) return <Carregando erro={erro} recarregar={recarregar} />;
  const iniciais = p.nome.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  return (
    <>
      <section className="cartao">
        <div className="perfil-cabeca"><div className="avatar" aria-hidden="true">{iniciais}</div><div><h3>{p.nome}</h3><p className="suave">{p.plano}</p></div></div>
        <div className="grade-info">
          <div><p className="suave">Situação</p><strong className="status-ok">{p.situacao}</strong></div>
          <div><p className="suave">Vencimento</p><strong>{dataCurta(p.vencimento)}</strong></div>
          <div><p className="suave">Treinos no mês</p><strong>{p.treinosNoMes}</strong></div>
          <div><p className="suave">Peso atual</p><strong>{p.avaliacoes[0] ? `${num(p.avaliacoes[0].peso)} kg` : '—'}</strong></div>
          <div><p className="suave">Telefone</p><strong>{p.telefone ? `+${p.telefone}` : '—'}</strong></div>
          <div><p className="suave">Unidade</p><strong>{p.unidade ? unidadeDe(p.unidade) : '—'}</strong></div>
          <div><p className="suave">Matrícula</p><strong>{dataCurta(p.matriculado_em)}</strong></div>
        </div>
      </section>
      <h2 className="titulo-secao">Avaliações físicas</h2>
      <section className="cartao">
        <table className="tabela-app">
          <thead><tr><th scope="col">Data</th><th scope="col">Peso</th><th scope="col">% gordura</th><th scope="col">Massa magra</th></tr></thead>
          <tbody>{p.avaliacoes.length ? p.avaliacoes.map((a) => <tr key={a.data}><td>{dataCurta(a.data)}</td><td>{num(a.peso)} kg</td><td>{num(a.gordura)}%</td><td>{num(a.massaMagra)} kg</td></tr>) : <tr><td colSpan="4">Nenhuma avaliação cadastrada.</td></tr>}</tbody>
        </table>
      </section>
      <BotaoInstalarApp {...instalacao} />
      <button type="button" className="botao-app botao-app-contorno botao-app-largo" onClick={onSair}>Sair da conta</button>
    </>
  );
}

// A academia ainda não tem API de catraca; não gerar um QR fictício que pareça válido.
function Checkin({ aberto, fechar }) {
  const dialogo = useRef(null);

  useEffect(() => {
    const d = dialogo.current;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog className="modal" ref={dialogo} aria-labelledby="checkin-titulo" onClose={fechar}>
      <h2 id="checkin-titulo">Check-in</h2>
      <p>O check-in digital ainda não está disponível. Para ativá-lo, a academia precisa integrar o app ao sistema oficial da catraca.</p>
      <button className="botao-app" type="button" onClick={() => dialogo.current.close()}>Entendi</button>
    </dialog>
  );
}

// ---------- casca do app ----------
const TELAS = { inicio: 'Início', agenda: 'Agenda', treino: 'Treino', recordes: 'Recordes pessoais', perfil: 'Perfil' };
const ABAS = [['inicio', 'casa', 'Início'], ['agenda', 'agenda', 'Agenda'], ['treino', 'haltere', 'Treino'], ['recordes', 'trofeu', 'Recordes'], ['perfil', 'pessoa', 'Perfil']];
const lerHash = () => { const [nome, param] = location.hash.replace(/^#\/?/, '').split('/'); return { rota: TELAS[nome] ? nome : 'inicio', param: param ? decodeURIComponent(param) : undefined }; };

function AppAlunoLogado({ onSair, nome, instalacao }) {
  const [{ rota, param }, setLocal] = useState(lerHash);
  const [titulo, setTitulo] = useState(TELAS[rota]);
  const [aviso, setAviso] = useState('');
  const [checkin, setCheckin] = useState(false);
  const tela = useRef(null);

  useEffect(() => {
    const mudou = () => setLocal(lerHash());
    addEventListener('hashchange', mudou);
    return () => removeEventListener('hashchange', mudou);
  }, []);
  useEffect(() => { setTitulo(TELAS[rota]); tela.current?.scrollTo?.(0, 0); }, [rota, param]);
  useEffect(() => { document.title = `${titulo} · Xtreme Fitness`; }, [titulo]);
  useEffect(() => { if (!aviso) return undefined; const id = setTimeout(() => setAviso(''), 2600); return () => clearTimeout(id); }, [aviso]);

  const props = { param, avisar: setAviso, definirTitulo: setTitulo };
  let conteudo;
  if (rota === 'agenda') conteudo = <Agenda key={param} {...props} />;
  else if (rota === 'treino') conteudo = <Treino {...props} />;
  else if (rota === 'recordes') conteudo = param ? <Recorde key={param} id={param} {...props} /> : <Recordes />;
  else if (rota === 'perfil') conteudo = <Perfil onSair={onSair} instalacao={instalacao} />;
  else conteudo = <Inicio avisar={setAviso} />;

  return (
    <>
      <div className="app">
        <header className="barra">
          <button className="avatar" type="button" aria-label="Meu perfil" onClick={() => { location.hash = '#/perfil'; }}>{(nome || 'XF').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase()}</button>
          <h1 className="barra-titulo">{titulo}</h1>
          <div className="barra-icones">
            <a className="icone-botao" href={DIRECT} target="_blank" rel="noopener noreferrer" aria-label="Falar com a academia no direct do Instagram"><Icone nome="whats" /></a>
            <a className="icone-botao" href="#/inicio" aria-label="Ver avisos"><Icone nome="sino" /></a>
          </div>
        </header>
        <main className="tela" ref={tela} tabIndex={-1}>{conteudo}</main>
        <button className="fab" type="button" aria-label="Fazer check-in na catraca" onClick={() => setCheckin(true)}><Icone nome="qr" /></button>
        <nav className="abas" aria-label="Seções do app">
          {ABAS.map(([id, ic, nome]) => (
            <a key={id} href={`#/${id}`} aria-current={rota === id ? 'page' : undefined}><Icone nome={ic} /><span>{nome}</span></a>
          ))}
        </nav>
      </div>
      <Checkin aberto={checkin} fechar={() => setCheckin(false)} />
      {aviso && <div className="aviso" role="status">{aviso}</div>}
    </>
  );
}

function LoginAluno({ erroInicial = '', mensagemInicial = '', instalacao }) {
  const [erro, setErro] = useState(erroInicial);
  const [mensagem, setMensagem] = useState(mensagemInicial);
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setErro('');
    const form = new FormData(evento.currentTarget);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get('email')).trim(),
        password: String(form.get('senha')),
      });
      if (error) setErro('Não foi possível entrar. Confira o e-mail e a senha ou fale com a equipe da academia.');
    } catch {
      setErro('Não foi possível conectar. Verifique sua internet e tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  async function recuperarSenha() {
    if (!email.trim()) { setErro('Informe seu e-mail para receber o link de primeiro acesso ou recuperação.'); return; }
    setEnviando(true);
    setErro('');
    setMensagem('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/app/` });
      if (error) throw error;
      setMensagem('Se houver uma conta com esse e-mail, enviaremos um link para definir ou recuperar sua senha.');
    } catch {
      setErro('Não foi possível enviar o link. Confira a configuração de e-mail do Supabase e tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="app app-autenticacao">
      <header className="barra"><h1 className="barra-titulo">App do aluno</h1></header>
      <section className="cartao login-app">
        <h2>Entre na sua conta</h2>
        <p className="suave">O acesso é liberado pela equipe da Xtreme Fitness.</p>
        <form onSubmit={entrar}>
          <label htmlFor="aluno-email">E-mail</label>
          <input id="aluno-email" name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="aluno-senha">Senha</label>
          <input id="aluno-senha" name="senha" type="password" autoComplete="current-password" required />
          {erro && <p className="erro-tela" role="alert">{erro}</p>}
          {mensagem && <p className="suave" role="status">{mensagem}</p>}
          <button type="submit" className="botao-app botao-app-largo" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
          <button type="button" className="botao-app botao-app-contorno botao-app-largo" disabled={enviando} onClick={recuperarSenha}>Primeiro acesso / esqueci a senha</button>
        </form>
        <BotaoInstalarApp {...instalacao} />
      </section>
    </main>
  );
}

function NovaSenha({ aoConcluir, senhaTemporaria = false }) {
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function salvar(evento) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const senha = String(dados.get('senha'));
    if (senha !== String(dados.get('confirmacao'))) { setErro('As senhas não conferem.'); return; }
    if (senhaTemporaria && senha.length < 12) { setErro('A nova senha precisa ter pelo menos 12 caracteres.'); return; }
    setEnviando(true);
    setErro('');
    try {
      if (senhaTemporaria) {
        const { error } = await supabase.functions.invoke('alterar-senha-temporaria', { body: { senha } });
        if (error) {
          let mensagem = error.message || 'Não foi possível atualizar a senha.';
          if (error.context && typeof error.context.clone === 'function') {
            const resposta = await error.context.clone().json().catch(() => null);
            if (typeof resposta?.error === 'string') mensagem = resposta.error;
          }
          throw new Error(mensagem);
        }
        await aoConcluir(true);
      } else {
        const { error } = await supabase.auth.updateUser({ password: senha });
        if (error) throw error;
        await aoConcluir(false);
      }
    } catch (falha) {
      setErro(falha.message || 'Não foi possível atualizar a senha. Solicite um novo link à equipe.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="app app-autenticacao">
      <header className="barra"><h1 className="barra-titulo">Primeiro acesso</h1></header>
      <section className="cartao login-app">
        <h2>{senhaTemporaria ? 'Crie sua senha pessoal' : 'Defina sua senha'}</h2>
        {senhaTemporaria && <p className="suave">Sua senha temporária já foi usada para entrar. Escolha uma senha pessoal com pelo menos 12 caracteres para continuar.</p>}
        <form onSubmit={salvar}>
          <label htmlFor="nova-senha">Nova senha</label>
          <input id="nova-senha" name="senha" type="password" autoComplete="new-password" minLength={senhaTemporaria ? 12 : 8} maxLength={72} required />
          <label htmlFor="confirmacao-senha">Confirme a senha</label>
          <input id="confirmacao-senha" name="confirmacao" type="password" autoComplete="new-password" minLength={senhaTemporaria ? 12 : 8} maxLength={72} required />
          {erro && <p className="erro-tela" role="alert">{erro}</p>}
          <button className="botao-app botao-app-largo" type="submit" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar senha'}</button>
        </form>
      </section>
    </main>
  );
}

export default function AppAluno() {
  const [sessao, setSessao] = useState(null);
  const [eventoInstalacao, setEventoInstalacao] = useState(null);
  const [instalado, setInstalado] = useState(false);
  const [mensagemInstalacao, setMensagemInstalacao] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erroAuth, setErroAuth] = useState('');
  const [mensagemLogin, setMensagemLogin] = useState('');
  const [aluno, setAluno] = useState(undefined);
  const [erroAluno, setErroAluno] = useState('');
  const [definindoSenha, setDefinindoSenha] = useState(false);

  useEffect(() => {
    const guardarPrompt = (evento) => {
      evento.preventDefault();
      setEventoInstalacao(evento);
    };
    const confirmarInstalacao = () => {
      setInstalado(true);
      setEventoInstalacao(null);
      setMensagemInstalacao('');
    };
    const verificarInstalado = () => {
      const modoStandalone = window.matchMedia('(display-mode: standalone)').matches;
      setInstalado(modoStandalone || window.navigator.standalone === true);
    };
    const mediaStandalone = window.matchMedia('(display-mode: standalone)');

    window.addEventListener('beforeinstallprompt', guardarPrompt);
    window.addEventListener('appinstalled', confirmarInstalacao);
    if (mediaStandalone.addEventListener) mediaStandalone.addEventListener('change', verificarInstalado);
    else mediaStandalone.addListener(verificarInstalado);
    verificarInstalado();

    return () => {
      window.removeEventListener('beforeinstallprompt', guardarPrompt);
      window.removeEventListener('appinstalled', confirmarInstalacao);
      if (mediaStandalone.removeEventListener) mediaStandalone.removeEventListener('change', verificarInstalado);
      else mediaStandalone.removeListener(verificarInstalado);
    };
  }, []);

  const instalarApp = async () => {
    if (eventoInstalacao) {
      try {
        await eventoInstalacao.prompt();
        const escolha = await eventoInstalacao.userChoice;
        setEventoInstalacao(null);
        setMensagemInstalacao(escolha.outcome === 'accepted' ? 'Instalação iniciada.' : 'Instalação cancelada. Você pode seguir as instruções do navegador para adicionar o app à tela inicial.');
      } catch {
        setEventoInstalacao(null);
        setMensagemInstalacao('Não foi possível abrir a instalação. Use o menu do navegador para adicionar o app à tela inicial.');
      }
      return;
    }

    const dispositivoApple = /iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setMensagemInstalacao(dispositivoApple
      ? 'No iPhone ou iPad, abra esta página no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.'
      : 'Abra o menu do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”.');
  };
  const instalacao = { instalado, onInstalar: instalarApp, mensagem: mensagemInstalacao };

  useEffect(() => {
    if (!supabase) { setCarregando(false); return undefined; }
    let ativo = true;
    const tipoLink = new URLSearchParams(location.hash.slice(1)).get('type') || new URLSearchParams(location.search).get('type');
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, novaSessao) => {
      if (!ativo) return;
      setSessao(novaSessao);
      setErroAuth('');
      setCarregando(false);
      if (evento === 'PASSWORD_RECOVERY' || (evento === 'SIGNED_IN' && tipoLink === 'invite')) setDefinindoSenha(true);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!ativo) return;
      if (error) setErroAuth('Não foi possível verificar sua sessão. Atualize a página e tente novamente.');
      else setSessao(data.session);
      setCarregando(false);
    }).catch(() => {
      if (ativo) {
        setErroAuth('Não foi possível conectar ao Supabase. Tente novamente.');
        setCarregando(false);
      }
    });
    return () => { ativo = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supabase || !sessao || sessao.user.app_metadata?.require_password_change === true) {
      setAluno(null);
      setErroAluno('');
      return undefined;
    }
    let ativo = true;
    setAluno(undefined);
    supabase.from('alunos').select('nome').eq('user_id', sessao.user.id).eq('ativo', true).maybeSingle()
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error) setErroAluno('Não foi possível verificar o cadastro do aluno. Confira as permissões do schema no Supabase.');
        setAluno(data);
      }).catch(() => {
        if (ativo) {
          setErroAluno('Não foi possível consultar o cadastro do aluno. Verifique a conexão e tente novamente.');
          setAluno(null);
        }
      });
    return () => { ativo = false; };
  }, [sessao]);

  const sair = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setErroAuth('Não foi possível encerrar a sessão. Tente novamente.');
    else { setSessao(null); setAluno(null); }
  }, []);

  const concluirSenha = async (senhaTemporaria) => {
    if (senhaTemporaria) {
      const { data, error: erroAtualizacao } = await supabase.auth.refreshSession();
      if (!erroAtualizacao && data.session && data.session.user.app_metadata?.require_password_change !== true) {
        setSessao(data.session);
        setDefinindoSenha(false);
        return;
      }
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw new Error('A senha foi alterada, mas não foi possível renovar a sessão. Saia e entre novamente com a nova senha.');
      setSessao(null);
      setAluno(null);
      setMensagemLogin('Senha criada. Entre novamente usando sua nova senha.');
    }
    setDefinindoSenha(false);
  };

  if (!supabase) return <main className="app app-autenticacao"><section className="cartao login-app"><h1>App indisponível</h1><p className="erro-tela">O Supabase não está configurado neste ambiente.</p></section></main>;
  if (carregando) return <main className="app app-autenticacao"><p className="carregando">Conectando…</p></main>;
  if (erroAuth) return <main className="app app-autenticacao"><section className="cartao login-app"><h1>Falha de conexão</h1><p className="erro-tela" role="alert">{erroAuth}</p><button className="botao-app botao-app-largo" type="button" onClick={() => location.reload()}>Tentar novamente</button></section></main>;
  if (!sessao) return <LoginAluno mensagemInicial={mensagemLogin} instalacao={instalacao} />;
  const senhaTemporaria = sessao.user.app_metadata?.require_password_change === true;
  if (definindoSenha || senhaTemporaria) return <NovaSenha aoConcluir={concluirSenha} senhaTemporaria={senhaTemporaria} />;
  if (aluno === undefined) return <main className="app app-autenticacao"><p className="carregando">Verificando seu cadastro…</p></main>;
  if (erroAluno) return <main className="app app-autenticacao"><section className="cartao login-app"><h1>Falha ao carregar cadastro</h1><p className="erro-tela" role="alert">{erroAluno}</p><button className="botao-app botao-app-largo" type="button" onClick={sair}>Sair</button></section></main>;
  if (!aluno) return <main className="app app-autenticacao"><section className="cartao login-app"><h1>Acesso ainda não liberado</h1><p className="suave">Sua conta não está vinculada a um cadastro ativo de aluno. Peça à equipe da academia para concluir a liberação.</p><button className="botao-app botao-app-largo" type="button" onClick={sair}>Sair</button></section></main>;
  return <AppAlunoLogado onSair={sair} nome={aluno.nome} instalacao={instalacao} />;
}
