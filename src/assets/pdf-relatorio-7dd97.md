# Solução 2 — PDF do relatório de atendimento

> Relatório de campo em A4 com a identidade AltGruas, gerado do próprio navegador.
> Validado no AltGruas Control v0.0.118 (Skip projeto 59824).

## O problema

O botão "PDF" usava `window.print()` na própria página do app. Saía com o menu do sistema, o cabeçalho de navegação e sem identidade visual — não servia para mandar ao cliente.

## A solução

Monta um **HTML A4 dedicado** (fora do layout do app) com CSS de impressão próprio e abre em nova janela, já disparando a impressão. O usuário escolhe "Salvar como PDF" na caixa nativa.

**Por que HTML + impressão e não uma biblioteca de PDF:**

|                  | HTML + print                     | jsPDF / pdfmake                  |
| ---------------- | -------------------------------- | -------------------------------- |
| Dependência nova | nenhuma                          | ~300 KB a 1 MB                   |
| Texto            | vetorial, selecionável, buscável | igual, mas com mais trabalho     |
| Layout           | CSS normal (grid, flex)          | posicionamento absoluto manual   |
| Imagens          | `<img>` direto                   | precisa carregar em base64 antes |
| Quebra de página | automática                       | manual, página por página        |
| Manutenção       | editar CSS                       | editar código JS                 |

O projeto **já usava esse padrão** em `pacotesExportService.ts` — mantive a consistência em vez de introduzir duas formas de gerar PDF.

## Estrutura do documento

1. **Cabeçalho** — ALTGRUAS CONTROL, subtítulo, código do relatório e data de emissão
2. **Bloco de identificação** — tipo de serviço em destaque; obra, data, equipamento, técnico, endereço, contato e responsável
3. **Faixa de tempos** — chegada · saída · tempo no local (o dado que importa para medir produtividade), com a posição do check-in em letra miúda
4. **Alertas** — operação interrompida e itens não conformes em blocos vermelhos separados
5. **Resumo do checklist** — 4 caixas: total, conformes (verde), não conformes (vermelho), não se aplica
6. **Itens verificados** — agrupados por categoria, com bolinha de status, norma de referência e a observação destacada quando há não conformidade
7. **Observações** — texto corrido preservando quebras de linha
8. **Registro fotográfico** — 2 colunas, com legenda
9. **Assinaturas** — técnico e responsável da obra, com data/hora da assinatura
10. **Aviso normativo** — texto obrigatório do NeRo (não emite conformidade, não aprova operação)
11. **Rodapé** — empresa e data/hora de geração

## Identidade aplicada

- Azul `#004A99` (títulos, cabeçalho de tabela)
- Laranja `#F48024` (barra de destaque, botão de impressão)
- Navy `#002B49` (títulos principais, valores dos tempos)
- A4 retrato, margens 14/13/18/13 mm

## Cuidados de impressão que evitam o PDF feio

- `@page { size: A4 portrait }` — sem isso o navegador usa Letter e corta a margem.
- `break-after: avoid` nos títulos de seção — impede título sozinho no fim da página.
- `break-inside: avoid` nas linhas de tabela e nas fotos — impede item cortado no meio.
- `-webkit-print-color-adjust: exact` — sem isso o Chrome remove os fundos coloridos no PDF.
- Barra de ferramentas fixa com `no-print` — o técnico vê o botão "Salvar em PDF", mas ele não aparece no documento final.

## Fallback

Se o navegador bloquear pop-up, em vez de falhar em silêncio o serviço **baixa o HTML** com o nome do relatório. A pessoa abre o arquivo e imprime. Nenhum caminho termina sem saída.

## Arquivos

| Arquivo                                          | O que é                                                          |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| `src/services/relatorioAtendimentoPdfService.ts` | `gerarRelatorioAtendimentoHtml` e `imprimirRelatorioAtendimento` |
| `src/pages/RelatorioAtendimento.tsx`             | Botão "PDF" agora chama o serviço                                |

## Evolução natural (se quiser depois)

- **PDF no servidor**: gerar via Supabase Edge Function e guardar em `documentos`, para o cliente baixar do portal sem depender do técnico clicar.
- **Assinatura desenhada**: canvas de assinatura e salvar PNG no lugar do nome digitado.
- **Marca do cliente no PDF**: para o modo white-label da locadora, trocar o cabeçalho pela logo do cliente — o `whitelabelService` já tem as cores e o logo cadastrados.
