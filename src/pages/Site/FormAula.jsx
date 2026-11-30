import { useMemo, useRef, useState } from 'react';
import { MODALIDADES, PERIODOS, UNIDADES } from '../../lib/dados.js';
import { supabase } from '../../lib/supabase.js';
import { validarInteressado } from '../../lib/validacao.js';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// De onde veio a visita (utm do anúncio), guardado na sessão para ir junto com o pedido.
function origemDaVisita() {
  const p = new URLSearchParams(location.search);
  const origem = ['utm_source', 'utm_campaign'].map((k) => p.get(k)).filter(Boolean).join(' / ').slice(0, 100);
  try {
    if (origem) sessionStorage.setItem('xf_origem', origem);
    return sessionStorage.getItem('xf_origem') || '';
  } catch {
    return origem; // modo privado sem storage
  }
}

function Campo({ id, rotulo, opcional, erro, children }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo} {opcional && <span className="opcional">(opcional)</span>}</label>
      {children}
      <p className="erro-campo" id={`erro-${id}`} aria-live="polite">{erro}</p>
    </div>
  );
}

export default function FormAula() {
  const form = useRef(null);
  const [unidade, setUnidade] = useState('');
  const [modalidade, setModalidade] = useState('');
  const [erros, setErros] = useState({});
  const [status, setStatus] = useState({ tipo: '', texto: '' });
  const [enviando, setEnviando] = useState(false);
  const limites = useMemo(() => { const hoje = new Date(); const fim = new Date(hoje); fim.setDate(fim.getDate() + 60); return { min: iso(hoje), max: iso(fim) }; }, []);

  const trocarUnidade = (valor) => {
    setUnidade(valor);
    // Aula só da Xtreme 2 não vale em outra unidade.
    if (valor && valor !== 'xtreme-2' && MODALIDADES.find((m) => m.id === modalidade)?.soXtreme2) setModalidade('');
  };

  async function enviar(evento) {
    evento.preventDefault();
    const f = form.current;
    const corpo = Object.fromEntries(new FormData(f));
    // Armadilha para robôs: campo fora da tela que gente de verdade não preenche. Robô vê "ok" e nada é salvo.
    if (corpo.xf_confirma) { setStatus({ tipo: 'ok', texto: 'Pronto! Recebemos seu pedido.' }); f.reset(); return; }
    corpo.consentimento = f.elements.consentimento.checked;
    corpo.origem = origemDaVisita();

    const r = validarInteressado(corpo);
    if (!r.ok) {
      setErros(r.erros);
      setStatus({ tipo: 'falha', texto: 'Confira os campos destacados.' });
      f.elements[Object.keys(r.erros)[0]]?.focus();
      return;
    }
    setErros({});
    setEnviando(true);
    setStatus({ tipo: '', texto: 'Enviando…' });
    try {
      if (supabase) {
        const { error } = await supabase.from('interessados').insert(r.dados);
        if (error) throw error;
      } else {
        await new Promise((ok) => setTimeout(ok, 500)); // modo demonstração: sem Supabase configurado, nada é salvo
      }
      f.reset();
      setUnidade(''); setModalidade('');
      setStatus({ tipo: 'ok', texto: 'Pronto! Recebemos seu pedido. A equipe da unidade vai chamar você no WhatsApp para confirmar o horário.' });
    } catch {
      setStatus({ tipo: 'falha', texto: 'Não foi possível enviar. Tente de novo ou chame no direct do Instagram.' });
    } finally {
      setEnviando(false);
    }
  }

  const invalido = (campo) => (erros[campo] ? true : undefined);
  const outraUnidade = unidade && unidade !== 'xtreme-2';

  return (
    <form className="painel formulario rv" id="form-aula" ref={form} onSubmit={enviar} noValidate>
      <Campo id="nome" rotulo="Nome" erro={erros.nome}>
        <input id="nome" name="nome" autoComplete="name" required maxLength={80} aria-invalid={invalido('nome')} aria-describedby="erro-nome" />
      </Campo>
      <div className="campos-lado">
        <Campo id="whatsapp" rotulo="WhatsApp com DDD" erro={erros.whatsapp}>
          <input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(81) 90000-0000" required maxLength={20} aria-invalid={invalido('whatsapp')} aria-describedby="erro-whatsapp" />
        </Campo>
        <Campo id="email" rotulo="E-mail" opcional erro={erros.email}>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={120} aria-invalid={invalido('email')} aria-describedby="erro-email" />
        </Campo>
      </div>
      <Campo id="unidade" rotulo="Unidade" erro={erros.unidade}>
        <select id="unidade" name="unidade" required value={unidade} onChange={(e) => trocarUnidade(e.target.value)} aria-invalid={invalido('unidade')} aria-describedby="erro-unidade">
          <option value="">Escolha</option>
          {UNIDADES.map((u) => <option key={u.id} value={u.id}>{u.nome} · {u.cidade.replace('-PE', '')} ({u.endereco})</option>)}
        </select>
      </Campo>
      <div className="campos-lado">
        <Campo id="modalidade" rotulo="Quero começar com" erro={erros.modalidade}>
          <select id="modalidade" name="modalidade" required value={modalidade} onChange={(e) => setModalidade(e.target.value)} aria-invalid={invalido('modalidade')} aria-describedby="erro-modalidade">
            <option value="">Escolha</option>
            {MODALIDADES.map((m) => (
              <option key={m.id} value={m.id} disabled={m.soXtreme2 && outraUnidade}>{m.nome}{m.soXtreme2 ? ' (Xtreme 2)' : ''}</option>
            ))}
          </select>
        </Campo>
        <Campo id="periodo" rotulo="Melhor período" erro={erros.periodo}>
          <select id="periodo" name="periodo" required defaultValue="" aria-invalid={invalido('periodo')} aria-describedby="erro-periodo">
            <option value="">Escolha</option>
            {PERIODOS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </Campo>
      </div>
      <Campo id="dia" rotulo="Dia que prefere" opcional erro={erros.dia}>
        <input id="dia" name="dia" type="date" min={limites.min} max={limites.max} aria-invalid={invalido('dia')} aria-describedby="erro-dia" />
      </Campo>
      <Campo id="mensagem" rotulo="Quer contar algo?" opcional erro={erros.mensagem}>
        <textarea id="mensagem" name="mensagem" rows={3} maxLength={500} placeholder="Ex.: quero emagrecer, tenho dor no joelho, nunca treinei…" aria-describedby="erro-mensagem" />
      </Campo>
      <div className="armadilha" inert="">
        <label htmlFor="xf_confirma">Não preencha</label>
        <input id="xf_confirma" name="xf_confirma" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="campo-check">
        <input id="consentimento" name="consentimento" type="checkbox" required aria-invalid={invalido('consentimento')} aria-describedby="erro-consentimento" />
        <label htmlFor="consentimento">Autorizo a Xtreme Fitness a entrar em contato pelo WhatsApp para agendar minha aula. <a href="/privacidade">Como usamos seus dados</a>.</label>
      </div>
      <p className="erro-campo" id="erro-consentimento" aria-live="polite">{erros.consentimento}</p>
      <button className="bt largo" type="submit" disabled={enviando}>Quero minha aula grátis</button>
      <p id="form-status" className={`form-status ${status.tipo}`} role="status" aria-live="polite">{status.texto}</p>
      {!supabase && <p className="nota">Modo demonstração: o Supabase ainda não foi configurado, então o pedido não é salvo.</p>}
    </form>
  );
}
