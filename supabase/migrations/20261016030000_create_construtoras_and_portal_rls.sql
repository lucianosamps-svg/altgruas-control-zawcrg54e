-- Migration: 20261016030000_create_construtoras_and_portal_rls.sql
-- Fase 3: Portal da Construtora (Somente Leitura e Isolamento por Construtora)

-- 1. Criar tabela de construtoras
CREATE TABLE IF NOT EXISTS public.construtoras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  cnpj TEXT,
  contato TEXT,
  email TEXT,
  telefone TEXT,
  endereco TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger para updated_at em construtoras
DROP TRIGGER IF EXISTS set_construtoras_updated_at ON public.construtoras;
CREATE TRIGGER set_construtoras_updated_at
  BEFORE UPDATE ON public.construtoras
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 2. Adicionar construtora_id em obras
ALTER TABLE public.obras ADD COLUMN IF NOT EXISTS construtora_id UUID REFERENCES public.construtoras(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_obras_construtora_id ON public.obras(construtora_id);

-- 3. Adicionar construtora_id em profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS construtora_id UUID REFERENCES public.construtoras(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_construtora_id ON public.profiles(construtora_id);

-- 4. Função auxiliar para obter a construtora_id do usuário atual
CREATE OR REPLACE FUNCTION public.current_user_construtora_id()
RETURNS UUID AS $$
DECLARE
  v_cid UUID;
BEGIN
  SELECT construtora_id INTO v_cid FROM public.profiles WHERE id = auth.uid();
  RETURN v_cid;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 5. Atualizar handle_new_user para capturar construtora_id do raw_user_meta_data
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  users_count INT;
  initial_role TEXT;
  user_name TEXT;
  user_cid UUID;
BEGIN
  SELECT COUNT(*) INTO users_count FROM public.profiles;
  
  -- Se for o primeiríssimo usuário registrado, bootstrap como admin
  IF users_count = 0 THEN
    initial_role := 'admin';
  ELSE
    initial_role := COALESCE(NEW.raw_user_meta_data->>'papel', 'tecnico');
    IF initial_role NOT IN ('tecnico', 'gestor', 'admin', 'construtora') THEN
      initial_role := 'tecnico';
    END IF;
  END IF;

  user_name := COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1));
  IF user_name = '' THEN
    user_name := split_part(NEW.email, '@', 1);
  END IF;

  IF NEW.raw_user_meta_data->>'construtora_id' IS NOT NULL AND NEW.raw_user_meta_data->>'construtora_id' <> '' THEN
    BEGIN
      user_cid := (NEW.raw_user_meta_data->>'construtora_id')::UUID;
    EXCEPTION WHEN OTHERS THEN
      user_cid := NULL;
    END;
  ELSE
    user_cid := NULL;
  END IF;

  INSERT INTO public.profiles (id, email, nome, papel, construtora_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    user_name,
    initial_role,
    user_cid
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    nome = CASE WHEN public.profiles.nome = '' THEN EXCLUDED.nome ELSE public.profiles.nome END,
    construtora_id = COALESCE(public.profiles.construtora_id, EXCLUDED.construtora_id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. HABILITAR RLS NA TABELA construtoras
ALTER TABLE public.construtoras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "construtoras_select" ON public.construtoras;
CREATE POLICY "construtoras_select" ON public.construtoras
  FOR SELECT TO authenticated
  USING (
    -- Admin, gestor e técnico vêem todas as construtoras
    public.current_user_role() IN ('admin', 'gestor', 'tecnico')
    -- Usuário construtora só vê a sua própria construtora
    OR (public.current_user_role() = 'construtora' AND id = public.current_user_construtora_id())
  );

DROP POLICY IF EXISTS "construtoras_insert" ON public.construtoras;
CREATE POLICY "construtoras_insert" ON public.construtoras
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "construtoras_update" ON public.construtoras;
CREATE POLICY "construtoras_update" ON public.construtoras
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "construtoras_delete" ON public.construtoras;
CREATE POLICY "construtoras_delete" ON public.construtoras
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- 7. AJUSTAR RLS EM OBRAS
DROP POLICY IF EXISTS "obras_select_authenticated" ON public.obras;
CREATE POLICY "obras_select_authenticated" ON public.obras
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND construtora_id IS NOT NULL
      AND construtora_id = public.current_user_construtora_id()
    )
  );

-- As políticas de escrita em obras já exigiam admin/gestor (usuário construtora é impedido por padrão).
-- Garantir que INSERT / UPDATE / DELETE continuam bloqueados para construtora:
DROP POLICY IF EXISTS "obras_insert_authenticated" ON public.obras;
CREATE POLICY "obras_insert_authenticated" ON public.obras
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "obras_update_authenticated" ON public.obras;
CREATE POLICY "obras_update_authenticated" ON public.obras
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "obras_delete_authenticated" ON public.obras;
CREATE POLICY "obras_delete_authenticated" ON public.obras
  FOR DELETE TO authenticated USING (public.current_user_role() = 'admin');

-- 8. AJUSTAR RLS EM EQUIPAMENTOS
DROP POLICY IF EXISTS "equipamentos_select_authenticated" ON public.equipamentos;
CREATE POLICY "equipamentos_select_authenticated" ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND obra_atual_id IS NOT NULL
      AND obra_atual_id IN (
        SELECT o.id FROM public.obras o
        WHERE o.construtora_id IS NOT NULL
        AND o.construtora_id = public.current_user_construtora_id()
      )
    )
  );

-- Escrita em equipamentos: somente admin/gestor/tecnico (construtora NÃO pode)
DROP POLICY IF EXISTS "equipamentos_insert_authenticated" ON public.equipamentos;
CREATE POLICY "equipamentos_insert_authenticated" ON public.equipamentos
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "equipamentos_update_authenticated" ON public.equipamentos;
CREATE POLICY "equipamentos_update_authenticated" ON public.equipamentos
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor', 'tecnico'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico'));

DROP POLICY IF EXISTS "equipamentos_delete_authenticated" ON public.equipamentos;
CREATE POLICY "equipamentos_delete_authenticated" ON public.equipamentos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- 9. AJUSTAR RLS EM EVENTOS
DROP POLICY IF EXISTS "eventos_select_authenticated" ON public.eventos;
CREATE POLICY "eventos_select_authenticated" ON public.eventos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        JOIN public.obras o ON eq.obra_atual_id = o.id
        WHERE o.construtora_id IS NOT NULL
        AND o.construtora_id = public.current_user_construtora_id()
      )
    )
  );

DROP POLICY IF EXISTS "eventos_insert_authenticated" ON public.eventos;
CREATE POLICY "eventos_insert_authenticated" ON public.eventos
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico'));

DROP POLICY IF EXISTS "eventos_update_authenticated" ON public.eventos;
CREATE POLICY "eventos_update_authenticated" ON public.eventos
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor', 'tecnico'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico'));

DROP POLICY IF EXISTS "eventos_delete_authenticated" ON public.eventos;
CREATE POLICY "eventos_delete_authenticated" ON public.eventos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- 10. AJUSTAR RLS EM DOCUMENTOS
DROP POLICY IF EXISTS "documentos_select_authenticated" ON public.documentos;
CREATE POLICY "documentos_select_authenticated" ON public.documentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        JOIN public.obras o ON eq.obra_atual_id = o.id
        WHERE o.construtora_id IS NOT NULL
        AND o.construtora_id = public.current_user_construtora_id()
      )
    )
  );

DROP POLICY IF EXISTS "documentos_insert_authenticated" ON public.documentos;
CREATE POLICY "documentos_insert_authenticated" ON public.documentos
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "documentos_update_authenticated" ON public.documentos;
CREATE POLICY "documentos_update_authenticated" ON public.documentos
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "documentos_delete_authenticated" ON public.documentos;
CREATE POLICY "documentos_delete_authenticated" ON public.documentos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- 11. AJUSTAR RLS EM FOTOS
DROP POLICY IF EXISTS "fotos_select_authenticated" ON public.fotos;
CREATE POLICY "fotos_select_authenticated" ON public.fotos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND evento_id IN (
        SELECT ev.id FROM public.eventos ev
        JOIN public.equipamentos eq ON ev.equipamento_id = eq.id
        JOIN public.obras o ON eq.obra_atual_id = o.id
        WHERE o.construtora_id IS NOT NULL
        AND o.construtora_id = public.current_user_construtora_id()
      )
    )
  );

DROP POLICY IF EXISTS "fotos_insert_authenticated" ON public.fotos;
CREATE POLICY "fotos_insert_authenticated" ON public.fotos
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico'));

DROP POLICY IF EXISTS "fotos_update_authenticated" ON public.fotos;
CREATE POLICY "fotos_update_authenticated" ON public.fotos
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor', 'tecnico'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico'));

DROP POLICY IF EXISTS "fotos_delete_authenticated" ON public.fotos;
CREATE POLICY "fotos_delete_authenticated" ON public.fotos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- 12. AJUSTAR RLS EM ALERTA_CONFIGS
-- Leitura permitida para todos autenticados (construtora precisa ler os limiares para calcular alertas)
-- Escrita restrita a admin/gestor
DROP POLICY IF EXISTS "alerta_configs_select_authenticated" ON public.alerta_configs;
CREATE POLICY "alerta_configs_select_authenticated" ON public.alerta_configs
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "alerta_configs_insert_authenticated" ON public.alerta_configs;
CREATE POLICY "alerta_configs_insert_authenticated" ON public.alerta_configs
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "alerta_configs_update_authenticated" ON public.alerta_configs;
CREATE POLICY "alerta_configs_update_authenticated" ON public.alerta_configs
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "alerta_configs_delete_authenticated" ON public.alerta_configs;
CREATE POLICY "alerta_configs_delete_authenticated" ON public.alerta_configs
  FOR DELETE TO authenticated USING (public.current_user_role() = 'admin');

-- 13. AJUSTAR RLS EM PROFILES
-- Usuário construtora só pode ver seu próprio perfil ou admin/gestor vê todos
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico')
    OR id = auth.uid()
  );
