import type { RelatorioAtendimento, Agendamento } from '@/types/atendimento'
import { formatarData } from '@/types/atendimento'

/**
 * Geração do PDF do Relatório de Atendimento de Campo.
 *
 * Estratégia (mesmo padrão já usado em pacotesExportService): monta um HTML A4
 * com a identidade AltGruas e abre a janela de impressão nativa, onde o usuário
 * escolhe "Salvar como PDF". Vantagens: sem dependência nova, funciona offline,
 * e o PDF sai vetorial (texto selecionável) em vez de imagem rasterizada.
 *
 * Cores da marca: azul #004A99 · laranja #F48024 · navy #002B49
 */

const AZUL = '#004A99'
const LARANJA = '#F48024'
const NAVY = '#002B49'

function esc(v?: string | null): string {
  if (!v) return ''
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function statusIcone(status: string): string {
  if (status === 'conforme')
    return `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:#16A34A;"></span>`
  if (status === 'nao_conforme')
    return `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:#DC2626;"></span>`
  return `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;border:2px solid #94A3B8;"></span>`
}

export function gerarRelatorioAtendimentoHtml(
  rel: RelatorioAtendimento,
  ag?: Agendamento | null,
): string {
  const hoje = new Date()
  const emissao = `${hoje.toLocaleDateString('pt-BR')} às ${hoje.toLocaleTimeString('pt-BR')}`

  const conformes =
    rel.resumoChecklist?.conformes ?? rel.checklist.filter((i) => i.status === 'conforme').length
  const naoConformes =
    rel.resumoChecklist?.naoConformes ??
    rel.checklist.filter((i) => i.status === 'nao_conforme').length
  const naoSeAplica =
    rel.resumoChecklist?.naoSeAplica ??
    rel.checklist.filter((i) => i.status === 'nao_se_aplica').length
  const total = rel.resumoChecklist?.total ?? rel.checklist.length

  // Agrupa o checklist por categoria preservando a ordem original
  const categorias: { nome: string; itens: typeof rel.checklist }[] = []
  rel.checklist.forEach((item) => {
    let grupo = categorias.find((c) => c.nome === item.categoria)
    if (!grupo) {
      grupo = { nome: item.categoria, itens: [] }
      categorias.push(grupo)
    }
    grupo.itens.push(item)
  })

  const linhasChecklist = categorias
    .map(
      (cat) => `
      <tr>
        <td colspan="2" style="background:#EFF6FF;color:${AZUL};font-weight:800;font-size:8.5pt;text-transform:uppercase;letter-spacing:.4px;padding:6px 8px;border-bottom:1px solid #DBEAFE;">
          ${esc(cat.nome)}
        </td>
      </tr>
      ${cat.itens
        .map(
          (i) => `
        <tr>
          <td style="width:28px;text-align:center;vertical-align:top;padding:6px 4px 6px 8px;">${statusIcone(i.status)}</td>
          <td style="padding:6px 8px;vertical-align:top;">
            <div style="font-size:9pt;color:#1E293B;line-height:1.35;">${esc(i.item)}</div>
            <div style="font-size:7.5pt;color:#94A3B8;margin-top:1px;">${esc(i.norma)}</div>
            ${
              i.observacao
                ? `<div style="font-size:8pt;color:#991B1B;background:#FEF2F2;border-left:2px solid #DC2626;padding:3px 6px;margin-top:3px;border-radius:2px;">${esc(i.observacao)}</div>`
                : ''
            }
          </td>
        </tr>`,
        )
        .join('')}`,
    )
    .join('')

  const galeria =
    rel.fotos.length > 0
      ? `
    <div class="secao">4. Registro de evidências (${rel.qtdFotos || rel.fotos.length} registro${(rel.qtdFotos || rel.fotos.length) > 1 ? 's' : ''})</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      ${rel.fotos
        .map((f) => {
          const ehVideo =
            f.tipoMidia === 'video' || /\.(mp4|mov|webm|3gp|3gpp)(\?.*)?$/i.test(f.url || '')
          return `
        <div style="border:1px solid #E2E8F0;border-radius:4px;overflow:hidden;break-inside:avoid;">
          ${
            ehVideo
              ? `<div style="width:100%;height:105px;background:#0F172A;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;padding:8px;text-align:center;">
                  <span style="font-size:16pt;line-height:1;">🎬</span>
                  <span style="font-size:8pt;font-weight:700;margin-top:4px;color:#F8FAFC;">Evidência em vídeo</span>
                  <a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" style="font-size:7pt;color:#38BDF8;text-decoration:underline;margin-top:3px;word-break:break-all;">Abrir arquivo</a>
                </div>`
              : `<img src="${esc(f.url)}" style="width:100%;height:105px;object-fit:cover;display:block;background:#F1F5F9;" alt="" />`
          }
          ${
            f.legenda
              ? `<div style="font-size:7.5pt;color:#475569;padding:3px 5px;background:#F8FAFC;">${esc(f.legenda)}</div>`
              : ''
          }
          ${
            f.anexadoDepois
              ? `<div style="font-size:7pt;color:#1D4ED8;padding:2px 5px;background:#EFF6FF;border-top:1px solid #DBEAFE;">Anexado depois da conclusão</div>`
              : ''
          }
        </div>`
        })
        .join('')}
    </div>`
      : ''

  const blocoNaoConformidade =
    naoConformes > 0
      ? `
    <div class="alerta alerta-vermelho">
      <strong>ATENÇÃO — ${naoConformes} item(ns) não conforme(s)</strong><br>
      Os itens assinalados em vermelho neste relatório exigem tratativa. A liberação do
      equipamento para operação depende de avaliação e responsabilidade de profissional
      legalmente habilitado.
    </div>`
      : ''

  const blocoInterrupcao = rel.operacaoInterrompida
    ? `
    <div class="alerta alerta-vermelho">
      <strong>OPERAÇÃO INTERROMPIDA</strong><br>
      O equipamento teve a operação interrompida durante este atendimento. A retomada
      depende de liberação por profissional legalmente habilitado.
    </div>`
    : ''

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Relatório de Atendimento ${esc(rel.id)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm 13mm 18mm 13mm; }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    color: #1A1A1A; background: #fff; margin: 0; padding: 0;
    line-height: 1.4; font-size: 10.5pt;
  }
  .header {
    border-bottom: 3px solid ${AZUL}; padding-bottom: 10px; margin-bottom: 16px;
    display: flex; justify-content: space-between; align-items: flex-end;
  }
  .logo-text { font-size: 17pt; font-weight: 900; color: ${AZUL}; letter-spacing: -.5px; margin: 0; line-height: 1; }
  .sub-brand { font-size: 7.5pt; font-weight: 700; color: ${LARANJA}; text-transform: uppercase; letter-spacing: 1px; }
  .doc-badge {
    background: ${AZUL}; color: #fff; padding: 3px 9px; border-radius: 5px;
    font-size: 8.5pt; font-weight: 800; font-family: monospace;
  }
  .capa {
    background: #F8FAFC; border: 1px solid #E2E8F0; border-left: 5px solid ${LARANJA};
    padding: 13px 15px; border-radius: 6px; margin-bottom: 18px;
  }
  .capa h2 { font-size: 13.5pt; font-weight: 800; color: ${NAVY}; margin: 0 0 8px; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 14px; font-size: 9pt; }
  .meta-item strong { color: ${AZUL}; }
  .tempos {
    display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0;
    border: 1px solid #E2E8F0; border-radius: 6px; overflow: hidden; margin: 14px 0 6px;
  }
  .tempo { text-align: center; padding: 10px 6px; background: #F8FAFC; border-right: 1px solid #E2E8F0; }
  .tempo:last-child { border-right: none; background: #EFF6FF; }
  .tempo .lbl { font-size: 7.5pt; text-transform: uppercase; letter-spacing: .5px; color: #64748B; font-weight: 700; }
  .tempo .val { font-size: 17pt; font-weight: 900; color: ${NAVY}; line-height: 1.1; margin-top: 2px; }
  .tempo:last-child .val { color: ${AZUL}; }
  .secao {
    font-size: 10.5pt; font-weight: 800; color: ${AZUL}; text-transform: uppercase;
    letter-spacing: .5px; border-bottom: 1px solid #CBD5E1; padding-bottom: 4px;
    margin: 20px 0 9px; break-after: avoid;
  }
  table { width: 100%; border-collapse: collapse; font-size: 9pt; margin-bottom: 10px; }
  th {
    background: ${AZUL}; color: #fff; text-align: left; padding: 5px 7px;
    font-size: 7.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: .3px;
  }
  td { padding: 5px 7px; border-bottom: 1px solid #E2E8F0; }
  .resumo { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-bottom: 12px; }
  .resumo-box { border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px 6px; text-align: center; }
  .resumo-box .n { font-size: 15pt; font-weight: 900; line-height: 1.1; }
  .resumo-box .l { font-size: 7pt; text-transform: uppercase; letter-spacing: .4px; color: #64748B; font-weight: 700; margin-top: 2px; }
  .obs { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 10px 12px; font-size: 9pt; white-space: pre-wrap; }
  .alerta { border-radius: 6px; padding: 9px 12px; font-size: 8.5pt; margin: 10px 0; line-height: 1.4; }
  .alerta-vermelho { background: #FEF2F2; border: 1px solid #FCA5A5; color: #991B1B; }
  .alerta-amarelo { background: #FFFBEB; border: 1px solid #FCD34D; color: #78350F; }
  .assinaturas { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-top: 34px; break-inside: avoid; }
  .assinatura { border-top: 1.5px solid #475569; padding-top: 5px; }
  .assinatura .nome { font-size: 9.5pt; font-weight: 700; color: ${NAVY}; }
  .assinatura .cargo { font-size: 7.5pt; color: #64748B; }
  .footer {
    margin-top: 26px; border-top: 1px solid #CBD5E1; padding-top: 8px;
    font-size: 7pt; color: #64748B; display: flex; justify-content: space-between;
  }
  .aviso-normativo {
    background: #FFFBEB; border: 1px solid #FCD34D; border-radius: 6px;
    padding: 9px 11px; font-size: 7.5pt; color: #78350F; margin-top: 16px; line-height: 1.4;
  }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .no-print { display: none !important; }
    .secao { break-after: avoid; }
    tr { break-inside: avoid; }
  }
  .toolbar {
    position: fixed; top: 0; left: 0; right: 0; background: ${NAVY}; color: #fff;
    padding: 9px 16px; display: flex; justify-content: space-between; align-items: center;
    font-size: 12px; z-index: 10;
  }
  .toolbar button {
    background: ${LARANJA}; color: #fff; border: none; padding: 7px 16px;
    border-radius: 5px; font-weight: 700; font-size: 12px; cursor: pointer;
  }
  .toolbar button:hover { background: #E0701A; }
  body { padding-top: 46px; }
  @media print { body { padding-top: 0; } .toolbar { display: none; } }
</style>
</head>
<body>

<div class="toolbar no-print">
  <span>Relatório de Atendimento — use "Salvar como PDF" na janela de impressão</span>
  <button onclick="window.print()">Salvar em PDF</button>
</div>

<div class="header">
  <div>
    <h1 class="logo-text">ALTGRUAS CONTROL</h1>
    <span class="sub-brand">Relatório de Atendimento Técnico de Campo</span>
  </div>
  <div style="text-align:right;">
    <div class="doc-badge">${esc(rel.id)}</div>
    <div style="font-size:8pt;color:#64748B;margin-top:3px;">Emissão: ${emissao}</div>
  </div>
</div>

<div class="capa">
  <h2>${esc(rel.tipoServico)}</h2>
  <div class="meta-grid">
    <div class="meta-item"><strong>Obra:</strong> ${esc(rel.obraNome || '—')}</div>
    <div class="meta-item"><strong>Data:</strong> ${formatarData(rel.data)}</div>
    <div class="meta-item"><strong>Equipamento:</strong> ${esc(rel.equipamentoCodigo || '—')}</div>
    <div class="meta-item"><strong>Técnico:</strong> ${esc(rel.tecnico || '—')}</div>
    ${ag?.obraEndereco ? `<div class="meta-item" style="grid-column:span 2;"><strong>Endereço:</strong> ${esc(ag.obraEndereco)}</div>` : ''}
    ${ag?.obraContato ? `<div class="meta-item"><strong>Contato na obra:</strong> ${esc(ag.obraContato)}</div>` : ''}
    ${ag?.obraResponsavel ? `<div class="meta-item"><strong>Responsável:</strong> ${esc(ag.obraResponsavel)}</div>` : ''}
  </div>
</div>

<div class="tempos">
  <div class="tempo">
    <div class="lbl">Chegada</div>
    <div class="val">${esc(rel.checkinHora || '—')}</div>
  </div>
  <div class="tempo">
    <div class="lbl">Saída</div>
    <div class="val">${esc(rel.checkoutHora || '—')}</div>
  </div>
  <div class="tempo">
    <div class="lbl">Tempo no local</div>
    <div class="val">${esc(rel.duracao || '—')}</div>
  </div>
</div>
${
  rel.localizacao || rel.latitudeCheckin
    ? `<div style="font-size:7.5pt;color:#64748B;margin-bottom:6px;">Check-in registrado em ${esc(rel.localizacao || 'local não informado')}${
        rel.latitudeCheckin && rel.longitudeCheckin
          ? ` · ${Number(rel.latitudeCheckin).toFixed(5)}, ${Number(rel.longitudeCheckin).toFixed(5)}`
          : ''
      }</div>`
    : ''
}

${blocoInterrupcao}
${blocoNaoConformidade}

<div class="secao">1. Resumo do checklist</div>
<div class="resumo">
  <div class="resumo-box"><div class="n" style="color:${NAVY}">${total}</div><div class="l">Itens</div></div>
  <div class="resumo-box" style="background:#F0FDF4;"><div class="n" style="color:#16A34A">${conformes}</div><div class="l">Conformes</div></div>
  <div class="resumo-box" style="background:#FEF2F2;"><div class="n" style="color:#DC2626">${naoConformes}</div><div class="l">Não conformes</div></div>
  <div class="resumo-box"><div class="n" style="color:#64748B">${naoSeAplica}</div><div class="l">Não se aplica</div></div>
</div>

${
  rel.checklist.length > 0
    ? `
<div class="secao">2. Itens verificados</div>
<table>
  <tbody>${linhasChecklist}</tbody>
</table>`
    : ''
}

${
  rel.observacoes
    ? `
<div class="secao">3. Observações do atendimento</div>
<div class="obs">${esc(rel.observacoes)}</div>`
    : ''
}

${galeria}

<div class="assinaturas">
  <div class="assinatura">
    <div class="nome">${esc(rel.tecnico || '—')}</div>
    <div class="cargo">Técnico responsável pelo atendimento</div>
  </div>
  <div class="assinatura">
    <div class="nome">${esc(rel.assinaturaResponsavelObra || rel.responsavelObra || '—')}</div>
    <div class="cargo">Responsável na obra${
      rel.assinaturaResponsavelObraEm
        ? ` · assinado em ${new Date(rel.assinaturaResponsavelObraEm).toLocaleString('pt-BR')}`
        : ''
    }</div>
  </div>
</div>

<div class="aviso-normativo">
  <strong>Aviso normativo:</strong> o AltGruas Control oferece apoio à rastreabilidade e à
  organização de controles conforme as diretrizes NR-18 e NR-35. Não emite conformidade nem
  aprova operações: a liberação do equipamento depende de avaliação e responsabilidade de
  profissional legalmente habilitado.
</div>

<div class="footer">
  <div>AltGruas Control — Fator 4 Elevação e Movimentação de Cargas</div>
  <div>Documento gerado eletronicamente em ${emissao}</div>
</div>

</body>
</html>`
}

/**
 * Abre o relatório em nova janela e dispara a impressão.
 * Se o navegador bloquear pop-ups, cai num download do HTML para abrir manualmente.
 */
export function imprimirRelatorioAtendimento(
  rel: RelatorioAtendimento,
  ag?: Agendamento | null,
): void {
  const html = gerarRelatorioAtendimentoHtml(rel, ag)

  const janela = window.open('', '_blank', 'width=940,height=1000')
  if (janela) {
    janela.document.write(html)
    janela.document.close()
    setTimeout(() => {
      try {
        janela.focus()
        janela.print()
      } catch {
        /* usuário imprime manualmente pelo botão */
      }
    }, 500)
    return
  }

  // Fallback: baixa o HTML para abrir e imprimir manualmente
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Relatorio_Atendimento_${rel.id}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
