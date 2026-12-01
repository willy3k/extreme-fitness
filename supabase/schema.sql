-- Xtreme Fitness — banco no Supabase.
-- Rode tudo no SQL Editor do projeto (uma vez). Pode rodar de novo sem estragar: usa IF NOT EXISTS / OR REPLACE.
--
-- Quem pode o quê (RLS):
--   visitante do site (anon) .... só INSERE pedido de aula grátis, nunca lê nada
--   dono/equipe (tabela admins) . lê, muda o status e apaga pedidos
--   recepção ..................... atende interessados e cadastra alunos pelo servidor
--   aluno ativo (tabela alunos) . lê os próprios dados e usa agenda/treinos
--   outro usuário logado ......... sem acesso aos dados do app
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

create table if not exists public.equipe_recepcao (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  nome      text not null default '',
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);

create or replace function public.eh_admin() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create or replace function public.eh_recepcao() returns boolean
  language sql stable security definer set search_path = public, pg_temp
  as $$ select exists (select 1 from public.equipe_recepcao where user_id = auth.uid() and ativo) $$;

-- 3) Regras de acesso ---------------------------------------------------------------------------
alter table public.interessados enable row level security;
alter table public.admins enable row level security;
alter table public.equipe_recepcao enable row level security;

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

drop policy if exists "recepcao ve seu acesso" on public.equipe_recepcao;
create policy "recepcao ve seu acesso" on public.equipe_recepcao
  for select to authenticated using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "admin gerencia recepcao" on public.equipe_recepcao;
create policy "admin gerencia recepcao" on public.equipe_recepcao
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "recepcao le pedidos" on public.interessados;
create policy "recepcao le pedidos" on public.interessados
  for select to authenticated using (public.eh_recepcao());
drop policy if exists "recepcao muda status" on public.interessados;
create policy "recepcao muda status" on public.interessados
  for update to authenticated using (public.eh_recepcao()) with check (public.eh_recepcao());

-- O painel só muda o status: as outras colunas ficam travadas até para a equipe.
grant usage on schema public to anon, authenticated;
revoke all on public.interessados from anon, authenticated;
revoke all on public.admins, public.equipe_recepcao from anon, authenticated;
grant insert on public.interessados to anon, authenticated;
grant select, delete on public.interessados to authenticated;
grant update (status) on public.interessados to authenticated;
grant select on public.admins, public.equipe_recepcao to authenticated;
revoke all on function public.eh_recepcao() from public, anon;
grant execute on function public.eh_recepcao() to authenticated;

-- 4) App do aluno: contas convidadas, dados pessoais e agenda -------------------------------------
create table if not exists public.alunos (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  nome      text not null check (char_length(nome) between 2 and 80),
  plano     text not null default '',
  situacao  text not null default 'Em dia' check (situacao in ('Em dia', 'Pendente', 'Inativo')),
  vencimento date,
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);
alter table public.alunos add column if not exists telefone text;
alter table public.alunos add column if not exists unidade text;
alter table public.alunos add column if not exists matriculado_em date;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'alunos_telefone_valido' and conrelid = 'public.alunos'::regclass) then
    alter table public.alunos add constraint alunos_telefone_valido
      check (telefone is null or telefone ~ '^55[1-9][0-9](9[0-9]{8}|[2-5][0-9]{7})$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'alunos_unidade_valida' and conrelid = 'public.alunos'::regclass) then
    alter table public.alunos add constraint alunos_unidade_valida
      check (unidade is null or unidade in ('xtreme-1', 'xtreme-2', 'xtreme-3', 'xtreme-4'));
  end if;
end;
$$;

create table if not exists public.avisos (
  id        bigint generated always as identity primary key,
  autor     text not null default 'XTREME FITNESS',
  titulo    text not null check (char_length(titulo) between 1 and 120),
  texto     text not null check (char_length(texto) between 1 and 1000),
  criado_em timestamptz not null default now(),
  ativo     boolean not null default true
);

create table if not exists public.aulas (
  id        uuid primary key default gen_random_uuid(),
  inicio    timestamptz not null,
  fim       timestamptz not null,
  nome      text not null,
  professor text not null default '',
  unidade   text not null check (unidade in ('xtreme-1', 'xtreme-2', 'xtreme-3', 'xtreme-4')),
  vagas     integer not null check (vagas > 0),
  ativo     boolean not null default true,
  constraint aula_fim_depois_inicio check (fim > inicio)
);
create index if not exists aulas_inicio_ativas on public.aulas (inicio) where ativo;

create table if not exists public.reservas (
  id        uuid primary key default gen_random_uuid(),
  aula_id   uuid not null references public.aulas (id) on delete cascade,
  user_id   uuid not null references public.alunos (user_id) on delete cascade,
  criada_em timestamptz not null default now(),
  constraint uma_reserva_por_aluno unique (aula_id, user_id)
);
create index if not exists reservas_aula_id on public.reservas (aula_id);

create table if not exists public.treinos (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.alunos (user_id) on delete cascade,
  nome      text not null,
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);
create index if not exists treinos_aluno_ativos on public.treinos (user_id, criado_em desc) where ativo;

create table if not exists public.exercicios (
  id          uuid primary key default gen_random_uuid(),
  treino_id   uuid not null references public.treinos (id) on delete cascade,
  nome        text not null,
  grupo       text not null default '',
  series      integer not null check (series > 0),
  repeticoes  text not null,
  carga       text not null default '',
  descanso    text not null default '',
  ordem       integer not null default 0
);
create index if not exists exercicios_treino_ordem on public.exercicios (treino_id, ordem);

create table if not exists public.treinos_realizados (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.alunos (user_id) on delete cascade,
  treino_id    uuid not null references public.treinos (id) on delete cascade,
  realizado_em timestamptz not null default now()
);
create index if not exists treinos_realizados_aluno_data on public.treinos_realizados (user_id, realizado_em desc);

create table if not exists public.recordes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.alunos (user_id) on delete cascade,
  exercicio_id  text not null check (char_length(exercicio_id) between 1 and 80),
  nome          text not null check (char_length(nome) between 1 and 120),
  grupo         text not null default '',
  unidade       text not null check (unidade in ('kg', 'repetições', 's', 'min')),
  menor_melhor  boolean not null default false,
  data          date not null default current_date,
  valor         numeric(10, 2) not null check (valor > 0),
  criado_em     timestamptz not null default now()
);
create index if not exists recordes_aluno_exercicio_data on public.recordes (user_id, exercicio_id, data);

create table if not exists public.avaliacoes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.alunos (user_id) on delete cascade,
  data        date not null,
  peso        numeric(6, 2) not null check (peso > 0),
  gordura     numeric(5, 2) not null check (gordura between 0 and 100),
  massa_magra numeric(6, 2) not null check (massa_magra > 0),
  unique (user_id, data)
);
create index if not exists avaliacoes_aluno_data on public.avaliacoes (user_id, data desc);

create table if not exists public.curtidas (
  aviso_id bigint not null references public.avisos (id) on delete cascade,
  user_id  uuid not null references public.alunos (user_id) on delete cascade,
  criada_em timestamptz not null default now(),
  primary key (aviso_id, user_id)
);

alter table public.alunos enable row level security;
alter table public.avisos enable row level security;
alter table public.aulas enable row level security;
alter table public.reservas enable row level security;
alter table public.treinos enable row level security;
alter table public.exercicios enable row level security;
alter table public.treinos_realizados enable row level security;
alter table public.recordes enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.curtidas enable row level security;

drop policy if exists "aluno le proprio perfil" on public.alunos;
create policy "aluno le proprio perfil" on public.alunos
  for select to authenticated using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "equipe gerencia perfis" on public.alunos;
create policy "equipe gerencia perfis" on public.alunos
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "aluno le avisos ativos" on public.avisos;
create policy "aluno le avisos ativos" on public.avisos
  for select to authenticated using (
    ativo and exists (select 1 from public.alunos a where a.user_id = auth.uid() and a.ativo)
  );
drop policy if exists "equipe gerencia avisos" on public.avisos;
create policy "equipe gerencia avisos" on public.avisos
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "aluno le aulas" on public.aulas;
create policy "aluno le aulas" on public.aulas
  for select to authenticated using (
    (ativo and exists (select 1 from public.alunos a where a.user_id = auth.uid() and a.ativo))
    or public.eh_admin()
  );
drop policy if exists "equipe gerencia aulas" on public.aulas;
create policy "equipe gerencia aulas" on public.aulas
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "aluno le reservas proprias" on public.reservas;
create policy "aluno le reservas proprias" on public.reservas
  for select to authenticated using (user_id = auth.uid() or public.eh_admin());

drop policy if exists "aluno le treinos proprios" on public.treinos;
create policy "aluno le treinos proprios" on public.treinos
  for select to authenticated using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "equipe gerencia treinos" on public.treinos;
create policy "equipe gerencia treinos" on public.treinos
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "aluno le exercicios do proprio treino" on public.exercicios;
create policy "aluno le exercicios do proprio treino" on public.exercicios
  for select to authenticated using (
    exists (select 1 from public.treinos t where t.id = treino_id and (t.user_id = auth.uid() or public.eh_admin()))
  );
drop policy if exists "equipe gerencia exercicios" on public.exercicios;
create policy "equipe gerencia exercicios" on public.exercicios
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "aluno le treinos realizados" on public.treinos_realizados;
create policy "aluno le treinos realizados" on public.treinos_realizados
  for select to authenticated using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "aluno registra treino proprio" on public.treinos_realizados;
create policy "aluno registra treino proprio" on public.treinos_realizados
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public.treinos t where t.id = treino_id and t.user_id = auth.uid() and t.ativo)
  );

drop policy if exists "aluno le recordes proprios" on public.recordes;
create policy "aluno le recordes proprios" on public.recordes
  for select to authenticated using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "aluno registra recorde proprio" on public.recordes;
create policy "aluno registra recorde proprio" on public.recordes
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "aluno le avaliacoes proprias" on public.avaliacoes;
create policy "aluno le avaliacoes proprias" on public.avaliacoes
  for select to authenticated using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "equipe gerencia avaliacoes" on public.avaliacoes;
create policy "equipe gerencia avaliacoes" on public.avaliacoes
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "aluno le curtidas proprias" on public.curtidas;
create policy "aluno le curtidas proprias" on public.curtidas
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "aluno curte avisos" on public.curtidas;
create policy "aluno curte avisos" on public.curtidas
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public.alunos a where a.user_id = auth.uid() and a.ativo)
  );
drop policy if exists "aluno remove curtidas proprias" on public.curtidas;
create policy "aluno remove curtidas proprias" on public.curtidas
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.alunos, public.avisos, public.aulas, public.reservas, public.treinos,
  public.exercicios, public.treinos_realizados, public.recordes, public.avaliacoes, public.curtidas
  from anon, authenticated;
grant select on public.alunos, public.avisos, public.aulas, public.reservas, public.treinos,
  public.exercicios, public.treinos_realizados, public.recordes, public.avaliacoes, public.curtidas
  to authenticated;
grant insert on public.treinos_realizados, public.recordes, public.curtidas to authenticated;
grant delete on public.curtidas to authenticated;

drop function if exists public.grade_aulas(date);
create function public.grade_aulas(p_data date)
returns table (
  id uuid, inicio text, fim text, nome text, professor text, unidade text, vagas integer, ocupadas integer, reservada boolean
)
language sql stable security definer set search_path = public, pg_temp
as $$
  select a.id,
    to_char(a.inicio at time zone 'America/Recife', 'HH24:MI'),
    to_char(a.fim at time zone 'America/Recife', 'HH24:MI'),
    a.nome, a.professor, a.unidade, a.vagas,
    (select count(*)::integer from public.reservas r where r.aula_id = a.id),
    exists (select 1 from public.reservas r where r.aula_id = a.id and r.user_id = auth.uid())
  from public.aulas a
  where a.ativo
    and a.inicio >= (p_data::timestamp at time zone 'America/Recife')
    and a.inicio < ((p_data + 1)::timestamp at time zone 'America/Recife')
    and exists (select 1 from public.alunos al where al.user_id = auth.uid() and al.ativo)
  order by a.inicio
$$;

create or replace function public.reservar_aula(p_aula_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_aula public.aulas%rowtype;
  v_ocupadas integer;
begin
  if auth.uid() is null or not exists (
    select 1 from public.alunos al where al.user_id = auth.uid() and al.ativo
  ) then
    return jsonb_build_object('ok', false, 'motivo', 'Conta de aluno não ativa.');
  end if;

  select * into v_aula from public.aulas where id = p_aula_id and ativo for update;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'Aula não encontrada.'); end if;
  if v_aula.inicio <= now() then return jsonb_build_object('ok', false, 'motivo', 'As reservas para esta aula foram encerradas.'); end if;

  select count(*)::integer into v_ocupadas from public.reservas where aula_id = p_aula_id;
  if v_ocupadas >= v_aula.vagas then return jsonb_build_object('ok', false, 'motivo', 'Esta aula está lotada.'); end if;

  insert into public.reservas (aula_id, user_id) values (p_aula_id, auth.uid());
  return jsonb_build_object('ok', true);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'motivo', 'Você já reservou esta aula.');
end;
$$;

create or replace function public.cancelar_reserva(p_aula_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_inicio timestamptz;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'motivo', 'Entre novamente no app.'); end if;

  select a.inicio into v_inicio
  from public.aulas a join public.reservas r on r.aula_id = a.id
  where a.id = p_aula_id and r.user_id = auth.uid()
  for update of a;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'Reserva não encontrada.'); end if;
  if v_inicio <= now() then return jsonb_build_object('ok', false, 'motivo', 'O cancelamento para esta aula foi encerrado.'); end if;

  delete from public.reservas where aula_id = p_aula_id and user_id = auth.uid();
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.grade_aulas(date) from public, anon;
revoke all on function public.reservar_aula(uuid) from public, anon;
revoke all on function public.cancelar_reserva(uuid) from public, anon;
grant execute on function public.grade_aulas(date) to authenticated;
grant execute on function public.reservar_aula(uuid) to authenticated;
grant execute on function public.cancelar_reserva(uuid) to authenticated;

-- 5) LGPD: apagar pedidos com mais de 12 meses (a política de privacidade promete isso) ------------
create or replace function public.apagar_pedidos_antigos() returns integer
  language sql security definer set search_path = public
  as $$ with apagados as (delete from public.interessados where criado_em < now() - interval '12 months' returning 1)
        select count(*)::int from apagados $$;
revoke execute on function public.apagar_pedidos_antigos() from public, anon, authenticated;

-- Agendar uma vez por dia: ative a extensão pg_cron (Database > Extensions) e rode:
-- select cron.schedule('apagar-pedidos-antigos', '0 4 * * *', 'select public.apagar_pedidos_antigos()');
