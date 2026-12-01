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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return resposta({ error: 'Método não permitido.' }, 405);
  if (!supabaseUrl || !publicKey || !adminKey) {
    console.error('Configuração do Supabase incompleta na função alterar-senha-temporaria.');
    return resposta({ error: 'A função de troca de senha não está configurada no servidor.' }, 500);
  }

  const authorization = req.headers.get('Authorization');
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return resposta({ error: 'Faça login novamente.' }, 401);

  const usuarioClient = createClient(supabaseUrl, publicKey);
  const { data: usuarioData, error: erroUsuario } = await usuarioClient.auth.getUser(token);
  if (erroUsuario || !usuarioData.user) return resposta({ error: 'Sessão inválida. Entre novamente.' }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return resposta({ error: 'Envie uma senha válida.' }, 400);
  }
  const senha = typeof body.senha === 'string' ? body.senha : '';
  if (senha.length < 12 || senha.length > 72) return resposta({ error: 'A nova senha deve ter entre 12 e 72 caracteres.' }, 400);

  const adminClient = createClient(supabaseUrl, adminKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: usuarioAtual, error: erroAtual } = await adminClient.auth.admin.getUserById(usuarioData.user.id);
  if (erroAtual || !usuarioAtual.user) {
    console.error('Falha ao carregar usuário para troca de senha:', erroAtual?.message);
    return resposta({ error: 'Não foi possível verificar a conta.' }, 500);
  }
  if (usuarioAtual.user.app_metadata.require_password_change !== true) {
    return resposta({ error: 'Esta conta não precisa trocar a senha inicial.' }, 409);
  }

  const { data: aluno, error: erroAluno } = await adminClient
    .from('alunos')
    .select('user_id')
    .eq('user_id', usuarioData.user.id)
    .eq('ativo', true)
    .maybeSingle();
  if (erroAluno) {
    console.error('Falha ao verificar perfil ativo do aluno:', erroAluno.message);
    return resposta({ error: 'Não foi possível verificar o cadastro do aluno.' }, 500);
  }
  if (!aluno) return resposta({ error: 'Não foi encontrado um cadastro ativo para esta conta.' }, 403);

  const { error: erroAtualizacao } = await adminClient.auth.admin.updateUserById(usuarioData.user.id, {
    password: senha,
    app_metadata: { ...usuarioAtual.user.app_metadata, require_password_change: false },
  });
  if (erroAtualizacao) {
    console.error('Falha ao atualizar senha inicial:', erroAtualizacao.message);
    return resposta({ error: 'Não foi possível atualizar a senha. Tente novamente.' }, 500);
  }

  return resposta({ ok: true });
});
