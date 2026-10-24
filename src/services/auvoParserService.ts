import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url'
import { TipoEvento } from '@/types/prontuario'

// Configuração do worker client-side para Vite
try {
  if (pdfjsLib?.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker
  }
} catch (e) {
  console.warn('Aviso ao definir pdfjs worker:', e)
}

export interface AuvoExtracaoDados {
  numeroOS: string
  cliente: string
  endereco: string
  tipoTarefa: string
  tipoEventoMapeado: TipoEvento
  dataInicio?: string
  dataFim?: string
  dataIso: string // YYYY-MM-DD
  tecnicoResponsavel: string
  tecnicoFuncao: string
  fabricante: string
  modelo: string
  numeroSerie: string
  anoFabricacao: string
  capacidade: string
  orientacao: string
  descricaoOcorrencia: string
  servicosExecutados: string
  recomendacaoTecnica: string
  condicaoOperacional: string
  alertaTecnico: string
  observacaoFinal: string
  questionario: { pergunta: string; resposta: string }[]
  checklistRespostas: { item: string; resposta: string }[]
  textoCompleto: string
  paginasLidas: number
  textoDescricaoFinal: string
  tituloEvento: string
}

/**
 * Extrai texto completo de todas as páginas de um arquivo PDF no navegador usando pdfjs-dist
 */
export async function extrairTextoPdf(arquivo: File): Promise<string> {
  const arrayBuffer = await arquivo.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) })
  const pdfDoc = await loadingTask.promise

  const textosPaginas: string[] = []
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    try {
      const page = await pdfDoc.getPage(i)
      const textContent = await page.getTextContent()
      const textoPagina = textContent.items.map((item: any) => item.str || '').join(' ')
      textosPaginas.push(`\n=== PÁGINA ${i} ===\n${textoPagina}`)
    } catch (err) {
      console.warn(`Erro ao ler página ${i}:`, err)
    }
  }

  return textosPaginas.join('\n')
}

/**
 * Normaliza e mapeia o tipo de tarefa da OS Auvo para o TipoEvento interno do AltGruas Control
 */
export function mapearTipoTarefaAuvo(tipoTarefaRaw: string): TipoEvento {
  const t = tipoTarefaRaw.toLowerCase().trim()
  if (t.includes('preventiv')) return 'preventiva'
  if (t.includes('corretiv') || t.includes('reparo') || t.includes('conserto')) return 'corretiva'
  if (t.includes('inspe') || t.includes('vistoria') || t.includes('checklist')) return 'inspecao'
  if (t.includes('laudo') || t.includes('entrega') || t.includes('pericia')) return 'laudo'
  if (t.includes('montag') || t.includes('desmontag') || t.includes('ascens')) return 'montagem'
  if (t.includes('peça') || t.includes('troca')) return 'troca_peca'
  if (t.includes('avaria') || t.includes('falha') || t.includes('acidente')) return 'avaria'
  return 'corretiva'
}

/**
 * Parser tolerante baseado em expressões regulares sobre o texto extraído da OS Auvo
 */
export function parseRelatorioAuvo(texto: string, totalPaginas: number = 1): AuvoExtracaoDados {
  // 1. Número da OS
  // Ex: "Nº da OS 81473490" ou "OS 81473490" ou "OS: 81473490" ou "Nº OS: 81473490"
  const matchOS =
    texto.match(/N[ºo°]?\s*da\s*OS\s*[:#]?\s*(\d+)/i) ||
    texto.match(/OS\s*[:#]?\s*(\d{6,12})/i) ||
    texto.match(/Ordem\s+de\s+Serviço[^\d]*(\d{6,12})/i)
  const numeroOS = matchOS ? matchOS[1].trim() : ''

  // 2. Cliente
  // Exemplo no documento: "Torrezani Litoral III Empreendimentos Ltda Nº da OS 81473490"
  let cliente = ''
  const matchClienteAntesOS = texto.match(/([A-Z0-9À-Úa-z\s.,&-]+?)\s+N[ºo°]?\s*da\s*OS/i)
  if (matchClienteAntesOS && matchClienteAntesOS[1]) {
    const rawCli = matchClienteAntesOS[1].replace(/ALT\s+GRUAS[^\n]*/gi, '').trim()
    const linhas = rawCli
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    cliente = linhas[linhas.length - 1] || rawCli
  }
  if (!cliente) {
    const matchCliInfo = texto.match(/Informações do cliente\s*(?:CPF\/CNPJ[^\n]*\n)?([^\n]+)/i)
    if (matchCliInfo) {
      cliente = matchCliInfo[1].trim()
    }
  }

  // 3. Tipo da Tarefa
  // Ex: "Tipo da tarefa Manutenção Corretiva"
  const matchTipoTarefa = texto.match(
    /Tipo\s+(?:da\s+)?tarefa\s*[:]?\s*([A-Za-zÀ-Úa-z\s]+?)(?=\s+(?:Início|Data|Fim|Para|Endereço|$))/i,
  )
  const tipoTarefa = matchTipoTarefa ? matchTipoTarefa[1].trim() : 'Manutenção Corretiva'
  const tipoEventoMapeado = mapearTipoTarefaAuvo(tipoTarefa)

  // 4. Datas (Início / Fim / Data)
  // Formato: "22/10/2026 às 15:00" ou "Início 22/10/2026 às 14:52:53"
  const matchDataInicio =
    texto.match(/Início\s*[:]?\s*(\d{2}\/\d{2}\/\d{4}(?:\s*às\s*\d{2}:\d{2}(?::\d{2})?)?)/i) ||
    texto.match(/Data\s*[:]?\s*(\d{2}\/\d{2}\/\d{4}(?:\s*às\s*\d{2}:\d{2}(?::\d{2})?)?)/i)
  const matchDataFim = texto.match(
    /Fim\s*[:]?\s*(\d{2}\/\d{2}\/\d{4}(?:\s*às\s*\d{2}:\d{2}(?::\d{2})?)?)/i,
  )

  const dataInicio = matchDataInicio ? matchDataInicio[1].trim() : ''
  const dataFim = matchDataFim ? matchDataFim[1].trim() : ''

  // Data ISO para o campo de data (YYYY-MM-DD)
  let dataIso = new Date().toISOString().split('T')[0]
  const matchDataSimples = (dataInicio || dataFim || texto).match(/(\d{2})\/(\d{2})\/(\d{4})/)
  if (matchDataSimples) {
    const dia = matchDataSimples[1]
    const mes = matchDataSimples[2]
    const ano = matchDataSimples[3]
    dataIso = `${ano}-${mes}-${dia}`
  }

  // 5. Técnico responsável e Função
  // Ex: "Para Carlos Eduardo Sousa Silva Tipo da tarefa"
  // Ou "TÉCNICO RESPONSÁVEL: Carlos Eduardo Sousa Silva / Função: Montador Eletromecânico"
  let tecnicoResponsavel = ''
  let tecnicoFuncao = ''
  const matchTecnicoResp = texto.match(
    /TÉCNICO\s+RESPONSÁVEL[^:]*:\s*([A-Za-zÀ-Úa-z\s.]+?)(?=\s*(?:\/|Função|Questionário|Assinatura|$))/i,
  )
  if (matchTecnicoResp) {
    tecnicoResponsavel = matchTecnicoResp[1].replace(/\.$/, '').trim()
  } else {
    const matchPara = texto.match(/Para\s*[:]?\s*([A-Za-zÀ-Úa-z\s.]+?)(?=\s+Tipo da tarefa)/i)
    if (matchPara) {
      tecnicoResponsavel = matchPara[1].trim()
    }
  }

  const matchFuncao = texto.match(
    /Função\s*[:]?\s*([A-Za-zÀ-Úa-z\s.-]+?)(?=\s*(?:Questionário|FOLHA|Assinatura|Técnico|$))/i,
  )
  if (matchFuncao) {
    tecnicoFuncao = matchFuncao[1].trim()
  }

  // 6. Dados técnicos do Equipamento
  // Fabricante: SOIMA BR / Modelo: SGT 3610 TLTR / Número de série: 1051BR/2025 / Ano: 2025 / Capacidade: 2.500 kg
  const matchFab = texto.match(
    /Fabricante\s*[:]?\s*([A-Za-z0-9À-Úa-z\s.-]+?)(?=\s*(?:Equipamento|Modelo|Número|Ano|$))/i,
  )
  const fabricante = matchFab ? matchFab[1].trim() : ''

  const matchMod = texto.match(
    /Modelo\s*[:]?\s*([A-Za-z0-9À-Úa-z\s.-]+?)(?=\s*(?:Número|Série|Ano|Capacidade|$))/i,
  )
  const modelo = matchMod ? matchMod[1].trim() : ''

  const matchSerie =
    texto.match(/N[úu]mero\s+de\s+s[ée]rie\s*[:]?\s*([A-Za-z0-9/_-]+)/i) ||
    texto.match(/S[ée]rie\s*[:]?\s*([A-Za-z0-9/_-]+)/i)
  const numeroSerie = matchSerie ? matchSerie[1].trim() : ''

  const matchAno = texto.match(/Ano(?:\s+de\s+fabrica[çc][ãa]o)?\s*[:]?\s*(\d{4})/i)
  const anoFabricacao = matchAno ? matchAno[1].trim() : ''

  const matchCap = texto.match(/Capacidade(?:\s+nominal)?\s*[:]?\s*([0-9.,]+\s*(?:kg|t|ton)?)/i)
  const capacidade = matchCap ? matchCap[1].trim() : ''

  // Endereço
  const matchEndereco = texto.match(
    /Endereço\s*[:]?\s*([^\n]+?)(?=\s*(?:Orientação|Relato|Informações|$))/i,
  )
  const endereco = matchEndereco ? matchEndereco[1].trim() : ''

  // Orientação
  const matchOrientacao = texto.match(/Orientação\s*[:]?\s*([^\n]+?)(?=\s*(?:Relato|ORDEM|$))/i)
  const orientacao = matchOrientacao ? matchOrientacao[1].trim() : ''

  // 7. Blocos de texto (extrai entre o título do bloco e o próximo título)
  const extrairBlocoTexto = (inicioRegex: RegExp, fimRegex: RegExp): string => {
    const match = texto.match(
      new RegExp(`${inicioRegex.source}\\s*[:—]?\\s*([\\s\\S]*?)(?=${fimRegex.source}|$)`, 'i'),
    )
    if (!match || !match[1]) return ''
    return match[1]
      .replace(/=== PÁGINA \d+ ===/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  }

  const descOcorr = extrairBlocoTexto(
    /DESCRIÇÃO\s+DA\s+OCORRÊNCIA/,
    /SERVIÇOS\s+EXECUTADOS|RECOMENDAÇÃO|CONDIÇÃO|ALERTA|OBSERVAÇÃO|Questionário/,
  )
  const servExec = extrairBlocoTexto(
    /SERVIÇOS\s+EXECUTADOS/,
    /RECOMENDAÇÃO\s+TÉCNICA|CONDIÇÃO|ALERTA|OBSERVAÇÃO|Questionário|TÉCNICO/,
  )
  const recTec = extrairBlocoTexto(
    /RECOMENDAÇÃO\s+TÉCNICA/,
    /CONDIÇÃO\s+OPERACIONAL|ALERTA|OBSERVAÇÃO|Questionário|TÉCNICO/,
  )
  const condOper = extrairBlocoTexto(
    /CONDIÇÃO\s+OPERACIONAL(?:\s+DO\s+EQUIPAMENTO)?/,
    /ALERTA\s+TÉCNICO|OBSERVAÇÃO|Questionário|TÉCNICO/,
  )
  const alertaTec = extrairBlocoTexto(
    /ALERTA\s+TÉCNICO[—\s-]*CONTAMINAÇÃO[^\n:]*|ALERTA\s+TÉCNICO/,
    /OBSERVAÇÃO\s+FINAL|REGISTRO\s+FOTOGRÁFICO|Questionário|TÉCNICO/,
  )
  const obsFinal = extrairBlocoTexto(
    /OBSERVAÇÃO\s+FINAL/,
    /TÉCNICO\s+RESPONSÁVEL|Questionário|FOLHA|Assinatura/,
  )

  // 8. Questionário e respostas Sim/Não da FOLHA DE ASSISTÊNCIA TÉCNICA
  const questionario: { pergunta: string; resposta: string }[] = []
  const checklistRespostas: { item: string; resposta: string }[] = []

  // Expressões comuns de perguntas no relatório Auvo
  const regexPerguntas = [
    { p: 'Tipo da intervenção', r: /QUAL\s+O\s+TIPO\s+DA\s+INTERVENÇÃO\s*:\s*([A-Za-zÀ-Úa-z]+)/i },
    {
      p: 'Forma de contrato',
      r: /FORMA\s+DE\s+CONTRATO\s*:\s*([A-Za-zÀ-Úa-z\s]+?)(?=\s+DADOS|\s+QUAL|$)/i,
    },
    {
      p: 'Altura da máquina',
      r: /DADOS\s+DA\s+MAQUINA\s*-\s*Altura\s*\(Mts\)\s*[:]?\s*([0-9.,]+)/i,
    },
    { p: 'Lança da máquina', r: /DADOS\s+DA\s+MAQUINA\s*-\s*Lança\s*\(Mts\)\s*[:]?\s*([0-9.,]+)/i },
    {
      p: 'Intervenções realizadas',
      r: /INTERVENÇÕES\s+REALIZADAS\s*:\s*([A-Za-zÀ-Úa-z\s.,]+?)(?=\s+PEÇAS|$)/i,
    },
    {
      p: 'Peças reparadas ou substituídas',
      r: /PEÇAS\s+REPARADAS\s+OU\s+SUBSTITUIDAS\s*[:]?\s*(Sim|Não|Nao)/i,
    },
    { p: 'Materiais aplicados', r: /MATERIAIS\s+APLICADOS\s*[:]?\s*(Sim|Não|Nao)/i },
    { p: 'Serviço realizado', r: /SERVIÇO\s+REALIZADO\s*:\s*(Sim|Não|Nao)/i },
    { p: 'Serviço concluído', r: /SERVIÇO\s+CONCLUÍDO\s*:\s*(Sim|Não|Nao)/i },
    {
      p: 'Registrado no livro de registros',
      r: /SERVIÇO\s+REGISTRADO\s+NO\s+LIVRO\s+DE\s+REGISTROS\s*:\s*(Sim|Não|Nao)/i,
    },
    {
      p: 'Cliente quer substituição do material',
      r: /Cliente\s+quer\s+substituição\s+do\s+material\??\s*[:]?\s*(Sim|Não|Nao)/i,
    },
    {
      p: 'É impeditivo do equipamento trabalhar',
      r: /É\s+impeditivo\s+do\s+equipamento\s+trabalhar\??\s*[:]?\s*(Sim|Não|Nao)/i,
    },
    {
      p: 'Ficou a funcionar em perfeitas condições',
      r: /O\s+equipamento\s+ficou\s+a\s+funcionar\s+em\s+perfeitas\s+condições\??\s*[:]?\s*(Sim|Não|Nao)/i,
    },
    {
      p: 'Algum item de segurança danificado',
      r: /Algum\s+item\s+de\s+segurança\s+est[aá]\s+danificado\??\s*[:]?\s*(Sim|Não|Nao)/i,
    },
    {
      p: 'Equipamento está com risco de segurança',
      r: /Equipamento\s+est[aá]\s+com\s+risco\s+de\s+segurança\??\s*[:]?\s*(Sim|Não|Nao)/i,
    },
  ]

  for (const item of regexPerguntas) {
    const match = texto.match(item.r)
    if (match && match[1]) {
      const resp = match[1].trim()
      questionario.push({ pergunta: item.p, resposta: resp })
      if (/^(sim|não|nao)$/i.test(resp)) {
        checklistRespostas.push({ item: item.p, resposta: resp })
      }
    }
  }

  // Indicação conclusiva
  const matchIndConclusiva = texto.match(
    /INDICAÇÃO\s+CONCLUSIVA\s+QUANTO\s+AS\s+CONDIÇÕES\s+DE\s+SEGURANÇA\s+DA\s+MÁQUINA\s*[:]?\s*([\s\S]*?)(?=\s*SERVIÇO\s+REALIZADO|Cliente|FOTOS|$)/i,
  )
  if (matchIndConclusiva && matchIndConclusiva[1]) {
    const limpo = matchIndConclusiva[1]
      .replace(/=== PÁGINA \d+ ===/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (limpo) {
      questionario.push({ pergunta: 'Indicação Conclusiva de Segurança', resposta: limpo })
    }
  }

  // 9. Montagem da descrição estruturada final para o histórico
  const blocosDescricao: string[] = []

  if (numeroOS) {
    blocosDescricao.push(`[RELATÓRIO AUVO — ORDEM DE SERVIÇO Nº ${numeroOS}]`)
  } else {
    blocosDescricao.push('[RELATÓRIO AUVO — IMPORTADO VIA PDF]')
  }

  if (tecnicoResponsavel) {
    const funcaoStr = tecnicoFuncao ? ` (${tecnicoFuncao})` : ''
    blocosDescricao.push(`Técnico Responsável: ${tecnicoResponsavel}${funcaoStr}`)
  }

  if (dataInicio || dataFim) {
    const datasStr = [
      dataInicio ? `Início: ${dataInicio}` : null,
      dataFim ? `Fim: ${dataFim}` : null,
    ]
      .filter(Boolean)
      .join(' | ')
    blocosDescricao.push(`Período de Execução: ${datasStr}`)
  }

  if (cliente) {
    blocosDescricao.push(`Cliente/Obra: ${cliente}${endereco ? ` — ${endereco}` : ''}`)
  }

  if (orientacao) {
    blocosDescricao.push(`Orientação da Atividade: ${orientacao}`)
  }

  if (descOcorr) {
    blocosDescricao.push(`\n--- DESCRIÇÃO DA OCORRÊNCIA ---\n${descOcorr}`)
  }

  if (servExec) {
    blocosDescricao.push(`\n--- SERVIÇOS EXECUTADOS ---\n${servExec}`)
  }

  if (recTec) {
    blocosDescricao.push(`\n--- RECOMENDAÇÃO TÉCNICA ---\n${recTec}`)
  }

  if (condOper) {
    blocosDescricao.push(`\n--- CONDIÇÃO OPERACIONAL DO EQUIPAMENTO ---\n${condOper}`)
  }

  if (alertaTec) {
    blocosDescricao.push(`\n--- ALERTA TÉCNICO ---\n${alertaTec}`)
  }

  if (obsFinal) {
    blocosDescricao.push(`\n--- OBSERVAÇÃO FINAL ---\n${obsFinal}`)
  }

  // Questionário / Checklist respostas
  if (checklistRespostas.length > 0 || questionario.length > 0) {
    const linhasChecklist = (checklistRespostas.length > 0 ? checklistRespostas : questionario)
      .map((q) => `• ${q.item || (q as any).pergunta}: ${q.resposta}`)
      .join('\n')
    blocosDescricao.push(`\n--- RESUMO DE VERIFICAÇÃO / QUESTIONÁRIO ---\n${linhasChecklist}`)
  }

  const indConclusivaItem = questionario.find((q) => q.pergunta.includes('Indicação Conclusiva'))
  if (indConclusivaItem) {
    blocosDescricao.push(`\nIndicação Conclusiva: ${indConclusivaItem.resposta}`)
  }

  const textoDescricaoFinal = blocosDescricao.join('\n\n')

  // Título sugerido do evento
  let tituloEvento = `OS Auvo nº ${numeroOS || 'S/N'} — ${tipoTarefa}`
  if (fabricante && modelo) {
    tituloEvento = `OS ${numeroOS || ''} — ${tipoTarefa} (${fabricante} ${modelo})`
      .replace(/\s+/g, ' ')
      .trim()
  }

  return {
    numeroOS,
    cliente,
    endereco,
    tipoTarefa,
    tipoEventoMapeado,
    dataInicio,
    dataFim,
    dataIso,
    tecnicoResponsavel,
    tecnicoFuncao,
    fabricante,
    modelo,
    numeroSerie,
    anoFabricacao,
    capacidade,
    orientacao,
    descricaoOcorrencia: descOcorr,
    servicosExecutados: servExec,
    recomendacaoTecnica: recTec,
    condicaoOperacional: condOper,
    alertaTecnico: alertaTec,
    observacaoFinal: obsFinal,
    questionario,
    checklistRespostas,
    textoCompleto: texto,
    paginasLidas: totalPaginas,
    textoDescricaoFinal,
    tituloEvento,
  }
}
