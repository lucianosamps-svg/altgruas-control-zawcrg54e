-- ============================================================================
-- MIGRATION: 20261102160000_gestor_ve_somente_os_dele.sql
-- Regra do Samps (02/11/2026): "o gestor só pode ver os cadastros dele.
-- somente o admin vê tudo e de todos."
--
-- Corrige três desvios encontrados depois da migration 20261102140000:
--
-- (1) A função is_altgruas_billing() incluía o GESTOR, dando a ele leitura e
--     escrita da receita de licenças de TODOS os clientes. Regra errada:
--     cobrança é assunto de admin; gestor participa do que ele cadastrou.
-- (2) clientes estava com INSERT/UPDATE/DELETE em USING (true) / WITH CHECK
--     (true) para qualquer sessão autenticada — escrita aberta no cadastro.
-- (3) obras e equipamentos tinham UPDATE/DELETE liberados a 'gestor' sem
--     recorte de propriedade: um gestor alterava ou apagava o cadastro
--     criado por outro.
--
-- Padrão aplicado: admin vê e edita tudo; gestor só as linhas em que
-- criado_por_id = auth.uid() (ou vinculadas a clientes que ele cadastrou);
-- técnicos mantêm a operação do dia a dia; cliente segue isolado no portal.
-- Idempotente: pode rodar mais de uma vez.
-- ============================================================================

-- 1) O gestor é dono desta linha?
CREATE OR REPLACE FUNCTION public.is_meu_registro(p_criado_por uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_gestor_altgruas() AND p_criado_por = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.is_meu_registro(uuid) TO authenticated;

-- 2) Cobrança passa a ser exclusiva de admin
CREATE OR REPLACE FUNCTION public.is_altgruas_billing()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.current_user_role() = 'admin';
$$;

-- 3) ASSINATURAS
DROP POLICY IF EXISTS "assinaturas_whitelabel_select" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_select" ON public.assinaturas_whitelabel
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR public.is_meu_registro(criado_por_id)
    OR (cliente_id IS NOT NULL AND cliente_id = public.current_user_construtora_id())
  );

DROP POLICY IF EXISTS "assinaturas_whitelabel_insert" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_insert" ON public.assinaturas_whitelabel
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR public.is_gestor_altgruas()
    OR (
      cliente_id IS NOT NULL
      AND cliente_id = public.current_user_construtora_id()
      AND criado_por_id = auth.uid()
      AND status = 'pendente'
      AND COALESCE(desconto_percentual, 0) = 0
    )
  );

DROP POLICY IF EXISTS "assinaturas_whitelabel_update" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_update" ON public.assinaturas_whitelabel
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 4) PAGAMENTOS DE LICENÇA
DROP POLICY IF EXISTS "pagamentos_licenca_select" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_select" ON public.pagamentos_licenca
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR public.licenca_do_usuario(assinatura_id)
    OR EXISTS (
      SELECT 1 FROM public.assinaturas_whitelabel a
      WHERE a.id = pagamentos_licenca.assinatura_id
        AND public.is_meu_registro(a.criado_por_id)
    )
  );

DROP POLICY IF EXISTS "pagamentos_licenca_insert" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_insert" ON public.pagamentos_licenca
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR (
      (
        public.licenca_do_usuario(assinatura_id)
        OR EXISTS (
          SELECT 1 FROM public.assinaturas_whitelabel a
          WHERE a.id = pagamentos_licenca.assinatura_id
            AND public.is_meu_registro(a.criado_por_id)
        )
      )
      AND status = 'informado'
      AND confirmado_por_id IS NULL
      AND confirmado_em IS NULL
      AND valor > 0
    )
  );

DROP POLICY IF EXISTS "pagamentos_licenca_update" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_update" ON public.pagamentos_licenca
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assinaturas_whitelabel a
      WHERE a.id = pagamentos_licenca.assinatura_id
        AND public.is_meu_registro(a.criado_por_id)
    )
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assinaturas_whitelabel a
      WHERE a.id = pagamentos_licenca.assinatura_id
        AND public.is_meu_registro(a.criado_por_id)
    )
  );

-- 5) CLIENTES — fecha a escrita aberta
DROP POLICY IF EXISTS "clientes_insert_manage" ON public.clientes;
CREATE POLICY "clientes_insert_manage" ON public.clientes
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR (public.is_gestor_altgruas() AND criado_por_id = auth.uid())
  );

DROP POLICY IF EXISTS "clientes_update_manage" ON public.clientes;
CREATE POLICY "clientes_update_manage" ON public.clientes
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

DROP POLICY IF EXISTS "clientes_delete_manage" ON public.clientes;
CREATE POLICY "clientes_delete_manage" ON public.clientes
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- 6) CONSTRUTORAS (tabela legada)
DROP POLICY IF EXISTS "construtoras_update" ON public.construtoras;
CREATE POLICY "construtoras_update" ON public.construtoras
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 7) OBRAS
DROP POLICY IF EXISTS "obras_update_authenticated" ON public.obras;
CREATE POLICY "obras_update_authenticated" ON public.obras
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
  );

-- 8) EQUIPAMENTOS
DROP POLICY IF EXISTS "equipamentos_update_authenticated" ON public.equipamentos;
CREATE POLICY "equipamentos_update_authenticated" ON public.equipamentos
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR proprietario_cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
    OR (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
    )
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR proprietario_cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
    OR (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
    )
  );

DROP POLICY IF EXISTS "equipamentos_delete_authenticated" ON public.equipamentos;
CREATE POLICY "equipamentos_delete_authenticated" ON public.equipamentos
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR proprietario_cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
  );

-- ---------------------------------------------------------------------------
-- CONFERÊNCIA (rodar depois)
-- ---------------------------------------------------------------------------
-- select tablename, policyname, cmd, qual, with_check
-- from pg_policies where schemaname='public'
--   and tablename in ('clientes','construtoras','obras','equipamentos',
--                     'assinaturas_whitelabel','pagamentos_licenca')
-- order by tablename, cmd;
