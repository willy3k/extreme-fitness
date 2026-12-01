import { supabase } from '../../lib/supabase.js';

function cliente() {
  if (!supabase) throw new Error('O Supabase não está configurado neste ambiente.');
  return supabase;
}

async function usuarioId() {
  const { data, error } = await cliente().auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error('Sua sessão expirou. Entre novamente no app.');
  return data.session.user.id;
}

async function resultado(consulta) {
  const { data, error } = await consulta;
  if (error) throw error;
  return data;
}

export async function perfil() {
  const db = cliente();
  const userId = await usuarioId();
  const [aluno, avaliacoes, treinos] = await Promise.all([
    resultado(db.from('alunos').select('nome,plano,situacao,vencimento,telefone,unidade,matriculado_em').eq('user_id', userId).eq('ativo', true).maybeSingle()),
    resultado(db.from('avaliacoes').select('data,peso,gordura,massa_magra').eq('user_id', userId).order('data', { ascending: false }).limit(12)),
    (() => {
      const agora = new Date();
      const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString();
      const fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 1).toISOString();
      return db.from('treinos_realizados').select('id', { count: 'exact', head: true })
        .eq('user_id', userId).gte('realizado_em', inicio).lt('realizado_em', fim);
    })(),
  ]);
  if (!aluno) throw new Error('Sua conta ainda não foi vinculada a um cadastro ativo de aluno. Fale com a equipe da academia.');
  if (treinos.error) throw treinos.error;
  return {
    ...aluno,
    treinosNoMes: treinos.count || 0,
    avaliacoes: avaliacoes.map((a) => ({ data: a.data, peso: Number(a.peso), gordura: Number(a.gordura), massaMagra: Number(a.massa_magra) })),
  };
}

export async function timeline() {
  const db = cliente();
  const userId = await usuarioId();
  const avisos = await resultado(db.from('avisos').select('id,autor,criado_em,titulo,texto').eq('ativo', true).order('criado_em', { ascending: false }));
  if (!avisos.length) return [];
  const curtidas = await resultado(db.from('curtidas').select('aviso_id').eq('user_id', userId).in('aviso_id', avisos.map((a) => a.id)));
  const curtidos = new Set(curtidas.map((c) => c.aviso_id));
  return avisos.map((a) => ({ id: a.id, autor: a.autor, data: a.criado_em, titulo: a.titulo, texto: a.texto, curtido: curtidos.has(a.id) }));
}

export async function definirCurtida(avisoId, curtir) {
  const db = cliente();
  const userId = await usuarioId();
  if (curtir) {
    await resultado(db.from('curtidas').insert({ aviso_id: avisoId, user_id: userId }));
  } else {
    await resultado(db.from('curtidas').delete().eq('aviso_id', avisoId).eq('user_id', userId));
  }
}

export async function agenda(dataISO) {
  const db = cliente();
  return resultado(db.rpc('grade_aulas', { p_data: dataISO }));
}

async function acaoReserva(nome, aulaId) {
  const { data, error } = await cliente().rpc(nome, { p_aula_id: aulaId });
  if (error) return { ok: false, motivo: error.message };
  return data;
}

export const reservar = (aulaId) => acaoReserva('reservar_aula', aulaId);
export const cancelar = (aulaId) => acaoReserva('cancelar_reserva', aulaId);

export async function treino() {
  const db = cliente();
  const userId = await usuarioId();
  const treinoAtual = await resultado(db.from('treinos').select('id,nome').eq('user_id', userId).eq('ativo', true)
    .order('criado_em', { ascending: false }).limit(1).maybeSingle());
  if (!treinoAtual) return null;
  const exercicios = await resultado(db.from('exercicios').select('id,nome,series,repeticoes,carga,descanso')
    .eq('treino_id', treinoAtual.id).order('ordem'));
  return { ...treinoAtual, exercicios };
}

export async function concluirTreino(treinoId) {
  const db = cliente();
  const userId = await usuarioId();
  await resultado(db.from('treinos_realizados').insert({ user_id: userId, treino_id: treinoId }));
}

export async function recordes() {
  const db = cliente();
  const userId = await usuarioId();
  const linhas = await resultado(db.from('recordes').select('exercicio_id,nome,grupo,unidade,menor_melhor,valor')
    .eq('user_id', userId).order('data'));
  const agrupados = new Map();
  for (const linha of linhas) {
    const atual = agrupados.get(linha.exercicio_id);
    const valor = Number(linha.valor);
    if (!atual) {
      agrupados.set(linha.exercicio_id, { id: linha.exercicio_id, nome: linha.nome, grupo: linha.grupo, unidade: linha.unidade, menorEMelhor: linha.menor_melhor, melhor: valor });
    } else {
      atual.melhor = atual.menorEMelhor ? Math.min(atual.melhor, valor) : Math.max(atual.melhor, valor);
    }
  }
  return [...agrupados.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export async function recorde(exercicioId) {
  const db = cliente();
  const userId = await usuarioId();
  const historico = await resultado(db.from('recordes').select('nome,grupo,unidade,menor_melhor,data,valor')
    .eq('user_id', userId).eq('exercicio_id', exercicioId).order('data'));
  if (!historico.length) return null;
  const primeiro = historico[0];
  return {
    id: exercicioId,
    nome: primeiro.nome,
    grupo: primeiro.grupo,
    unidade: primeiro.unidade,
    menorEMelhor: primeiro.menor_melhor,
    historico: historico.map((r) => ({ data: r.data, valor: Number(r.valor) })),
  };
}

export async function novoRecorde(exercicio, data, valor) {
  const db = cliente();
  const userId = await usuarioId();
  await resultado(db.from('recordes').insert({
    user_id: userId,
    exercicio_id: exercicio.id,
    nome: exercicio.nome,
    grupo: exercicio.grupo,
    unidade: exercicio.unidade,
    menor_melhor: exercicio.menorEMelhor,
    data,
    valor,
  }));
}
