import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { adminKey, publicKey, supabaseUrl } from '../_shared/supabase-keys.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function resposta(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Cache-Control': 'no-store', 'Content-Type': 'application/json' },
  });
}

function dataValida(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

function gerarSenhaTemporaria() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  let binario = '';
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return resposta({ error: 'Método não permitido.' }, 405);
  if (!supabaseUrl || !publicKey || !adminKey) {
    console.error('Configuração do Supabase incompleta na função cadastrar-aluno.');
    return resposta({ error: 'A função de cadastro não está configurada no servidor.' }, 500);
  }

  const authorization = req.headers.get('Authorization');
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return resposta({ error: 'Faça login novamente no painel.' }, 401);

  const usuarioClient = createClient(supabaseUrl, publicKey);
  const { data: usuarioData, error: erroUsuario } = await usuarioClient.auth.getUser(token);
  if (erroUsuario || !usuarioData.user) return resposta({ error: 'Sessão inválida. Entre novamente no painel.' }, 401);

  const adminClient = createClient(supabaseUrl, adminKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const [adminResult, recepcaoResult] = await Promise.all([
    adminClient.from('admins').select('user_id').eq('user_id', usuarioData.user.id).maybeSingle(),
    adminClient.from('equipe_recepcao').select('user_id').eq('user_id', usuarioData.user.id).eq('ativo', true).maybeSingle(),
  ]);
  if (adminResult.error || recepcaoResult.error) {
    console.error('Falha ao verificar a equipe:', adminResult.error?.message || recepcaoResult.error?.message);
    return resposta({ error: 'Não foi possível verificar a permissão da equipe.' }, 500);
  }
  if (!adminResult.data && !recepcaoResult.data) return resposta({ error: 'Somente a equipe autorizada pode cadastrar alunos.' }, 403);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return resposta({ error: 'Envie os dados do aluno em formato válido.' }, 400);
  }

  const nome = typeof body.nome === 'string' ? body.nome.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const plano = typeof body.plano === 'string' ? body.plano.trim() : '';
  const unidade = typeof body.unidade === 'string' ? body.unidade : '';
  const situacao = typeof body.situacao === 'string' ? body.situacao : '';
  const matriculadoEm = body.matriculado_em;
  const vencimento = body.vencimento === '' || body.vencimento == null ? null : body.vencimento;
  const telefoneDigitado = typeof body.telefone === 'string' ? body.telefone.trim() : '';
  const telefoneDigitos = telefoneDigitado.replace(/\D/g, '');
  const telefone = telefoneDigitos
    ? (telefoneDigitos.length === 10 || telefoneDigitos.length === 11 ? `55${telefoneDigitos}` : telefoneDigitos)
    : null;

  if (nome.length < 2 || nome.length > 80) return resposta({ error: 'Informe um nome entre 2 e 80 caracteres.' }, 400);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return resposta({ error: 'Informe um e-mail válido.' }, 400);
  if (!plano || plano.length > 80) return resposta({ error: 'Informe um plano válido (até 80 caracteres).' }, 400);
  if (!['xtreme-1', 'xtreme-2', 'xtreme-3', 'xtreme-4'].includes(unidade)) return resposta({ error: 'Selecione uma unidade válida.' }, 400);
  if (!['Em dia', 'Pendente'].includes(situacao)) return resposta({ error: 'Selecione uma situação válida.' }, 400);
  if (!dataValida(matriculadoEm)) return resposta({ error: 'Informe uma data de matrícula válida.' }, 400);
  if (vencimento !== null && !dataValida(vencimento)) return resposta({ error: 'Informe um vencimento válido ou deixe o campo vazio.' }, 400);
  if (telefone && !/^55[1-9][0-9](9[0-9]{8}|[2-5][0-9]{7})$/.test(telefone)) {
    return resposta({ error: 'Informe um telefone brasileiro válido com DDD.' }, 400);
  }

  const senhaTemporaria = gerarSenhaTemporaria();
  const { data: usuarioCriado, error: erroCriacao } = await adminClient.auth.admin.createUser({
    email,
    password: senhaTemporaria,
    email_confirm: true,
    app_metadata: { require_password_change: true },
  });
  if (erroCriacao || !usuarioCriado.user) {
    const duplicado = erroCriacao?.message.toLowerCase().includes('already') || erroCriacao?.message.toLowerCase().includes('registered');
    return resposta({
      error: duplicado
        ? 'Este e-mail já possui uma conta. Confira Authentication → Users antes de tentar novamente.'
        : 'Não foi possível criar a conta do aluno.',
    }, duplicado ? 409 : 500);
  }

  const { error: erroPerfil } = await adminClient.from('alunos').insert({
    user_id: usuarioCriado.user.id,
    nome,
    plano,
    situacao,
    vencimento,
    telefone,
    unidade,
    matriculado_em: matriculadoEm,
    ativo: true,
  });

  if (erroPerfil) {
    const { error: erroRemocao } = await adminClient.auth.admin.deleteUser(usuarioCriado.user.id);
    console.error('Falha ao gravar o perfil do aluno:', erroPerfil.message);
    if (erroRemocao) {
      console.error('Também falhou a remoção da conta criada:', erroRemocao.message);
      return resposta({ error: 'O perfil não foi salvo e a conta Auth ficou pendente. Peça ao responsável para verificar Authentication → Users.' }, 500);
    }
    return resposta({ error: 'Não foi possível salvar o perfil. A conta Auth criada foi removida; confira os dados e tente novamente.' }, 500);
  }

  return resposta({
    aluno: { nome, email },
    senhaTemporaria,
  }, 201);
});
