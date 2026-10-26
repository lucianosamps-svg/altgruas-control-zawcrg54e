# Spec — Módulo Locadora (Control Frota) · v1.0 · 26/10/2026

**Produto:** AltGruas Control — módulo Locadora (nome de trabalho: Control Frota)
**Decisões comerciais confirmadas pelo Samps em 26/10/2026** (ver seção 7).
**Contexto:** locadoras de gruas e elevadores de cremalheira (1º alvo: ServSolo — loca E faz manutenção, concorrente parcial da AltGruas) usam o app para gerenciar a frota DELA e as locações para as construtoras DELA. Portal NEUTRO por padrão (sem marca AltGruas); marca própria do cliente é licença opcional.

## 1. O que JÁ existe no app (não reconstruir)

- `clientes` com `tipo IN ('construtora','prestadora_servico','locadora')` — a locadora já é um tipo de cliente.
- `equipamentos` com `proprietario_tipo` ('altgruas'|'locadora'|...), `proprietario_cliente_id`, `proprietario_nome`, `localizacao_tipo` ('obra'|'sede'), `localizacao_detalhe`.
- `obras` vinculadas a `clientes` (`cliente_id`).
- Portal do cliente (`src/pages/portal/*`) com dashboards, equipamentos, documentos, relatórios.
- Perfis/RLS em `profiles` com `vinculo_tipo` ('altgruas'|'cliente') e `cliente_id`.
- Seed já contém locadora (Locamac) com equipamento próprio instalado em obra de construtora.

## 2. Delta novo (esta entrega)

### 2.1 Entidade LOCACAO (tabela `locacoes` — migration inclusa)

- `equipamento_id` (FK equipamentos) · `cliente_locatario_id` (FK clientes, tipo construtora) · `obra_id` (FK obras, opcional)
- `data_inicio` · `data_fim_prevista` · `data_fim_real` · `status` ('ativa'|'encerrada'|'cancelada')
- `responsavel_tecnico` · `observacoes`
- **Regra central: no máximo 1 locação ATIVA por equipamento** — unique index parcial `WHERE status = 'ativa'` (o banco rejeita a 2ª; a UI deve mostrar mensagem de upgrade/encerramento).
- Encerrar locação NUNCA apaga registros — histórico preservado.

### 2.2 White-label na tabela `clientes` (colunas novas)

- `portal_brand_nome` · `portal_brand_logo_url` · `portal_brand_cor` — quando preenchidas, o portal daquele cliente exibe a marca DELE; vazias = portal neutro (padrão). A marca AltGruas NUNCA aparece no portal.

### 2.3 Vínculo de registros (regra de produto)

Inspeções, manutenções, check-ins e relatórios continuam gravando no equipamento. Quando o equipamento tem locação ativa, a UI do portal da locatária filtra os registros **pela janela da locação** (data_inicio → data_fim): a locatária só vê o que aconteceu no período dela, nunca o histórico anterior do equipamento.

## 3. Portal da locatária (escopo)

- Usuário com `vinculo_tipo='cliente'` vê SOMENTE: equipamentos em locação ativa/histórica com o cliente dele + registros dentro da janela das locações dele.
- NÃO vê: outras locatárias, valores de plano, dados comerciais da locadora, histórico pré-locação dos equipamentos.
- RLS da tabela `locacoes` já implementa o escopo (política `locacoes_select_escopo`).

## 4. Relatórios (backlog de UI)

- Por equipamento (linha de vida completa — já existe no app base).
- Por locatária: equipamentos + registros do período.
- Por obra: equipamentos alocados + registros no período.
- PDF com logo da locadora quando `portal_brand_*` preenchido; senão neutro.

## 5. Permissões

| Ação                          | AltGruas (vinculo altgruas) | Locadora (gestor da conta) | Locatária (portal)     |
| ----------------------------- | --------------------------- | -------------------------- | ---------------------- |
| Gerenciar frota               | ✅                          | ✅                         | ❌                     |
| Criar locatária/obra          | ✅                          | ✅                         | ❌                     |
| Criar/encerrar locação        | ✅                          | ✅                         | ❌                     |
| Registrar inspeção/manutenção | ✅                          | ✅                         | ❌                     |
| Ver registros                 | tudo                        | tudo da conta              | só o escopo dela (RLS) |
| Configurar white-label        | ✅                          | ✅ (própria conta)         | ❌                     |

## 6. Confidencialidade e LGPD

- Isolamento por RLS: lista de locatárias da locadora nunca exposta a outros clientes.
- Contrato de uso com cláusula de confidencialidade expressa (carteira da locadora é dela; AltGruas/Fator 4 não usa nem compartilha).
- Aviso de limites obrigatório em toda tela/relatório: "oferece apoio à rastreabilidade e à organização de controles conforme as diretrizes NR-18 e NR-35. Não emite conformidade nem aprova operações: a liberação do equipamento depende de avaliação e responsabilidade de profissional legalmente habilitado."

## 7. Modelo comercial CONFIRMADO (26/10/2026)

| Plano            | Frota    | Licença/mês  |
| ---------------- | -------- | ------------ |
| Frota Start      | até 5 eq | R$ 590       |
| Frota Pro        | 6–15 eq  | R$ 1.290     |
| Frota Enterprise | 16–40 eq | R$ 2.190     |
| Dedicado         | 40+ eq   | sob consulta |

- **Implantação (setup único): R$ 2.900** (cadastro assistido da frota + treinamento).
- **Excedente: R$ 55/eq/mês** acima do limite da faixa.
- **Marca própria no portal (opcional):** +R$ 490 (Start) · +R$ 890 (Pro) · +R$ 1.290 (Enterprise) · dedicado: negociada.
- **SEM percentual sobre receita de locação** (decisão explícita — auditoria de faturamento conflita com a confidencialidade da carteira).
- Conta de referência ServSolo (~20 eq): setup R$ 2.900 + R$ 2.190/mês = R$ 29.180 no 1º ano (com marca própria: R$ 44.660).
- Conta do app: **Fator 4** (CNPJ 26.639.736/0001-06) — alteração contratual em andamento para FATOR 4 TECNOLOGIA LTDA + CNAEs de software.

## 8. Critérios de aceite

- [ ] Criar locação ativa (eq × locatária × obra) — banco bloqueia 2ª locação ativa do mesmo eq.
- [ ] Encerrar locação → histórico preservado; eq liberado para nova locação.
- [ ] Portal da locatária mostra só equipamentos/registros do período dela (RLS `locacoes_select_escopo`).
- [ ] White-label: `portal_brand_*` preenchido → portal exibe marca do cliente; vazio → neutro.
- [ ] Aviso NR-18/NR-35 presente em telas e relatórios do módulo.

## 9. Fora do escopo v1

- Faturamento/financeiro da locação (contratos de aluguel, medições, boletos).
- Marketplace entre locadoras. App nativo (segue web mobile-first).

## 10. Backlog de UI (próximas entregas)

1. Tela "Locações" (lista + criar/encerrar) para gestor.
2. Bloco "Locação atual" na ficha do equipamento.
3. Filtro de janela de locação nas páginas do portal da locatária.
4. Configuração white-label no perfil da locadora.
5. Relatórios por locatária/obra + PDF com branding.
6. Bloqueio de frota excedente por plano (limite por faixa, mensagem de upgrade).
