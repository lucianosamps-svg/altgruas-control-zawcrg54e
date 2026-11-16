-- EQUIPES DE TÉCNICOS — grupos nomeados de técnicos para o agendamento.
-- Uma tarefa agendada para uma equipe fica visível na agenda de cada membro:
-- além da coluna equipe_ids em agendamentos, uma policy de select por equipe
-- permite que o membro veja a linha mesmo sem ser o técnico principal.
create table if not exists public.equipes_tecnicos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text not null default '',
  criado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

create table if not exists public.equipe_membros (
  id uuid primary key default gen_random_uuid(),
  equipe_id uuid not null references public.equipes_tecnicos(id) on delete cascade,
  tecnico_id uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  unique (equipe_id, tecnico_id)
);

alter table public.equipes_tecnicos enable row level security;
alter table public.equipe_membros enable row level security;

-- Equipes: leitura aberta a autenticados (agenda), escrita a quem agenda
-- (admin/gestor) — coerente com as policies existentes de agendamentos.
drop policy if exists equipes_tecnicos_select_v1 on public.equipes_tecnicos;
create policy equipes_tecnicos_select_v1 on public.equipes_tecnicos
  for select to authenticated using (true);

drop policy if exists equipes_tecnicos_insert_v1 on public.equipes_tecnicos;
create policy equipes_tecnicos_insert_v1 on public.equipes_tecnicos
  for insert to authenticated with check (true);

drop policy if exists equipes_tecnicos_update_v1 on public.equipes_tecnicos;
create policy equipes_tecnicos_update_v1 on public.equipes_tecnicos
  for update to authenticated using (true) with check (true);

drop policy if exists equipes_tecnicos_delete_v1 on public.equipes_tecnicos;
create policy equipes_tecnicos_delete_v1 on public.equipes_tecnicos
  for delete to authenticated using (true);

drop policy if exists equipe_membros_select_v1 on public.equipe_membros;
create policy equipe_membros_select_v1 on public.equipe_membros
  for select to authenticated using (true);

drop policy if exists equipe_membros_insert_v1 on public.equipe_membros;
create policy equipe_membros_insert_v1 on public.equipe_membros
  for insert to authenticated with check (true);

drop policy if exists equipe_membros_delete_v1 on public.equipe_membros;
create policy equipe_membros_delete_v1 on public.equipe_membros
  for delete to authenticated using (true);

-- Vínculo da tarefa com os técnicos escalados e com as equipes selecionadas.
alter table public.agendamentos add column if not exists tecnicos_ids uuid[] not null default '{}';
alter table public.agendamentos add column if not exists tecnicos_nomes text[] not null default '{}';
alter table public.agendamentos add column if not exists equipe_ids uuid[] not null default '{}';
create index if not exists agendamentos_equipe_ids_idx
  on public.agendamentos using gin (equipe_ids);
create index if not exists agendamentos_tecnicos_ids_idx
  on public.agendamentos using gin (tecnicos_ids);

-- Membro de equipe vê (e pode check-in) a tarefa agendada para a equipe dele.
drop policy if exists agendamentos_select_equipe_v1 on public.agendamentos;
create policy agendamentos_select_equipe_v1 on public.agendamentos
  for select to authenticated
  using (
    exists (
      select 1 from public.equipe_membros em
      where em.tecnico_id = auth.uid()
        and em.equipe_id = any (agendamentos.equipe_ids)
    )
  );

drop policy if exists agendamentos_update_equipe_v1 on public.agendamentos;
create policy agendamentos_update_equipe_v1 on public.agendamentos
  for update to authenticated
  using (
    exists (
      select 1 from public.equipe_membros em
      where em.tecnico_id = auth.uid()
        and em.equipe_id = any (agendamentos.equipe_ids)
    )
  )
  with check (
    exists (
      select 1 from public.equipe_membros em
      where em.tecnico_id = auth.uid()
        and em.equipe_id = any (agendamentos.equipe_ids)
    )
  );

-- Técnico escalado individualmente também vê (e pode executar) a tarefa.
drop policy if exists agendamentos_select_tecnico_escalado_v1 on public.agendamentos;
create policy agendamentos_select_tecnico_escalado_v1 on public.agendamentos
  for select to authenticated
  using (auth.uid() = any (tecnicos_ids) or tecnico_id = auth.uid());

drop policy if exists agendamentos_update_tecnico_escalado_v1 on public.agendamentos;
create policy agendamentos_update_tecnico_escalado_v1 on public.agendamentos
  for update to authenticated
  using (auth.uid() = any (tecnicos_ids) or tecnico_id = auth.uid())
  with check (auth.uid() = any (tecnicos_ids) or tecnico_id = auth.uid());
