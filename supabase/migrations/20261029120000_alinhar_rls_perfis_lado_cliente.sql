-- ============================================================================
-- MIGRATION: 20261029120000_alinhar_rls_perfis_lado_cliente.sql
--
-- OBJETIVO: alinhar a RLS à matriz de perfis do app
-- (src/data/perfisPermissoesData.ts), que é a fonte de verdade das permissões.
--
-- DEFEITO CORRIGIDO (o único que exige mudança no banco)
--
-- POPs NeRo — o perfil operador e sinaleiro têm 'POPs NeRo' na matriz e o menu
-- mostra o item, mas a policy pop_nero_select_authenticated da migration
-- 20261017094500 os EXCLUÍA explicitamente:
--     AND NOT (current_user_role() IN ('operador', 'sinaleiro'))
-- Resultado: o usuário clicava no menu e a tela vinha vazia.
--
-- A matriz é a fonte de verdade: operador e sinaleiro DEVEM ler os POPs — é o
-- material de segurança que precisam consultar antes de operar. A restrição
-- original fazia sentido quando o POP era tratado como documento interno de
-- governança; hoje ele é o material de campo do NeRo.
--
-- ESCOPO DELIBERADAMENTE MÍNIMO
-- As demais tabelas (obras, equipamentos, locacoes, documentos,
-- solicitacoes_servico) já filtram o lado cliente por profiles.vinculo_tipo =
-- 'cliente' e profiles.cliente_id — condição que vale para TODO perfil de
-- cliente, inclusive operador e sinaleiro. Não há divergência a corrigir ali,
-- então esta migration NÃO as toca (evita recriar policies com nomes
-- diferentes e abrir brecha por acúmulo de policies permissivas).
-- ============================================================================

-- POPs NeRo: leitura para todos os perfis autenticados que têm o módulo.
DROP POLICY IF EXISTS "pop_nero_select_authenticated" ON public.pop_nero;
DROP POLICY IF EXISTS "pop_nero_select" ON public.pop_nero;

CREATE POLICY "pop_nero_select_authenticated" ON public.pop_nero
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'construtora',
      'representante_legal',
      'engenheiro',
      'sst',
      'tecnico_seguranca',
      'mestre_obra',
      'operador',
      'sinaleiro'
    )
  );

-- Registro do que passou a valer (aparece no log da migration).
DO $$
BEGIN
  RAISE NOTICE 'POPs NeRo: leitura liberada para operador e sinaleiro, alinhando a RLS à matriz de perfis.';
END $$;
