# Soluções do Atendimento de Campo

> Documentação das duas soluções entregues na versão **v0.0.118** (QA verde):
> foto pela câmera do celular e PDF do relatório com a marca AltGruas.
> Este arquivo existe para que o conhecimento fique no repositório, e não em
> documento externo.

---

## Solução 1 — Foto pela câmera do celular

### O problema

A tela de atendimento aceitava apenas **URL de foto**. O técnico em obra não tem
onde hospedar imagem — na prática, não conseguia anexar nada.

### A solução

Três peças em `src/services/atendimentoFotosService.ts`:

1. **Seletor nativo de câmera** — `<input type="file" accept="image/*" capture="environment">`.
   No celular abre a câmera traseira direto; no desktop abre o explorador de arquivos.
2. **Compressão no aparelho** — foto de celular moderno sai com 4–8 MB. Redimensiona
   para no máximo 1600 px no maior lado e recodifica em JPEG 82% via `<canvas>`.
   Resultado típico: 4,5 MB → 380 KB (−92%). Essencial porque obra tem sinal fraco.
3. **Upload para o Supabase Storage** — bucket público `fotos`, caminho
   `atendimentos/{agendamentoId}/{timestamp}-{nome}.jpg`. A URL pública é o que fica
   salva no JSONB `fotos` do agendamento e do relatório.

### Funções

| Função                                                    | Papel                                                                                                                              |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `comprimirImagem(file, maxLado = 1600, qualidade = 0.82)` | Lê com `createImageBitmap` (fallback `<img>`), desenha em canvas redimensionado, devolve JPEG comprimido. Corrige orientação EXIF. |
| `uploadFotoAtendimento(file, ctx)`                        | Comprime, sobe ao Storage, devolve `EventoFoto` com `id`, `url`, `legenda`, `dataHora`, `latitude`, `longitude`, `local`.          |
| `uploadFotosEmLote(files, ctx, onProgresso?)`             | Envia várias em sequência; falha de uma não derruba o lote.                                                                        |
| `escolherFotos(quantidadeMax = 10)`                       | Cria input invisível, dispara o clique e resolve com os arquivos. Trata o evento `cancel`.                                         |

### Por que comprimir no cliente e não no servidor

- **Sinal de obra**: subir 5 MB num 3G ruim leva minutos e falha. Subir 380 KB leva segundos.
- **Custo**: menos banda de entrada no Storage e menos espaço ocupado.
- **Resiliência**: se a conexão cair no meio, refaz rápido em vez de perder tudo.

### Detalhes que importam

- **Orientação EXIF**: `createImageBitmap` já aplica a orientação; no fallback com `<img>`
  o navegador moderno também aplica. Sem isso, foto deitada.
- **Cancelamento**: o evento `cancel` do input é tratado — se o usuário fechar a câmera
  sem tirar foto, a promise resolve com array vazio em vez de ficar pendurada.
- **Local da foto**: as coordenadas vêm do check-in — a foto fica amarrada ao local do
  atendimento, não ao local de onde a pessoa subiu o arquivo depois.

### Pré-requisito no Supabase

O bucket `fotos` precisa existir e ser **público** (ou ter policy de leitura pública).
Se já existe para os eventos do prontuário, o mesmo bucket serve — muda só o caminho
(`atendimentos/...` em vez de `eventos/...`). Se for privado, trocar `getPublicUrl` por
`createSignedUrl`.

### Limitações conhecidas

- **Sem fila offline para foto nova**: sem sinal, o upload falha e o técnico precisa
  tirar de novo. O `offlineSyncService` já tem a estrutura de fila (IndexedDB) — é o
  próximo incremento natural.
- **Sem anotação sobre a foto** (seta apontando o defeito). Seria um canvas de desenho
  em cima da imagem.

---

## Solução 2 — PDF do relatório de atendimento

### O problema

O botão "PDF" usava `window.print()` na própria página do app. Saía com o menu do
sistema, o cabeçalho de navegação e sem identidade visual — não servia para mandar
ao cliente.

### A solução

`src/services/relatorioAtendimentoPdfService.ts` monta um **HTML A4 dedicado** (fora
do layout do app) com CSS de impressão próprio e abre em nova janela, já disparando a
impressão. O usuário escolhe "Salvar como PDF" na caixa nativa.

`imprimirRelatorioAtendimento(rel, ag?)` abre a janela e imprime; **se o pop-up for
bloqueado, baixa o HTML** com o nome do relatório — nenhum caminho termina sem saída.

### Por que HTML + impressão e não biblioteca de PDF

|                  | HTML + print            | jsPDF / pdfmake                  |
| ---------------- | ----------------------- | -------------------------------- |
| Dependência nova | nenhuma                 | ~300 KB a 1 MB                   |
| Layout           | CSS normal (grid, flex) | posicionamento absoluto manual   |
| Imagens          | `<img>` direto          | precisa carregar em base64 antes |
| Quebra de página | automática              | manual, página por página        |

O projeto **já usava esse padrão** em `pacotesExportService.ts` — mantida a
consistência em vez de introduzir duas formas de gerar PDF.

### Estrutura do documento

1. **Cabeçalho** — ALTGRUAS CONTROL, subtítulo, código do relatório e data de emissão
2. **Bloco de identificação** — tipo de serviço em destaque; obra, data, equipamento,
   técnico, endereço, contato e responsável
3. **Faixa de tempos** — chegada · saída · tempo no local (dado de produtividade), com
   a posição do check-in em letra miúda
4. **Alertas** — operação interrompida e itens não conformes em blocos vermelhos
5. **Resumo do checklist** — 4 caixas: total, conformes (verde), não conformes
   (vermelho), não se aplica
6. **Itens verificados** — por categoria, com bolinha de status, norma de referência e
   observação destacada quando há não conformidade
7. **Observações** — texto corrido com `white-space: pre-wrap`
8. **Registro fotográfico** — 2 colunas, com legenda
9. **Assinaturas** — técnico e responsável da obra, com data/hora
10. **Aviso normativo** — texto obrigatório do NeRo
11. **Rodapé** — empresa e data/hora de geração

### Identidade aplicada

- Azul `#004A99` (títulos, cabeçalho de tabela)
- Laranja `#F48024` (barra de destaque, botão de impressão)
- Navy `#002B49` (títulos principais, valores dos tempos)
- A4 retrato, margens 14/13/18/13 mm

### Cuidados de impressão que evitam o PDF feio

- `@page { size: A4 portrait }` — sem isso o navegador usa Letter e corta a margem.
- `break-after: avoid` nos títulos de seção — impede título sozinho no fim da página.
- `break-inside: avoid` nas linhas de tabela e nas fotos — impede item cortado no meio.
- `-webkit-print-color-adjust: exact` — sem isso o Chrome remove os fundos coloridos.
- Barra `.toolbar.no-print` — o botão "Salvar em PDF" não aparece no documento.
- **Segurança**: toda string interpolada passa por `esc()` (`& < > "`), porque o
  relatório carrega texto digitado pelo técnico.

### Evolução natural

- **PDF no servidor** via Edge Function, guardado em `documentos`, para o cliente
  baixar do portal sem depender do técnico clicar.
- **Assinatura desenhada** em canvas, salva como PNG no lugar do nome digitado.
- **Marca do cliente no PDF**: no modo white-label da locadora, trocar o cabeçalho pela
  logo do cliente — o `whitelabelService` já tem cores e logo cadastrados.

---

## Lacunas conhecidas do agendamento (registrado em 28/10/2026)

1. **Janela de horário não é coletada na UI.** As colunas `janela_inicio` e
   `janela_fim` existem na migration `20261028120000` e são lidas pelo
   `mapAgendamento`, mas `criarAgendamento()` não as envia e o modal
   "Novo agendamento" não tem campo para elas. Hoje só existe `horario`.
2. **`/minha-agenda` reaproveita a tela de admin.** A rota existe e é protegida, mas
   renderiza o mesmo componente `Atendimentos` — não há a visão de cards do dia
   prevista na spec (`docs/spec-atendimento-campo.md`, tela 2).
3. **Botão "Novo agendamento" aparece para todos** que têm acesso ao módulo; a página
   não consulta `useAuth` para esconder de técnico. O banco barra quem não pode criar,
   mas a UI oferece a ação.
4. **`observacoes_iniciais`** é a única observação do agendamento — não há campo de
   instrução por item de checklist.
