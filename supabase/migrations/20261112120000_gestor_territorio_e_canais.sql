-- ============================================================================
-- MIGRATION: 20261112120000_gestor_territorio_e_canais.sql
--
-- Objetivo: o app passa a saber DE ONDE cada gestor é gestor.
--
-- 1) Território no perfil: regiao_atuacao (rótulo exibido) + ufs_atuacao (lista
--    para filtro). RJ+MG e GO+DF+TO são multi-UF, então lista e não coluna única.
-- 2) UF na construtora (clientes.uf): sem isso não existe vínculo cliente ->
--    território -> repasse.
-- 3) Três tipos de canal comercial, porque a regra de dinheiro é diferente:
--      proprio    = SC / Fator 4 (dona do app, receita cheia, sem repasse)
--      gestor     = parceiro comissionado (Ivan 50/50; Rodrigo, Moisés, Brum 40%)
--      whitelabel = Tec-Grua GO/DF/TO (mensalidade fixa; construtora é 100% dela,
--                   NÃO há comissão)
--    O percentual fica no banco por gestor: 50/50 do Ivan não pode virar
--    constante no código.
--
-- Idempotente: pode rodar mais de uma vez.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Perfil: território e regra comercial
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS regiao_atuacao text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ufs_atuacao text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS canal_tipo text NOT NULL DEFAULT 'proprio';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS percentual_comissao numeric(5,2) NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.profiles.regiao_atuacao IS 'Rótulo do território exibido no app (ex.: SP, RJ/MG, GO/DF/TO)';
COMMENT ON COLUMN public.profiles.ufs_atuacao IS 'UFs que o gestor atende, para filtro e agrupamento';
COMMENT ON COLUMN public.profiles.canal_tipo IS 'proprio | gestor | whitelabel';
COMMENT ON COLUMN public.profiles.percentual_comissao IS 'Percentual de repasse do canal. 0 para proprio e whitelabel';

-- ---------------------------------------------------------------------------
-- 2) Construtora: UF + vínculo com o gestor + valor mensal do serviço
-- ---------------------------------------------------------------------------
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS uf text;
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS gestor_parceiro_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS valor_mensal_servico numeric(12,2) NOT NULL DEFAULT 0;

ALTER TABLE public.construtoras ADD COLUMN IF NOT EXISTS gestor_parceiro_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_clientes_gestor_parceiro ON public.clientes(gestor_parceiro_id);
CREATE INDEX IF NOT EXISTS idx_clientes_uf ON public.clientes(uf);
CREATE INDEX IF NOT EXISTS idx_construtoras_gestor_parceiro ON public.construtoras(gestor_parceiro_id);
CREATE INDEX IF NOT EXISTS idx_profiles_ufs_atuacao ON public.profiles USING gin(ufs_atuacao);

-- ---------------------------------------------------------------------------
-- 3) Backfill da UF das construtoras a partir do endereço em texto livre
--    Formatos encontrados: "... - ITAJAI/SC - 88303-130", "... Biguaçu/SC",
--    "... CAMBÉ/PR - 86185-750", "... SANTA MARIA/RS".
-- ---------------------------------------------------------------------------
UPDATE public.clientes
SET uf = upper(substring(endereco from '/([A-Za-z]{2})'))
WHERE uf IS NULL
  AND endereco IS NOT NULL
  AND endereco ~ '/[A-Za-z]{2}';

-- ---------------------------------------------------------------------------
-- 4) Backfill dos gestores já cadastrados (território e regra comercial)
-- ---------------------------------------------------------------------------
-- Ivan / IMF — SP — exceção 50/50 (definida pelo Samps em 12/11)
UPDATE public.profiles
SET regiao_atuacao = 'SP', ufs_atuacao = ARRAY['SP'], canal_tipo = 'gestor', percentual_comissao = 50
WHERE papel = 'gestor' AND lower(email) = 'imfvisionary@gmail.com';

-- Rodrigo / TECSU — RJ + MG — 40%
UPDATE public.profiles
SET regiao_atuacao = 'RJ/MG', ufs_atuacao = ARRAY['RJ','MG'], canal_tipo = 'gestor', percentual_comissao = 40
WHERE papel = 'gestor' AND lower(email) = 'rodrigo@tecsu.eng.br';

-- Moisés Grassi — RS — 40%
UPDATE public.profiles
SET regiao_atuacao = 'RS', ufs_atuacao = ARRAY['RS'], canal_tipo = 'gestor', percentual_comissao = 40
WHERE papel = 'gestor' AND lower(email) = 'mediriosmoises@gmail.com';

-- Ricardo Brum — MS — 40%
UPDATE public.profiles
SET regiao_atuacao = 'MS', ufs_atuacao = ARRAY['MS'], canal_tipo = 'gestor', percentual_comissao = 40
WHERE papel = 'gestor' AND lower(email) = 'rcbrum02@gmail.com';

-- Angela / TEC-GRUA — GO+DF+TO — WHITE LABEL: sem comissão, mensalidade fixa.
-- O papel 'gestor' é mantido porque é ele que garante o isolamento de carteira
-- (ela enxerga só as construtoras dela) — o que muda é a regra comercial.
UPDATE public.profiles
SET regiao_atuacao = 'GO/DF/TO', ufs_atuacao = ARRAY['GO','DF','TO'], canal_tipo = 'whitelabel', percentual_comissao = 0
WHERE papel = 'gestor' AND (lower(email) = 'contato@tecgrua.com.br' OR lower(nome) LIKE '%angela%');

-- ---------------------------------------------------------------------------
-- 5) Helpers de carteira (SECURITY DEFINER: evitam recursão de RLS)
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

-- O gestor deixa de ser equipe interna: ele não vê a operação inteira, só a
-- carteira dele. Admin e técnicos continuam com acesso total.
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
-- 6) Policies de carteira (somente leitura, escopo do gestor)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "clientes_carteira_gestor_select" ON public.clientes;
CREATE POLICY "clientes_carteira_gestor_select" ON public.clientes
  FOR SELECT TO authenticated
  USING (public.is_gestor_parceiro() AND id IN (SELECT public.gestor_carteira_ids()));

DROP POLICY IF EXISTS "construtoras_carteira_gestor_select" ON public.construtoras;
CREATE POLICY "construtoras_carteira_gestor_select" ON public.construtoras
  FOR SELECT TO authenticated
  USING (public.is_gestor_parceiro() AND gestor_parceiro_id = auth.uid());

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

-- fotos NÃO tem equipamento_id: ela se liga ao equipamento pelo evento.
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
-- 7) Admin edita a carteira e o território
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "clientes_carteira_admin_update" ON public.clientes;
CREATE POLICY "clientes_carteira_admin_update" ON public.clientes
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- 8) Visões de leitura para as telas (admin e gestor)
--    vw_canais_resumo      -> uma linha por canal comercial (tela /gestores)
--    vw_gestor_carteira    -> carteira + repasse por gestor (tela /gestor)
-- ---------------------------------------------------------------------------
-- ATENÇÃO: views em Postgres rodam com os privilégios do DONO e, por padrão,
-- IGNORAM o RLS das tabelas de base. Sem o filtro explícito abaixo, um gestor
-- logado leria a carteira e o repasse de todos os outros. O WHERE por
-- current_user_role()/auth.uid() é obrigatório.
CREATE OR REPLACE VIEW public.vw_canais_resumo AS
SELECT
  p.id                                   AS profile_id,
  p.nome,
  p.email,
  p.canal_tipo,
  p.regiao_atuacao,
  p.ufs_atuacao,
  p.percentual_comissao,
  COUNT(c.id)                            AS construtoras,
  COALESCE(SUM(c.valor_mensal_servico), 0) AS mrr_territorio,
  COALESCE(SUM(c.valor_mensal_servico) * p.percentual_comissao / 100.0, 0) AS repasse_mensal
FROM public.profiles p
LEFT JOIN public.clientes c ON c.gestor_parceiro_id = p.id
WHERE p.papel = 'gestor'
  AND (public.current_user_role() = 'admin' OR p.id = auth.uid())
GROUP BY p.id, p.nome, p.email, p.canal_tipo, p.regiao_atuacao, p.ufs_atuacao, p.percentual_comissao;

CREATE OR REPLACE VIEW public.vw_gestor_carteira AS
SELECT
  c.id              AS cliente_id,
  c.razao_social,
  c.nome_fantasia,
  c.uf,
  c.status_comercial,
  c.valor_mensal_servico,
  c.gestor_parceiro_id,
  p.nome            AS gestor_nome,
  p.regiao_atuacao  AS gestor_regiao,
  p.percentual_comissao AS gestor_percentual,
  (c.valor_mensal_servico * COALESCE(p.percentual_comissao, 0) / 100.0) AS repasse_cliente
FROM public.clientes c
LEFT JOIN public.profiles p ON p.id = c.gestor_parceiro_id
WHERE public.current_user_role() = 'admin' OR c.gestor_parceiro_id = auth.uid();

GRANT SELECT ON public.vw_canais_resumo TO authenticated;
GRANT SELECT ON public.vw_gestor_carteira TO authenticated;
