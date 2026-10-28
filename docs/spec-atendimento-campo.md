# Módulo Atendimento de Campo — spec

> Objetivo: fechar a paridade operacional com o Auvo no que o técnico realmente usa.
> Fluxo alvo: **agendamento com endereço → check-in na obra → checklist → fotos →
> observações → finalizar → relatório com hora de chegada e saída.**

## Por que este módulo existe

As tabelas `public.agendamentos` e `public.relatorios_atendimento` foram criadas em
`20261017210500_create_agendamentos_e_relatorios_atendimento.sql` e **nunca foram
usadas por nenhuma tela**. O menu do app tem 19 itens e nenhum é de atendimento de
campo. Na prática, hoje:

- O técnico não recebe a agenda no app.
- Não há botão de "iniciar atendimento" gravando a hora de chegada.
- O checklist existe, mas dentro do registro de evento — não como um atendimento
  com começo e fim.
- Não existe "finalizar atendimento" nem relatório automático de horas.

Este módulo constrói a tela em cima do banco que **já existe** — não é um app novo.

## Modelo de dados (já existente + campos desta entrega)

### Tabela `agendamentos`

Campos originais: `id, codigo, data, horario, tipo_servico, equipamento_id,
equipamento_codigo, obra_id, obra_nome, tecnico, tecnico_id, status,
observacoes_iniciais, checkin JSONB, checkout JSONB, checklist JSONB, fotos JSONB,
relatorio_id, criado_offline, created_at, updated_at`.

Campos adicionados nesta entrega (`20261028120000`): `obra_endereco, obra_contato,
obra_responsavel, janela_inicio, janela_fim, prioridade, solicitacao_id,
iniciado_em, finalizado_em, assinatura_responsavel, assinatura_responsavel_em,
motivo_nao_execucao`.

**Status:** `Agendado` → `Em deslocamento` → `Em atendimento` → `Finalizado` /
`Cancelado` (valores legados em minúsculo preservados no CHECK).

**Prioridade:** `baixa | normal | alta | urgente`.

### Tabela `relatorios_atendimento`

Campos originais: `id, agendamento_id, equipamento_id, equipamento_codigo,
tipo_servico, obra_id, obra_nome, tecnico, tecnico_id, data, checkin_hora,
checkout_hora, duracao, localizacao, checklist, fotos, qtd_fotos, observacoes,
responsavel_obra, criado_offline`.

Campos adicionados: `resumo_checklist JSONB, tipo_checklist,
assinatura_responsavel_obra, assinatura_responsavel_obra_em, latitude_checkin,
longitude_checkin, houve_nao_conformidade, operacao_interrompida`.

Já existia a cadeia de assinatura (migration `20261018010000`): técnico →
engenheiro (CREA) → SST → mestre de obra, com `status_cadeia_assinatura`.

## Regras de negócio

1. **A hora nunca é digitada.** O check-in grava `hora` + timestamp + coordenadas;
   o check-out idem. A duração é calculada a partir do check-in.
2. **Não finaliza sem checklist.** `finalizarAtendimento()` lança erro se o
   checklist vier vazio.
3. **Rascunho é salvo.** O progresso do checklist e as fotos são persistidos a
   cada alteração (`salvarRascunhoAtendimento`), para o técnico não perder trabalho
   se o app fechar em campo.
4. **Offline funciona.** O `offlineSyncService` já cobre fila e fotos em IndexedDB;
   o atendimento usa a mesma base (a coluna `criado_offline` marca a origem).
5. **Relatório é imutável depois de assinado.** O encerramento grava a assinatura
   do responsável da obra com timestamp; correções exigem novo registro.

## Isolamento por papel (RLS)

Definido no banco, não na UI:

| Papel                      | Agenda (SELECT)          | Criar | Executar | Relatórios          |
| -------------------------- | ------------------------ | ----- | -------- | ------------------- |
| admin / gestor             | tudo                     | sim   | tudo     | tudo                |
| técnico de manutenção      | próprios + fila sem dono | —     | próprios | próprios            |
| técnico de diagnóstico     | tudo                     | sim   | tudo     | tudo                |
| lado cliente (construtora) | só obras da empresa      | —     | —        | só obras da empresa |
| engenheiro                 | —                        | —     | —        | valida/assina       |

## Telas (a construir no Incremento 2)

1. `/atendimentos` — **Agenda** (admin/gestor): lista por dia, filtro por técnico e
   status, resumo (agendados / em atendimento / finalizados), botão "Novo agendamento".
2. `/minha-agenda` — **Visão do técnico**: cards do dia com endereço da obra,
   contato, equipamento e botão **"Iniciar atendimento"**.
3. `/atendimentos/:id` — **Atendimento em curso**: cronômetro desde o check-in,
   checklist NR por tipo de equipamento, fotos com legenda, observações,
   botão **"Finalizar atendimento"**.
4. `/atendimentos/:id/relatorio` — **Relatório**: cabeçalho com obra/equipamento,
   horas de entrada e saída, duração, resumo do checklist, galeria de fotos,
   assinatura do responsável, botão de PDF.

## Checklist por tipo de equipamento

Reaproveita `src/data/checklistsNR.ts`:

- `CHECKLIST_GRUA_TORRE_FIXA` (22 itens)
- `CHECKLIST_GRUA_ASCENSIONAL` (torre fixa + 2 itens de ancoragem/hidráulico)
- `CHECKLIST_ELEVADOR_CREMALHEIRA` (23 itens)

Já existe `instanciarChecklistInicial(tipo)` e `calcularResumoChecklist(items)`.

## Divergências encontradas entre a spec original e o schema real

1. A função de papel é **`public.current_user_role()`**, não `meu_papel()`.
2. A tabela de clientes é **`public.clientes`** (tipo `construtora`,
   `prestadora_servico`, `locadora`) — `construtoras` ficou como legado.
3. `relatorios_atendimento.id` é **TEXT**, não UUID (formato `REL-<timestamp>`).
4. O checklist já tem estrutura tipada (`ItemChecklistPreenchido`) usada em eventos —
   o relatório reaproveita o mesmo formato em JSONB.
