-- ============================================================================
-- MIGRATION: 20261029120000_alinhar_rls_perfis_lado_cliente.sql
--
-- OBJETIVO: alinhar as policies de RLS à matriz de perfis do app
-- (src/data/perfisPermissoesData.ts). Antes desta migration havia divergências
-- entre o que o MENU mostrava e o que o BANCO permitia.
--
-- PROBLEMAS CORRIGIDOS
--
-- 1) POPs NeRo — o perfil operador e sinaleiro têm 'POPs NeRo' na matriz de
--    permissões (e o menu mostra o item), mas a policy
--    pop_nero_select_authenticated os EXCLUÍA explicitamente. Resultado: o
--    usuário clicava e a tela vinha vazia.
--    A matriz é a fonte de verdade: operador e sinaleiro VEEM os POPs (é o
--    material de segurança que eles precisam ler antes de operar).
--
-- 2) Locações / Equipamentos / Obras / Relatórios / Documentos — as policies
--    tratavam o lado cliente como se fosse só 'construtora' ou
--    'representante_legal'. Os perfis engenheiro, sst, mestre_obra, operador e
--    sinaleiro ficavam de fora da leitura do portal.
--    Agora todo perfil de lado cliente lê os dados da PRÓPRIA empresa.
--
-- 3) Escrita de campo (agendamentos/relatórios) — mantida restrita à equipe
--    AltGruas, como manda a matriz: o lado cliente não executa atendimento.
--
-- FONTE DE VERDADE DOS PAPÉIS: public.current_user_role()
-- Lado cliente = ('construtora', 'representante_legal', 'engenheiro', 'sst',
--                 'tecnico_seguranca', 'mestre_obra', 'operador', 'sinaleiro')
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. POPs NeRo — liberar para operador e sinaleiro (alinhado à matriz)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "pop_nero_select_authenticated" ON public.pop_nero;
DROP POLICY IF EXISTS "pop_nero_select" ON public.pop_nero;

CREATE POLICY "pop_nero_select_authenticated" ON public.pop_nero
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin', 'gestor',
      'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico',
      'construtora', 'representante_legal',
      'engenheiro', 'sst', 'tecnico_seguranca', 'mestre_obra',
      'operador', 'sinaleiro'
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Matriz POP NeRo — leitura para quem tem o módulo na matriz
--    (admin, gestor, tecnico_diagnostico, engenheiro, sst, tecnico_seguranca)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "matriz_pop_select_authenticated" ON public.matriz_pop_nero;

CREATE POLICY "matriz_pop_select" ON public.matriz_pop_nero
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin', 'gestor', 'tecnico_diagnostico', 'engenheiro', 'sst', 'tecnico_seguranca'
    )
  );

-- ---------------------------------------------------------------------------
-- 3. OBRAS — todo perfil de lado cliente lê as obras da PRÓPRIA empresa
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "obras_select" ON public.obras;

CREATE POLICY "obras_select" ON public.obras
  FOR SELECT TO authenticated
  USING (
    -- equipe AltGruas vê tudo
    public.current_user_role() IN (
      'admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'
    )
    -- lado cliente vê somente as obras do próprio cliente
    OR (
      public.current_user_role() IN (
        'construtora', 'representante_legal', 'engenheiro', 'sst',
        'tecnico_seguranca', 'mestre_obra', 'operador', 'sinaleiro'
      )
      AND cliente_id = public.current_user_construtora_id()
    )
  );

-- ---------------------------------------------------------------------------
-- 4. EQUIPAMENTOS — lado cliente lê os equipamentos das obras da empresa
--    e os equipamentos de sua propriedade (locadora)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "equipamentos_select" ON public.equipamentos;

CREATE POLICY "equipamentos_select" ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'
    )
    OR (
      public.current_user_role() IN (
        'construtora', 'representante_legal', 'engenheiro', 'sst',
        'tecnico_seguranca', 'mestre_obra', 'operador', 'sinaleiro'
      )
      AND (
        proprietario_cliente_id = public.current_user_construtora_id()
        OR obra_atual_id IN (
          SELECT o.id FROM public.obras o
          WHERE o.cliente_id = public.current_user_construtora_id()
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 5. LOCAÇÕES — lado cliente lê somente as locações da própria empresa
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "locacoes_select" ON public.locacoes;

CREATE POLICY "locacoes_select" ON public.locacoes
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico')
    OR (
      public.current_user_role() IN (
        'construtora', 'representante_legal', 'engenheiro', 'sst',
        'tecnico_seguranca', 'mestre_obra', 'operador', 'sinaleiro'
      )
      AND locataria_id = public.current_user_construtora_id()
    )
  );

-- ---------------------------------------------------------------------------
-- 6. DOCUMENTOS — lado cliente lê os documentos dos equipamentos que enxerga
--    (apólice, laudo, ART, certificado). O portal já tem a aba de documentos.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "documentos_select" ON public.documentos;

CREATE POLICY "documentos_select" ON public.documentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'
    )
    OR (
      public.current_user_role() IN (
        'construtora', 'representante_legal', 'engenheiro', 'sst',
        'tecnico_seguranca', 'mestre_obra', 'operador', 'sinaleiro'
      )
      AND equipamento_id IN (
        SELECT e.id FROM public.equipamentos e
        WHERE e.proprietario_cliente_id = public.current_user_construtora_id()
           OR e.obra_atual_id IN (
             SELECT o.id FROM public.obras o
             WHERE o.cliente_id = public.current_user_construtora_id()
           )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 7. SOLICITAÇÕES — leitura: lado cliente vê as da própria empresa
--    (operador e sinaleiro continuam sem o PAINEL, mas veem as que eles
--     próprios abriram — mantido o comportamento anterior)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "solicitacoes_servico_select" ON public.solicitacoes_servico;

CREATE POLICY "solicitacoes_servico_select" ON public.solicitacoes_servico
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst'
    )
    OR (
      public.current_user_role() IN (
        'construtora', 'representante_legal', 'engenheiro', 'sst',
        'tecnico_seguranca', 'mestre_obra', 'operador', 'sinaleiro'
      )
      AND (
        (cliente_id IS NOT NULL AND cliente_id = public.current_user_construtora_id())
        OR (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
        OR solicitante_id = auth.uid()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 8. AGENDAMENTOS / RELATÓRIOS — NÃO alterados nesta migration.
--    Escrita de campo continua exclusiva da equipe AltGruas (matriz).
--    O lado cliente segue apenas com leitura das obras da própria empresa,
--    conforme já definido em 20261028120000.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 9. CONFERÊNCIA — deixa registrado no log o que passou a valer
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  RAISE NOTICE 'RLS alinhada à matriz de perfis: POPs NeRo liberado para operador/sinaleiro; lado cliente unificado (engenheiro, sst, mestre_obra, operador, sinaleiro).';
END $$;
