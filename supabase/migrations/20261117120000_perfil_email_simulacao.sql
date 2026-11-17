-- Conta de simulação de perfis (exclusiva do admin).
-- Adiciona o sinalizador que marca uma conta como criada SÓ para o admin
-- avaliar o que cada perfil vê e acessa. O e-mail de simulação é derivado do
-- papel (ex.: sim.gestor@...), por isso a unique em papel_simulado.

alter table public.profiles
  add column if not exists conta_simulacao boolean not null default false,
  add column if not exists papel_simulado text;

create unique index if not exists profiles_papel_simulado_unico
  on public.profiles (papel_simulado)
  where conta_simulacao is true;

comment on column public.profiles.conta_simulacao is
  'Conta criada apenas para o admin simular o login deste papel. Não é pessoa real.';
comment on column public.profiles.papel_simulado is
  'Papel alvo da conta de simulação (ex.: gestor, tecnico_manutencao). Único entre contas de simulação.';
