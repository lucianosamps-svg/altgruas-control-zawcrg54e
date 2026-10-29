# Solução 1 — Foto pela câmera do celular

> Como o técnico tira foto direto do app, com compressão no aparelho antes do envio.
> Validado no AltGruas Control v0.0.118 (Skip projeto 59824).

## O problema

A tela de atendimento aceitava apenas **URL de foto**. O técnico em obra não tem onde hospedar imagem — na prática, ele não conseguia anexar nada.

## A solução

Três peças:

1. **Seletor nativo de câmera** — `<input type="file" accept="image/*" capture="environment">`. No celular abre a câmera traseira direto; no desktop abre o explorador de arquivos.
2. **Compressão no aparelho** — foto de celular moderno sai com 4–8 MB. Redimensiona para no máximo 1600px no maior lado e recodifica em JPEG 82% via `<canvas>`. Resultado típico: 4,5 MB → 380 KB (redução de ~92%). Essencial porque obra tem sinal fraco.
3. **Upload para o Supabase Storage** — bucket público `fotos`, caminho `atendimentos/{agendamentoId}/{timestamp}-{nome}.jpg`. A URL pública é o que fica salva no JSONB `fotos` do agendamento e do relatório.

## Por que comprimir no cliente e não no servidor

- **Sinal de obra**: subir 5 MB num 3G ruim leva minutos e falha. Subir 380 KB leva segundos.
- **Custo**: menos banda de entrada no Storage e menos espaço ocupado.
- **Resiliência**: se a conexão cair no meio, refaz rápido em vez de perder tudo.

## Dados: o que a foto carrega

Cada foto no JSONB guarda `id`, `url`, `legenda`, `dataHora` (ISO), `latitude`, `longitude` e `local`. As coordenadas vêm do check-in — assim a foto fica amarrada ao local do atendimento, não ao local de onde a pessoa subiu o arquivo depois.

## Detalhes de implementação que importam

- **Orientação EXIF**: fotos de celular vêm com rotação gravada nos metadados. `createImageBitmap` já aplica a orientação automaticamente; no fallback com `<img>` o navegador moderno também aplica. Sem isso, foto deitada.
- **Cancelamento**: o evento `cancel` do input é tratado — se o usuário fechar a câmera sem tirar foto, a promise resolve com array vazio em vez de ficar pendurada.
- **Upload em lote**: até 10 fotos por vez, com callback de progresso, para não travar quando o técnico fotografa tudo de uma vez.
- **Falha não derruba o lote**: se uma foto falhar no upload, as outras continuam.

## Arquivos

| Arquivo                                   | O que é                                                                          |
| ----------------------------------------- | -------------------------------------------------------------------------------- |
| `src/services/atendimentoFotosService.ts` | `comprimirImagem`, `uploadFotoAtendimento`, `uploadFotosEmLote`, `escolherFotos` |
| `src/pages/AtendimentoDetalhe.tsx`        | Botão "Tirar foto / escolher da galeria" (substituiu o campo de URL)             |

## Pré-requisito no Supabase

O bucket `fotos` precisa existir e ser **público** (ou ter policy de leitura pública). Se já existe para os eventos do prontuário, o mesmo bucket serve — o caminho é que muda (`atendimentos/...` em vez de `eventos/...`).

Se o bucket for privado, troque `getPublicUrl` por `createSignedUrl` com validade longa (ex.: 1 ano) — mas aí cada exibição precisa gerar a URL assinada.

## Limitações conhecidas

- Não há **fila offline** para foto nova ainda: se o técnico estiver sem sinal, o upload falha e ele precisa tirar de novo. O `offlineSyncService` do projeto já tem a estrutura de fila (IndexedDB) — dá para conectar como próximo incremento.
- Não há marcação/desenho sobre a foto (seta apontando o defeito). Seria um canvas de anotação em cima da imagem.
