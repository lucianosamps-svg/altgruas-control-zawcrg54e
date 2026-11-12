-- ============================================================================
-- MIGRATION: 20261111200000_gestor_parceiro_comercial.sql
-- Redefinição do papel 'gestor': de equipe interna da AltGruas para
-- PARCEIRO COMERCIAL DE REGIÃO. Ele vende o AltGruas Control para construtoras
-- em regiões onde a AltGruas ainda não tem clientes e recebe 40% de comissão
-- sobre o valor mensal do serviço das construtoras da carteira dele.
--
-- O gestor parceiro NÃO é mais equipe interna: ele vê SOMENTE a carteira dele
-- (construtoras, obras, equipamentos, clientes e atendimentos das construtoras
-- vinculadas a ele). Gestor sem carteira não vê dado de cliente nenhum.
-- Admin continua vendo tudo.
-- ============================================================================

-- 1) Região de atuação no perfil do gestor (termo neutro; o app nunca cita cidades)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS regiao_atuacao text NOT NULL DEFAULT '';

-- 2) Carteira: gestor parceiro vinculado à construtora (tabela clientes, a
-- entidade "construtora" do app) + valor mensal do serviço para o cálculo da
-- comissão de 40% (cobrança manual no piloto — sem checkout/gateway)
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS gestor_parceiro_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS valor_mensal_servico numeric(12,2) NOT NULL DEFAULT 0;
ALTER TABLE public.construtoras ADD COLUMN IF NOT EXISTS gestor_parceiro_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_clientes_gestor_parceiro ON public.clientes(gestor_parceiro_id);
CREATE INDEX IF NOT EXISTS idx_construtoras_gestor_parceiro ON public.construtoras(gestor_parceiro_id);

-- ---------------------------------------------------------------------------
-- 3) Helpers da carteira (SECURITY DEFINER para evitar recursão de RLS)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_gestor_parceiro()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.papel = 'gestor'
  );
$function$;

CREATE OR REPLACE FUNCTION public.gestor_carteira_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT c.id FROM public.clientes c WHERE c.gestor_parceiro_id = auth.uid();
$function$;

-- 4) O gestor SAI da equipe interna do banco: is_altgruas_team() passa a
-- excluí-lo. Todas as policies que liberavam o gestor pela equipe interna
-- param de valer para ele; o acesso do gestor passa a ser:
--   a) registros criados por ele (branch is_gestor_altgruas já existente) e
--   b) as novas policies de carteira abaixo (somente SELECT).
CREATE OR REPLACE FUNCTION public.is_altgruas_team()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.papel IN (
        'admin', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'
      )
      AND COALESCE(p.vinculo_tipo, 'altgruas') = 'altgruas'
  );
$function$;

-- ---------------------------------------------------------------------------
-- 5) Policies ADITIVAS de carteira (somente leitura, escopo do parceiro)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "clientes_carteira_gestor_select" ON public.clientes;
CREATE POLICY "clientes_carteira_gestor_select" ON public.clientes
  FOR SELECT TO authenticated
  USING (public.is_gestor_parceiro() AND id IN (SELECT public.gestor_carteira_ids()));

DROP POLICY IF EXISTS "construtoras_carteira_gestor_select" ON public.construtoras;
CREATE POLICY "construtoras_carteira_gestor_select" ON public.construtoras
  FOR SELECT TO authenticated
  USING (public.is_gestor_parceiro() AND id IN (SELECT public.gestor_carteira_ids()));

DROP POLICY IF EXISTS "obras_carteira_gestor_select" ON public.obras;
CREATE POLICY "obras_carteira_gestor_select" ON public.obras
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND COALESCE(cliente_id, construtora_id) IN (SELECT public.gestor_carteira_ids())
  );

DROP POLICY IF EXISTS "equipamentos_carteira_gestor_select" ON public.equipamentos;
CREATE POLICY "equipamentos_carteira_gestor_select" ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND (
      proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
      OR obra_atual_id IN (
        SELECT o.id FROM public.obras o
        WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
      )
    )
  );

DROP POLICY IF EXISTS "eventos_carteira_gestor_select" ON public.eventos;
CREATE POLICY "eventos_carteira_gestor_select" ON public.eventos
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND equipamento_id IN (
      SELECT e.id FROM public.equipamentos e
      WHERE e.proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
         OR e.obra_atual_id IN (
           SELECT o.id FROM public.obras o
           WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
         )
    )
  );

DROP POLICY IF EXISTS "documentos_carteira_gestor_select" ON public.documentos;
CREATE POLICY "documentos_carteira_gestor_select" ON public.documentos
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND equipamento_id IN (
      SELECT e.id FROM public.equipamentos e
      WHERE e.proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
         OR e.obra_atual_id IN (
           SELECT o.id FROM public.obras o
           WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
         )
    )
  );

-- fotos NÃO tem equipamento_id: liga-se ao equipamento pelo evento.
DROP POLICY IF EXISTS "fotos_carteira_gestor_select" ON public.fotos;
CREATE POLICY "fotos_carteira_gestor_select" ON public.fotos
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND evento_id IN (
      SELECT ev.id FROM public.eventos ev
      WHERE ev.equipamento_id IN (
        SELECT e.id FROM public.equipamentos e
        WHERE e.proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
           OR e.obra_atual_id IN (
             SELECT o.id FROM public.obras o
             WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
           )
      )
    )
  );

DROP POLICY IF EXISTS "agendamentos_carteira_gestor_select" ON public.agendamentos;
CREATE POLICY "agendamentos_carteira_gestor_select" ON public.agendamentos
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND (
      obra_id IN (
        SELECT o.id FROM public.obras o
        WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
      )
      OR equipamento_id IN (
        SELECT e.id FROM public.equipamentos e
        WHERE e.proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
           OR e.obra_atual_id IN (
             SELECT o.id FROM public.obras o
             WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
           )
      )
    )
  );

DROP POLICY IF EXISTS "relatorios_carteira_gestor_select" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_carteira_gestor_select" ON public.relatorios_atendimento
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND (
      obra_id IN (
        SELECT o.id FROM public.obras o
        WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
      )
      OR equipamento_id IN (
        SELECT e.id FROM public.equipamentos e
        WHERE e.proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
           OR e.obra_atual_id IN (
             SELECT o.id FROM public.obras o
             WHERE COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
           )
      )
    )
  );

DROP POLICY IF EXISTS "locacoes_carteira_gestor_select" ON public.locacoes;
CREATE POLICY "locacoes_carteira_gestor_select" ON public.locacoes
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND cliente_locatario_id IN (SELECT public.gestor_carteira_ids())
  );

DROP POLICY IF EXISTS "solicitacoes_carteira_gestor_select" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_carteira_gestor_select" ON public.solicitacoes_servico
  FOR SELECT TO authenticated
  USING (
    public.is_gestor_parceiro()
    AND (
      cliente_id IN (SELECT public.gestor_carteira_ids())
      OR construtora_id IN (SELECT public.gestor_carteira_ids())
    )
  );

-- ---------------------------------------------------------------------------
-- 6) Admin edita a carteira: colunas novas da construtora editáveis pelo admin
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "clientes_carteira_admin_update" ON public.clientes;
CREATE POLICY "clientes_carteira_admin_update" ON public.clientes
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');
