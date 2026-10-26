-- Migration: 20261027100000_fix_auvo_import_rls_and_permissions.sql
-- Garante que administradores, gestores e técnicos possam inserir e consultar
-- eventos, documentos e fotos importados de relatórios técnicos (Auvo / Manutenções).

-- 1. Políticas de DOCUMENTOS
DROP POLICY IF EXISTS "documentos_insert_authenticated" ON public.documentos;
CREATE POLICY "documentos_insert_authenticated" ON public.documentos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  );

DROP POLICY IF EXISTS "documentos_update_authenticated" ON public.documentos;
CREATE POLICY "documentos_update_authenticated" ON public.documentos
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  )
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  );

DROP POLICY IF EXISTS "documentos_select_authenticated" ON public.documentos;
CREATE POLICY "documentos_select_authenticated" ON public.documentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND (
        equipamento_id IS NULL
        OR equipamento_id IN (
          SELECT eq.id FROM public.equipamentos eq
          JOIN public.obras ob ON eq.obra_atual_id = ob.id
          WHERE ob.construtora_id = public.current_user_construtora_id()
             OR ob.cliente_id = public.current_user_construtora_id()
        )
      )
    )
  );

-- 2. Políticas de EVENTOS
DROP POLICY IF EXISTS "eventos_insert_authenticated" ON public.eventos;
CREATE POLICY "eventos_insert_authenticated" ON public.eventos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  );

DROP POLICY IF EXISTS "eventos_update_authenticated" ON public.eventos;
CREATE POLICY "eventos_update_authenticated" ON public.eventos
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  )
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  );

DROP POLICY IF EXISTS "eventos_select_authenticated" ON public.eventos;
CREATE POLICY "eventos_select_authenticated" ON public.eventos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        JOIN public.obras ob ON eq.obra_atual_id = ob.id
        WHERE ob.construtora_id = public.current_user_construtora_id()
           OR ob.cliente_id = public.current_user_construtora_id()
      )
    )
  );

-- 3. Políticas de FOTOS
DROP POLICY IF EXISTS "fotos_insert_authenticated" ON public.fotos;
CREATE POLICY "fotos_insert_authenticated" ON public.fotos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  );

DROP POLICY IF EXISTS "fotos_update_authenticated" ON public.fotos;
CREATE POLICY "fotos_update_authenticated" ON public.fotos
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  )
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'tecnico_diagnostico')
  );

DROP POLICY IF EXISTS "fotos_select_authenticated" ON public.fotos;
CREATE POLICY "fotos_select_authenticated" ON public.fotos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND evento_id IN (
        SELECT ev.id FROM public.eventos ev
        JOIN public.equipamentos eq ON ev.equipamento_id = eq.id
        JOIN public.obras ob ON eq.obra_atual_id = ob.id
        WHERE ob.construtora_id = public.current_user_construtora_id()
           OR ob.cliente_id = public.current_user_construtora_id()
      )
    )
  );
