-- Carteira de construtoras por gestor (parceiro comercial de região).
--
-- Regra do usuário: a gestão segue o LUGAR DA OBRA, não o CNPJ da sede.
-- Uma construtora pode ter obras em regiões de gestores diferentes, então
-- passa a admitir VÁRIOS gestores vinculados (clientes.gestores_ids),
-- mantendo gestor_parceiro_id (coluna legada) espelhado com o 1º da lista
-- para não quebrar policies, views e telas existentes.

alter table public.clientes
  add column if not exists gestores_ids uuid[] not null default '{}';

create index if not exists idx_clientes_gestores_ids
  on public.clientes using gin (gestores_ids);

-- Espelha o 1º gestor da lista na coluna legada usada por policies/views.
create or replace function public.sincronizar_gestor_parceiro()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  new.gestor_parceiro_id := coalesce(new.gestores_ids[1], null);
  return new;
end;
$function$;

drop trigger if exists trg_sincronizar_gestor_parceiro on public.clientes;
create trigger trg_sincronizar_gestor_parceiro
  before insert or update of gestores_ids on public.clientes
  for each row execute function public.sincronizar_gestor_parceiro();

-- Dados legados: quem tinha gestor_parceiro_id entra na lista.
update public.clientes
  set gestores_ids = array[gestor_parceiro_id]
  where gestor_parceiro_id is not null
    and (gestores_ids is null or gestores_ids = '{}');

-- Quando quem cadastra é um gestor, a construtora entra na carteira dele.
create or replace function public.atribuir_carteira_gestor_criador()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_papel text;
begin
  select papel into v_papel from public.profiles where id = new.criado_por_id;
  if v_papel = 'gestor' then
    if new.gestores_ids is null or new.gestores_ids = '{}' then
      new.gestores_ids := array[new.criado_por_id];
      new.gestor_parceiro_id := new.criado_por_id;
    elsif not (new.criado_por_id = any (new.gestores_ids)) then
      new.gestores_ids := array_prepend(new.criado_por_id, new.gestores_ids);
      new.gestor_parceiro_id := new.criado_por_id;
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_atribuir_carteira_gestor_criador on public.clientes;
create trigger trg_atribuir_carteira_gestor_criador
  before insert on public.clientes
  for each row execute function public.atribuir_carteira_gestor_criador();

-- Carteira consolidada: uma linha por construtora × gestor vinculado.
-- A comissão vem do canal do gestor no banco (profiles.percentual_comissao),
-- nunca de constante no código (a exceção do 50% é configurada por lá).
create or replace view public.vw_carteira_gestor as
select
  g.gestor_id,
  c.id            as cliente_id,
  c.razao_social,
  c.nome_fantasia,
  c.uf,
  c.status_comercial,
  c.valor_mensal_servico,
  p.nome          as gestor_nome,
  p.regiao_atuacao as gestor_regiao,
  p.percentual_comissao as gestor_percentual,
  c.valor_mensal_servico * p.percentual_comissao / 100.0 as comissao_gestor
from public.clientes c
cross join unnest(c.gestores_ids) as g(gestor_id)
left join public.profiles p on p.id = g.gestor_id;

grant select on public.vw_carteira_gestor to authenticated;
