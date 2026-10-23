-- 20261023150000_ajustar_nomes_clientes_construtoras.sql
-- Alinhamento dos nomes de exibição (nome_fantasia) das construtoras migradas na tabela unificada clientes
-- Garantindo que apareçam exatamente como esperado nos seletores de obras, equipamentos e contratos:
-- 1. TREZE - Bergamo
-- 2. DIMAS
-- 3. CIBEA
-- 4. PEREGO
-- 5. HEIDEMANN
-- 6. DA CAMPOS
-- 7. Torresani Litoral III
-- 8. TREZE Incorporadora / DI PADUA

UPDATE public.clientes
SET nome_fantasia = 'Torresani Litoral III',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000007'
   OR (razao_social ILIKE '%TORRESANI LITORAL III%' OR nome_fantasia ILIKE 'TORRESANI%');

UPDATE public.clientes
SET nome_fantasia = 'TREZE Incorporadora / DI PADUA',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000008'
   OR (nome_fantasia ILIKE '%DI PADUA%');

UPDATE public.clientes
SET nome_fantasia = 'TREZE - Bergamo',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000001'
   OR (nome_fantasia ILIKE '%BERGAMO%');

UPDATE public.clientes
SET nome_fantasia = 'DIMAS',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000002';

UPDATE public.clientes
SET nome_fantasia = 'CIBEA',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000003';

UPDATE public.clientes
SET nome_fantasia = 'PEREGO',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000004';

UPDATE public.clientes
SET nome_fantasia = 'HEIDEMANN',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000005';

UPDATE public.clientes
SET nome_fantasia = 'DA CAMPOS',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000006';

-- Também atualiza a tabela legada construtoras para manter perfeita consistência bidirecional
UPDATE public.construtoras
SET nome = 'Torresani Litoral III',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000007'
   OR nome ILIKE '%TORRESANI%';

UPDATE public.construtoras
SET nome = 'TREZE Incorporadora / DI PADUA',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000008'
   OR nome ILIKE '%DI PADUA%';

UPDATE public.construtoras
SET nome = 'TREZE - Bergamo',
    updated_at = now()
WHERE id = '44444444-0000-0000-0000-000000000001'
   OR nome ILIKE '%BERGAMO%';
