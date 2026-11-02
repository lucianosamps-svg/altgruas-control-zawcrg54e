-- ============================================================================
-- MIGRATION: 20261102170000_fecha_documentos_e_contratos.sql
-- Fecha as 8 tabelas que ainda estavam com policy USING (true) / WITH CHECK
-- (true) para qualquer sessão autenticada — nomes como "manage_admin" e
-- "select" davam a impressão de restrição, mas a regra era literalmente "true".
--
-- Impacto medido antes da correção: um técnico_manutencao logado lia
-- 1 contrato, 5 documentos da empresa e 13 certificados de técnicos; e podia
-- apagar qualquer um deles. O cliente via TODOS os documentos da AltGruas.
--
-- Regra aplicada (a mesma do resto do app):
--   admin      → vê e edita tudo, de todos
--   gestor     → só o que ele cadastrou (criado_por_id = auth.uid())
--   técnico    → lê a operação (equipe), não administra
--   cliente    → só o que é dele (contrato, pacote, envio); documento da
--                AltGruas apenas quando empacotado/enviado para ele
-- ============================================================================

-- 1) Coluna de propriedade onde faltava
ALTER TABLE public.contratos                ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.documentos_empresa       ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.envios_documentos        ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.tecnico_certificados     ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.vinculos_tecnicos_obras  ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.auditoria_acessos        ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_contratos_criado_por            ON public.contratos(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_documentos_empresa_criado_por   ON public.documentos_empresa(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_envios_documentos_criado_por    ON public.envios_documentos(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_tecnico_certificados_criado_por ON public.tecnico_certificados(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_vinculos_criado_por             ON public.vinculos_tecnicos_obras(criado_por_id);

-- 2) TÉCNICO / CERTIFICADOS
DROP POLICY IF EXISTS "certificados_manage_admin" ON public.tecnico_certificados;
DROP POLICY IF EXISTS "certificados_select" ON public.tecnico_certificados;
DROP POLICY IF EXISTS "certificados_manage" ON public.tecnico_certificados;
DROP POLICY IF EXISTS "certificados_select_admin" ON public.tecnico_certificados;
CREATE POLICY "certificados_select" ON public.tecnico_certificados
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'admin'
    OR public.is_meu_registro(criado_por_id)
    OR public.is_altgruas_team()
  );
CREATE POLICY "certificados_manage" ON public.tecnico_certificados
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 3) PERFIL DO TÉCNICO (dono = user_id)
DROP POLICY IF EXISTS "tecnicos_manage_admin" ON public.tecnicos_perfis;
DROP POLICY IF EXISTS "tecnicos_select" ON public.tecnicos_perfis;
DROP POLICY IF EXISTS "tecnicos_manage" ON public.tecnicos_perfis;
CREATE POLICY "tecnicos_select" ON public.tecnicos_perfis
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'admin'
    OR user_id = auth.uid()
    OR public.is_altgruas_team()
  );
CREATE POLICY "tecnicos_manage" ON public.tecnicos_perfis
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin' OR user_id = auth.uid() OR public.is_gestor_altgruas())
  WITH CHECK (public.current_user_role() = 'admin' OR user_id = auth.uid() OR public.is_gestor_altgruas());

-- 4) CONTRATOS
DROP POLICY IF EXISTS "contratos_manage_admin" ON public.contratos;
DROP POLICY IF EXISTS "contratos_select" ON public.contratos;
DROP POLICY IF EXISTS "contratos_manage" ON public.contratos;
CREATE POLICY "contratos_select" ON public.contratos
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'admin'
    OR public.is_meu_registro(criado_por_id)
    OR public.is_altgruas_team()
    OR (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
  );
CREATE POLICY "contratos_manage" ON public.contratos
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 5) DOCUMENTOS DA EMPRESA (repositório da AltGruas; cliente só o que foi enviado)
DROP POLICY IF EXISTS "doc_empresa_manage_admin" ON public.documentos_empresa;
DROP POLICY IF EXISTS "doc_empresa_select" ON public.documentos_empresa;
DROP POLICY IF EXISTS "doc_empresa_manage" ON public.documentos_empresa;
CREATE POLICY "doc_empresa_select" ON public.documentos_empresa
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'admin'
    OR public.is_meu_registro(criado_por_id)
    OR public.is_altgruas_team()
    OR EXISTS (
      SELECT 1 FROM public.pacotes_fechamento p
      WHERE p.construtora_id = public.current_user_construtora_id()
        AND p.documentos_empresa_ids @> to_jsonb(documentos_empresa.id::text)
    )
    OR EXISTS (
      SELECT 1 FROM public.envios_documentos e
      WHERE e.construtora_id = public.current_user_construtora_id()
        AND e.pacote_id IS NOT NULL
    )
  );
CREATE POLICY "doc_empresa_manage" ON public.documentos_empresa
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 6) ENVIOS DE DOCUMENTOS
DROP POLICY IF EXISTS "envios_manage_admin" ON public.envios_documentos;
DROP POLICY IF EXISTS "envios_select" ON public.envios_documentos;
DROP POLICY IF EXISTS "envios_manage" ON public.envios_documentos;
CREATE POLICY "envios_select" ON public.envios_documentos
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'admin'
    OR public.is_meu_registro(criado_por_id)
    OR public.is_altgruas_team()
    OR (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
  );
CREATE POLICY "envios_manage" ON public.envios_documentos
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 7) PACOTES DE FECHAMENTO
DROP POLICY IF EXISTS "pacotes_manage_admin" ON public.pacotes_fechamento;
DROP POLICY IF EXISTS "pacotes_select" ON public.pacotes_fechamento;
DROP POLICY IF EXISTS "pacotes_manage" ON public.pacotes_fechamento;
CREATE POLICY "pacotes_select" ON public.pacotes_fechamento
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'admin'
    OR public.is_meu_registro(criado_por_id)
    OR public.is_altgruas_team()
    OR (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
  );
CREATE POLICY "pacotes_manage" ON public.pacotes_fechamento
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 8) VÍNCULOS TÉCNICO × OBRA
DROP POLICY IF EXISTS "vinculos_manage_admin" ON public.vinculos_tecnicos_obras;
DROP POLICY IF EXISTS "vinculos_select" ON public.vinculos_tecnicos_obras;
DROP POLICY IF EXISTS "vinculos_manage" ON public.vinculos_tecnicos_obras;
CREATE POLICY "vinculos_select" ON public.vinculos_tecnicos_obras
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'admin'
    OR public.is_meu_registro(criado_por_id)
    OR public.is_altgruas_team()
    OR (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
  );
CREATE POLICY "vinculos_manage" ON public.vinculos_tecnicos_obras
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id))
  WITH CHECK (public.current_user_role() = 'admin' OR public.is_meu_registro(criado_por_id));

-- 9) AUDITORIA — registro de quem acessou documento: leitura só admin
DROP POLICY IF EXISTS "auditoria_select" ON public.auditoria_acessos;
DROP POLICY IF EXISTS "auditoria_delete_admin" ON public.auditoria_acessos;
DROP POLICY IF EXISTS "auditoria_select_admin" ON public.auditoria_acessos;
CREATE POLICY "auditoria_select_admin" ON public.auditoria_acessos
  FOR SELECT TO authenticated USING (public.current_user_role() = 'admin');
CREATE POLICY "auditoria_delete_admin" ON public.auditoria_acessos
  FOR DELETE TO authenticated USING (public.current_user_role() = 'admin');
