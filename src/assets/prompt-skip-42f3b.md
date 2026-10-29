# Prompt para entregar na Skip — Atendimento de Campo

> Cole o bloco abaixo no chat do projeto **AltGruas Control** (Skip, projeto 59824).
> Ele já está adaptado ao schema real do app.

---

## Contexto

O módulo **Atendimento de Campo** já está no app (v0.0.118): telas `/atendimentos`, `/atendimentos/:id` e `/atendimentos/:id/relatorio`, migration `20261028120000_atendimento_campo_rls_e_ajustes.sql`, tipos em `src/types/atendimento.ts` e service em `src/services/atendimentoService.ts`.

Faltam **duas melhorias** que já foram desenhadas e validadas:

---

## Tarefa 1 — Foto pela câmera do celular

**Criar** `src/services/atendimentoFotosService.ts` com:

1. `comprimirImagem(file, maxLado = 1600, qualidade = 0.82): Promise<Blob>`
   — lê o arquivo com `createImageBitmap` (fallback `<img>` para Safari antigo), desenha em `<canvas>` redimensionado, devolve JPEG comprimido. Corrige orientação EXIF automaticamente.

2. `uploadFotoAtendimento(file, ctx): Promise<{ foto: EventoFoto; aviso?: string }>`
   — comprime, sobe para o bucket `fotos` do Supabase Storage no caminho `atendimentos/{agendamentoId}/{timestamp}-{nome}.jpg` com `contentType: 'image/jpeg'`, pega a URL pública e devolve um `EventoFoto` com `id`, `url`, `legenda`, `dataHora`, `latitude`, `longitude`, `local`.

3. `uploadFotosEmLote(files, ctx, onProgresso?)` — envia várias em sequência; falha de uma não derruba o lote.

4. `escolherFotos(quantidadeMax = 10): Promise<File[]>` — cria `<input type="file" accept="image/*" capture="environment" multiple>` invisível, dispara o clique e resolve com os arquivos. Trata o evento `cancel` (usuário fecha a câmera sem tirar foto → resolve `[]`).

**Alterar** `src/pages/AtendimentoDetalhe.tsx`:

- Remover o campo de URL de foto.
- Adicionar botão grande **"Tirar foto / escolher da galeria"** que chama `escolherFotos()` e depois `uploadFotoAtendimento` para cada arquivo, com estado `enviandoFoto` e toast de confirmação.
- Manter o campo de legenda acima do botão (aplica à próxima foto).
- Texto de apoio: "A foto é reduzida no celular antes do envio — funciona com sinal fraco na obra."

**Pré-requisito:** o bucket `fotos` do Supabase Storage precisa existir e ser público. Se já existe para os eventos do prontuário, reaproveitar.

---

## Tarefa 2 — PDF do relatório com a marca

**Criar** `src/services/relatorioAtendimentoPdfService.ts` com:

1. `gerarRelatorioAtendimentoHtml(rel: RelatorioAtendimento, ag?: Agendamento | null): string`
   — devolve um HTML A4 completo, autocontido, com:

   - `@page { size: A4 portrait; margin: 14mm 13mm 18mm 13mm; }` (sem isso o navegador imprime em Letter e corta)
   - Cabeçalho: "ALTGRUAS CONTROL" + subtítulo "Relatório de Atendimento Técnico de Campo" + badge com o código do relatório + data de emissão
   - Bloco de identificação com barra laranja à esquerda: tipo de serviço em destaque, obra, data, equipamento, técnico, endereço, contato, responsável
   - **Faixa de tempos em 3 colunas**: Chegada · Saída · Tempo no local (última em azul de destaque)
   - Linha miúda com local e coordenadas do check-in
   - Blocos de alerta vermelhos quando `operacaoInterrompida` ou `naoConformes > 0`
   - Resumo do checklist em 4 caixas: total, conformes (verde), não conformes (vermelho), não se aplica
   - Itens verificados agrupados por categoria, com bolinha colorida de status, norma de referência e observação destacada em vermelho quando não conforme
   - Observações em bloco cinza com `white-space: pre-wrap`
   - Registro fotográfico em 2 colunas, com legenda
   - Duas linhas de assinatura: técnico e responsável na obra (com data/hora)
   - Aviso normativo obrigatório do NeRo
   - Rodapé com empresa e data/hora de geração

   **Cores:** azul `#004A99`, laranja `#F48024`, navy `#002B49`.

   **Cuidados de impressão:** `break-after: avoid` nos títulos de seção, `break-inside: avoid` nas linhas de tabela e nas fotos, `-webkit-print-color-adjust: exact` no `@media print`, e uma barra fixa `.toolbar.no-print` com botão "Salvar em PDF" que não aparece no documento.

   **Segurança:** toda string interpolada passa por uma função `esc()` que troca `& < > "` — o relatório carrega texto digitado pelo técnico.

2. `imprimirRelatorioAtendimento(rel, ag?)`
   — abre `window.open('', '_blank', 'width=940,height=1000')`, escreve o HTML, fecha o documento e dispara `print()` após 500 ms.
   — **Fallback:** se o pop-up for bloqueado, baixa o HTML como `Relatorio_Atendimento_{id}.html`. Nunca termina sem saída.

**Alterar** `src/pages/RelatorioAtendimento.tsx`:

- Trocar `onClick={() => window.print()}` por `onClick={() => rel && imprimirRelatorioAtendimento(rel, ag)}`.

**Não instalar biblioteca de PDF.** O projeto já gera PDF por HTML+impressão em `pacotesExportService.ts` — manter o mesmo padrão, sem nova dependência.

---

## Critério de aceite

- [ ] Técnico abre o atendimento no celular, toca em "Tirar foto", câmera abre, foto sobe e aparece na galeria
- [ ] Foto de 4 MB chega ao Storage com menos de 500 KB
- [ ] Relatório abre em nova janela com a marca AltGruas e a faixa de tempos visível
- [ ] "Salvar em PDF" gera A4 sem cortar margem e sem o menu do app
- [ ] Itens não conformes aparecem em vermelho com a observação
- [ ] QA verde (setup, análise, build, integrações)
