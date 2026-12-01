-- Xtreme Fitness — banco no Supabase.
-- Rode tudo no SQL Editor do projeto (uma vez). Pode rodar de novo sem estragar: usa IF NOT EXISTS / OR REPLACE.
--
-- Quem pode o quê (RLS):
--   visitante do site (anon) .... só INSERE pedido de aula grátis, nunca lê nada
--   dono/equipe (tabela admins) . lê, muda o status e apaga pedidos
--   qualquer outro usuário logado  nada
-- A chave anon fica no navegador e é pública por natureza: a proteção está nestas regras.

-- 1) Pedidos de aula experimental -------------------------------------------------------------
create table if not exists public.interessados (
  id              bigint generated always as identity primary key,
  criado_em       timestamptz not null default now(),
  nome            text not null check (char_length(nome) between 2 and 80),
  whatsapp        text not null check (whatsapp ~ '^55[1-9]{2}(9[0-9]{8}|[2-5][0-9]{7})$'),
  email           text not null default '' check (char_length(email) <= 120),
  unidade         text not null check (unidade in ('xtreme-1', 'xtreme-2', 'xtreme-3', 'xtreme-4')),
  modalidade      text not null check (modalidade in ('musculacao', 'ritbox', 'step-funcional', 'danca', 'zumba', 'jump', 'localizada', 'jiu-jitsu', 'outra')),
  periodo         text not null check (periodo in ('manha', 'tarde', 'noite')),
  dia             date, -- a faixa de 60 dias é conferida no formulário (CHECK com data de hoje travaria a troca de status depois)
  mensagem        text not null default '' check (char_length(mensagem) <= 500),
  origem          text not null default '' check (char_length(origem) <= 100),
  status          text not null default 'novo' check (status in ('novo', 'contatado', 'agendado', 'matriculado', 'perdido')),
  politica_versao text not null check (politica_versao <> ''),
  -- Zumba, Jump, Localizada e Jiu-Jítsu só existem na Xtreme 2.
  constraint aula_so_na_xtreme_2 check (modalidade not in ('zumba', 'jump', 'localizada', 'jiu-jitsu') or unidade = 'xtreme-2')
);
create index if not exists interessados_criado_em on public.interessados (criado_em desc);

-- 2) Quem é da equipe (cadastre aqui o id do usuário criado em Authentication > Users) ------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nome    text not null default ''
);

create or replace function public.eh_admin() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- 3) Regras de acesso ---------------------------------------------------------------------------
alter table public.interessados enable row level security;
alter table public.admins enable row level security;

drop policy if exists "site insere pedido" on public.interessados;
create policy "site insere pedido" on public.interessados
  for insert to anon, authenticated
  with check (status = 'novo');

drop policy if exists "equipe le pedidos" on public.interessados;
create policy "equipe le pedidos" on public.interessados
  for select to authenticated using (public.eh_admin());

drop policy if exists "equipe muda status" on public.interessados;
create policy "equipe muda status" on public.interessados
  for update to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "equipe apaga pedido" on public.interessados;
create policy "equipe apaga pedido" on public.interessados
  for delete to authenticated using (public.eh_admin());

drop policy if exists "admin ve a si mesmo" on public.admins;
create policy "admin ve a si mesmo" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- O painel só muda o status: as outras colunas ficam travadas até para a equipe.
grant usage on schema public to anon, authenticated;
revoke all on public.interessados from anon, authenticated;
revoke all on public.admins from anon, authenticated;
grant insert on public.interessados to anon, authenticated;
grant select, delete on public.interessados to authenticated;
grant update (status) on public.interessados to authenticated;
grant select on public.admins to authenticated;

-- 4) LGPD: apagar pedidos com mais de 12 meses (a política de privacidade promete isso) ------------
create or replace function public.apagar_pedidos_antigos() returns integer
  language sql security definer set search_path = public
  as $$ with apagados as (delete from public.interessados where criado_em < now() - interval '12 months' returning 1)
        select count(*)::int from apagados $$;
revoke execute on function public.apagar_pedidos_antigos() from public, anon, authenticated;

-- Agendar uma vez por dia: ative a extensão pg_cron (Database > Extensions) e rode:
-- select cron.schedule('apagar-pedidos-antigos', '0 4 * * *', 'select public.apagar_pedidos_antigos()');
