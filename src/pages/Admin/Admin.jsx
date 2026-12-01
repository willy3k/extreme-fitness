import './admin.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MODALIDADES, PERIODOS, STATUS, UNIDADES, nomeDe } from '../../lib/dados.js';
import { supabase } from '../../lib/supabase.js';

const COLUNAS = ['Quando', 'Nome', 'WhatsApp', 'Unidade', 'Modalidade', 'Preferência', 'Mensagem', 'Origem', 'Status', ''];
const nomeUnidade = (id) => { const u = UNIDADES.find((x) => x.id === id); return u ? `${u.nome} · ${u.cidade.replace('-PE', '')}` : id || '—'; };
const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const whatsFormatado = (n) => { const d = n.replace(/^55/, ''); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d; };

// Pedidos de exemplo para o modo demonstração (sem Supabase configurado).
const EXEMPLO = [
  { id: 2, criado_em: new Date().toISOString(), nome: 'Maria (exemplo)', whatsapp: '5581999990000', email: '', unidade: 'xtreme-2', modalidade: 'zumba', periodo: 'noite', dia: null, mensagem: 'Nunca treinei.', origem: 'instagram', status: 'novo' },
  { id: 1, criado_em: new Date(Date.now() - 864e5).toISOString(), nome: 'João (exemplo)', whatsapp: '5581988880000', email: '', unidade: 'xtreme-4', modalidade: 'musculacao', periodo: 'manha', dia: null, mensagem: '', origem: '', status: 'contatado' },
];

// Planilha: o Excel não executa fórmula escondida em nome ou mensagem (=, +, -, @ no começo).
function celulaCsv(v) {
  let t = v == null ? '' : String(v);
  if (/^\s*[=+\-@]|^[\t\r\n]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
}

function baixarPlanilha(lista) {
  const campos = ['criado_em', 'nome', 'whatsapp', 'email', 'unidade', 'modalidade', 'periodo', 'dia', 'mensagem', 'origem', 'status'];
  const texto = [campos.join(';'), ...lista.map((l) => campos.map((c) => celulaCsv(l[c])).join(';'))].join('\r\n');
  const url = URL.createObjectURL(new Blob([`﻿${texto}`], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `interessados-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Login({ aoEntrar }) {
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function entrar(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true); setErro('');
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('senha')) });
    setEnviando(false);
    if (error) setErro('E-mail ou senha incorretos.');
    else aoEntrar();
  }
  return (
    <section>
      <form className="login cartao" onSubmit={entrar}>
        <p className="marca"><span className="marca-x">X</span>TREME <span className="marca-fit">FITNESS</span></p>
        <h1>Painel da academia</h1>
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
        <label htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required />
        <button className="botao" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <p className="form-status falha" role="status" aria-live="polite">{erro}</p>
      </form>
    </section>
  );
}

function Painel({ demo, sair }) {
  const [lista, setLista] = useState(demo ? EXEMPLO : null);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('todos');

  const carregar = useCallback(async () => {
    if (demo) return;
    const { data, error } = await supabase.from('interessados').select('*').order('criado_em', { ascending: false }).limit(2000);
    if (error) setErro('Não foi possível carregar os pedidos.');
    else { setErro(''); setLista(data); }
  }, [demo]);
  useEffect(() => { carregar(); }, [carregar]);

  async function mudarStatus(item, status) {
    const anterior = item.status;
    setLista((l) => l.map((x) => (x.id === item.id ? { ...x, status } : x)));
    if (demo) return;
    const { error } = await supabase.from('interessados').update({ status }).eq('id', item.id);
    if (error) { setLista((l) => l.map((x) => (x.id === item.id ? { ...x, status: anterior } : x))); setErro('Não foi possível mudar o status.'); }
  }

  async function apagar(item) {
    if (!window.confirm(`Apagar o pedido de ${item.nome}? Não dá para desfazer.`)) return;
    if (!demo) {
      const { error } = await supabase.from('interessados').delete().eq('id', item.id);
      if (error) { setErro('Não foi possível apagar.'); return; }
    }
    setLista((l) => l.filter((x) => x.id !== item.id));
  }

  const visiveis = useMemo(() => (lista || []).filter((l) => filtro === 'todos' || l.status === filtro), [lista, filtro]);
  const contagem = useMemo(() => Object.fromEntries(STATUS.map((s) => [s, (lista || []).filter((l) => l.status === s).length])), [lista]);

  return (
    <section>
      <div className="admin-topo">
        <h1>Interessados na aula grátis</h1>
        <div className="admin-acoes">
          <label htmlFor="filtro" className="sr-only">Filtrar</label>
          <select id="filtro" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="todos">Todos</option>
            {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="botao botao-pequeno botao-contorno" type="button" onClick={() => baixarPlanilha(lista || [])} disabled={!lista?.length}>Baixar planilha</button>
          <button className="botao botao-pequeno botao-contorno" type="button" onClick={sair}>Sair</button>
        </div>
      </div>
      {demo && <p className="form-status falha">Modo demonstração: configure o Supabase (veja o LEIA-ME) para ver os pedidos de verdade.</p>}
      {erro && <p className="form-status falha" role="alert">{erro}</p>}
      <div className="resumo">
        <div><strong>{lista?.length ?? '…'}</strong><span>Total</span></div>
        {STATUS.map((s) => <div key={s}><strong>{contagem[s]}</strong><span>{s[0].toUpperCase() + s.slice(1)}</span></div>)}
      </div>
      <div className="tabela-rolagem" tabIndex={0} role="region" aria-label="Lista de interessados">
        <table className="tabela-admin">
          <thead><tr>{COLUNAS.map((c, i) => <th scope="col" key={i}>{c}</th>)}</tr></thead>
          <tbody>
            {visiveis.map((item) => {
              const primeiro = item.nome.split(' ')[0];
              const whats = `https://wa.me/${encodeURIComponent(item.whatsapp)}?text=${encodeURIComponent(`Olá, ${primeiro}! Aqui é da Xtreme Fitness. Vamos marcar sua aula grátis?`)}`;
              const celulas = [
                dataHora(item.criado_em),
                item.nome,
                <><a href={whats} target="_blank" rel="noopener noreferrer">{whatsFormatado(item.whatsapp)}</a>{item.email && <><br /><small>{item.email}</small></>}</>,
                nomeUnidade(item.unidade),
                nomeDe(MODALIDADES, item.modalidade),
                [nomeDe(PERIODOS, item.periodo), item.dia && new Date(`${item.dia}T12:00:00`).toLocaleDateString('pt-BR')].filter(Boolean).join(' · '),
                item.mensagem,
                item.origem || '—',
                <select aria-label={`Status de ${item.nome}`} value={item.status} onChange={(e) => mudarStatus(item, e.target.value)}>
                  {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>,
                <button type="button" className="link-apagar" onClick={() => apagar(item)}>Apagar</button>,
              ];
              return (
                <tr key={item.id}>
                  {celulas.map((c, i) => <td key={i} data-rotulo={COLUNAS[i]} className={i === 6 ? 'mensagem' : undefined}>{c}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {lista && !visiveis.length && <p className="vazio">Nenhum interessado ainda.</p>}
    </section>
  );
}

export default function Admin() {
  const demo = !supabase;
  useEffect(() => { document.title = 'Painel | Xtreme Fitness'; }, []);
  const [fase, setFase] = useState(demo ? 'painel' : 'carregando'); // carregando | login | sem-acesso | erro | painel
  const [erroAcesso, setErroAcesso] = useState('');

  const conferir = useCallback(async () => {
    setFase('carregando');
    setErroAcesso('');
    try {
      const { data: { session }, error: erroSessao } = await supabase.auth.getSession();
      if (erroSessao) throw erroSessao;
      if (!session) { setFase('login'); return; }
      // Só entra quem está na tabela admins (as regras do banco também barram os outros).
      const { data, error } = await supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (error) throw error;
      setFase(data ? 'painel' : 'sem-acesso');
    } catch (erro) {
      console.error('Falha ao verificar o acesso administrativo:', erro);
      const detalhe = erro instanceof Error ? erro.message : String(erro);
      setErroAcesso(`Não foi possível consultar a equipe no Supabase. Confira as variáveis de ambiente e as permissões do schema.sql. Detalhe: ${detalhe}`);
      setFase('erro');
    }
  }, []);

  useEffect(() => { if (!demo) conferir(); }, [demo, conferir]);

  const sair = async () => { if (!demo) await supabase.auth.signOut(); setFase(demo ? 'painel' : 'login'); };

  return (
    <main className="admin">
      {fase === 'carregando' && <p>Carregando…</p>}
      {fase === 'login' && <Login aoEntrar={conferir} />}
      {fase === 'sem-acesso' && (
        <section className="login cartao">
          <h1>Sem acesso</h1>
          <p>Esta conta não está cadastrada como equipe da academia. Peça para o responsável incluir o seu usuário na tabela admins.</p>
          <button className="botao" type="button" onClick={sair}>Sair</button>
        </section>
      )}
      {fase === 'erro' && (
        <section className="login cartao">
          <h1>Falha ao verificar acesso</h1>
          <p className="form-status falha" role="alert">{erroAcesso}</p>
          <button className="botao" type="button" onClick={conferir}>Tentar novamente</button>
          <button className="botao botao-contorno" type="button" onClick={sair}>Sair</button>
        </section>
      )}
      {fase === 'painel' && <Painel demo={demo} sair={sair} />}
    </main>
  );
}
