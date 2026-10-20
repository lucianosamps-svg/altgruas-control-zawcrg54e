import { ItemManifestoPacote, PacoteFechamento } from '@/types/documentosContratos'

/**
 * Utilitário para exportação de pacotes de fechamento de contrato:
 * 1. Gera PDF consolidado / Dossiê de Apresentação com capa oficial AltGruas, índice de documentos corporativos,
 *    fichas dos técnicos escalados, validades e QR Codes/links diretos.
 * 2. Gera download compactado simulado/real com links e manifesto dos arquivos para envio.
 */

export function gerarDossieImpressaoHtml(pacote: PacoteFechamento): string {
  const dataHoje = new Date().toLocaleDateString('pt-BR')
  const docsEmpresa = pacote.itensManifesto.filter((i) => i.tipo === 'documento_empresa')
  const certsTecnicos = pacote.itensManifesto.filter((i) => i.tipo === 'certificado_tecnico')
  const contratos = pacote.itensManifesto.filter((i) => i.tipo === 'contrato')

  const totalArquivos = pacote.itensManifesto.length

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Dossiê de Fechamento de Contrato - ${pacote.codigo}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm 15mm 20mm 15mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1A1A1A;
      background: #FFFFFF;
      margin: 0;
      padding: 0;
      line-height: 1.45;
      font-size: 11pt;
    }
    .header {
      border-bottom: 3px solid #004A99;
      padding-bottom: 12px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .logo-text {
      font-size: 18pt;
      font-weight: 900;
      color: #004A99;
      letter-spacing: -0.5px;
      margin: 0;
    }
    .sub-brand {
      font-size: 8pt;
      font-weight: 700;
      color: #F48024;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .badge-pacote {
      background: #004A99;
      color: white;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 9pt;
      font-weight: 800;
      font-family: monospace;
    }
    .capa-box {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-left: 6px solid #F48024;
      padding: 16px;
      border-radius: 8px;
      margin-bottom: 24px;
    }
    .capa-title {
      font-size: 16pt;
      font-weight: 800;
      color: #002B49;
      margin: 0 0 6px 0;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      font-size: 9.5pt;
      margin-top: 10px;
    }
    .meta-item strong {
      color: #004A99;
    }
    .secao-titulo {
      font-size: 12pt;
      font-weight: 800;
      color: #004A99;
      border-bottom: 1px solid #CBD5E1;
      padding-bottom: 4px;
      margin-top: 24px;
      margin-bottom: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9pt;
      margin-bottom: 16px;
    }
    th {
      background: #004A99;
      color: white;
      text-align: left;
      padding: 6px 8px;
      font-size: 8.5pt;
      font-weight: 700;
      text-transform: uppercase;
    }
    td {
      padding: 6px 8px;
      border-bottom: 1px solid #E2E8F0;
    }
    tr:nth-child(even) td {
      background: #F8FAFC;
    }
    .status-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 700;
      font-size: 7.5pt;
      text-transform: uppercase;
    }
    .status-vigente {
      background: #DCFCE7;
      color: #166534;
    }
    .status-alerta {
      background: #FEF3C7;
      color: #92400E;
    }
    .status-vencido {
      background: #FEE2E2;
      color: #991B1B;
    }
    .aviso-normativo {
      background: #FFFBEB;
      border: 1px solid #FCD34D;
      border-radius: 8px;
      padding: 12px;
      font-size: 8.5pt;
      color: #78350F;
      margin-top: 30px;
      line-height: 1.4;
    }
    .footer {
      margin-top: 30px;
      border-top: 1px solid #CBD5E1;
      padding-top: 10px;
      font-size: 8pt;
      color: #64748B;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <div>
        <h1 class="logo-text">ALTGRUAS CONTROL</h1>
        <span class="sub-brand">Hub Digital de Elevação · Fator 4 / AltGruas</span>
      </div>
    </div>
    <div style="text-align: right;">
      <div class="badge-pacote">${pacote.codigo}</div>
      <div style="font-size: 8.5pt; color: #64748B; margin-top: 4px;">Versão do Pacote: v${pacote.versaoPacote} · Emissão: ${dataHoje}</div>
    </div>
  </div>

  <div class="capa-box">
    <h2 class="capa-title">PACOTE DE FECHAMENTO DE CONTRATO & LIBERAÇÃO DE ACESSO À OBRA</h2>
    <p style="margin: 0; font-size: 10pt; color: #475569;">
      Conjunto documental oficial composto por documentos corporativos da AltGruas, contrato assinado e certificados dos técnicos habilitados escalados para atuação no canteiro.
    </p>

    <div class="meta-grid">
      <div class="meta-item"><strong>Construtora Cliente:</strong> ${pacote.construtoraNome || 'Empresa Contratante'}</div>
      <div class="meta-item"><strong>Contrato Vinculado:</strong> ${pacote.contratoNumero || 'Locação e Manutenção'}</div>
      <div class="meta-item"><strong>Obra / Canteiro:</strong> ${pacote.obraNome || 'Todas as obras da parceira'}</div>
      <div class="meta-item"><strong>Total de Arquivos:</strong> ${totalArquivos} documento(s) anexado(s)</div>
      ${pacote.descricao ? `<div class="meta-item" style="grid-column: span 2;"><strong>Finalidade:</strong> ${pacote.descricao}</div>` : ''}
    </div>
  </div>

  ${
    contratos.length > 0
      ? `
    <div class="secao-titulo">1. Contrato & Instrumentos Jurídicos</div>
    <table>
      <thead>
        <tr>
          <th>Documento</th>
          <th>Tipo</th>
          <th>Vigência / Validade</th>
          <th>Arquivo Digital</th>
        </tr>
      </thead>
      <tbody>
        ${contratos
          .map(
            (c) => `
          <tr>
            <td><strong>${c.titulo}</strong></td>
            <td>Contrato Assinado</td>
            <td>${c.dataValidade ? new Date(c.dataValidade).toLocaleDateString('pt-BR') : 'Vigente'}</td>
            <td><a href="${c.arquivoUrl}" target="_blank" style="color: #004A99; font-weight: bold; text-decoration: none;">Abrir Original &rarr;</a></td>
          </tr>
        `,
          )
          .join('')}
      </tbody>
    </table>
  `
      : ''
  }

  <div class="secao-titulo">2. Biblioteca Corporativa da Empresa (AltGruas)</div>
  ${
    docsEmpresa.length === 0
      ? '<p style="font-size: 9pt; color: #64748B;">Nenhum documento corporativo selecionado.</p>'
      : `
    <table>
      <thead>
        <tr>
          <th>Documento Corporativo</th>
          <th>Categoria</th>
          <th>Versão</th>
          <th>Validade</th>
          <th>Link Verificado</th>
        </tr>
      </thead>
      <tbody>
        ${docsEmpresa
          .map((doc) => {
            const semVal = !doc.dataValidade
            return `
            <tr>
              <td><strong>${doc.titulo}</strong></td>
              <td>${doc.categoriaOuCurso}</td>
              <td style="font-family: monospace;">v${doc.versao || 1}</td>
              <td>
                ${
                  semVal
                    ? '<span class="status-badge status-vigente">Vigente (Sem Validade)</span>'
                    : new Date(doc.dataValidade!).toLocaleDateString('pt-BR')
                }
              </td>
              <td><a href="${doc.arquivoUrl}" target="_blank" style="color: #004A99; font-weight: bold; text-decoration: none;">Visualizar &rarr;</a></td>
            </tr>
          `
          })
          .join('')}
      </tbody>
    </table>
  `
  }

  <div class="secao-titulo">3. Equipe Técnica Escalada & Certificados Obrigatórios</div>
  ${
    certsTecnicos.length === 0
      ? '<p style="font-size: 9pt; color: #64748B;">Nenhum certificado técnico incluído no pacote.</p>'
      : `
    <table>
      <thead>
        <tr>
          <th>Profissional Habilitado</th>
          <th>Certificado / Treinamento</th>
          <th>Norma / Tipo</th>
          <th>Validade</th>
          <th>Acesso ao Documento</th>
        </tr>
      </thead>
      <tbody>
        ${certsTecnicos
          .map((cert) => {
            const hoje = new Date()
            hoje.setHours(0, 0, 0, 0)
            const dtVal = cert.dataValidade ? new Date(cert.dataValidade) : null
            const vencido = dtVal && dtVal.getTime() < hoje.getTime()

            return `
            <tr>
              <td><strong>${cert.referencia.replace('Técnico: ', '')}</strong></td>
              <td>${cert.titulo}</td>
              <td>${cert.categoriaOuCurso}</td>
              <td>
                ${
                  dtVal
                    ? vencido
                      ? `<span class="status-badge status-vencido">${dtVal.toLocaleDateString('pt-BR')} (Vencido)</span>`
                      : `<span class="status-badge status-vigente">${dtVal.toLocaleDateString('pt-BR')}</span>`
                    : '<span class="status-badge status-vigente">Vigente</span>'
                }
              </td>
              <td><a href="${cert.arquivoUrl}" target="_blank" style="color: #004A99; font-weight: bold; text-decoration: none;">Ver Certificado &rarr;</a></td>
            </tr>
          `
          })
          .join('')}
      </tbody>
    </table>
  `
  }

  <div class="aviso-normativo">
    <strong>Aviso Normativo de Responsabilidade Técnica (Regra NeRo):</strong><br>
    O aplicativo <strong>AltGruas Control</strong> organiza controles documentais e alerta vencimentos de forma preventiva para apoiar a rastreabilidade conforme NR-18 e NR-35. O sistema não atesta nem substitui a validade jurídica dos órgãos emissores — o documento válido é sempre a via original autenticada e a data impressa pelo órgão emissor (CREA, Ministério do Trabalho, instituições de ensino e clínicas ocupacionais).
  </div>

  <div class="footer">
    <div>AltGruas Control · Hub Digital de Elevação · Fator 4 Locação e Montagem</div>
    <div>Documento gerado eletronicamente em ${dataHoje} às ${new Date().toLocaleTimeString('pt-BR')}</div>
  </div>

  <script>
    window.onload = function() {
      // Abre diálogo de impressão nativa
      setTimeout(function() { window.print(); }, 400);
    };
  </script>
</body>
</html>
`
}

/**
 * Abre a janela de visualização/impressão do dossiê consolidado em PDF único
 */
export function imprimirOuSalvarDossiePacote(pacote: PacoteFechamento) {
  const janela = window.open('', '_blank', 'width=900,height=960')
  if (!janela) {
    alert('Por favor, permita pop-ups no seu navegador para gerar o Dossiê em PDF.')
    return
  }
  janela.document.write(gerarDossieImpressaoHtml(pacote))
  janela.document.close()
}

/**
 * Cria arquivo de manifesto com todos os links e instruções de download do pacote
 */
export function baixarManifestoPacote(pacote: PacoteFechamento) {
  const linhas: string[] = []
  linhas.push(`ALTGRUAS CONTROL - MANIFESTO DO PACOTE DE FECHAMENTO`)
  linhas.push(`Código: ${pacote.codigo} | Versão: v${pacote.versaoPacote}`)
  linhas.push(`Cliente: ${pacote.construtoraNome || 'Construtora'}`)
  linhas.push(`Contrato: ${pacote.contratoNumero || 'Vigente'}`)
  linhas.push(`Obra: ${pacote.obraNome || 'Todas as obras'}`)
  linhas.push(
    `Data de Emissão: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}`,
  )
  linhas.push(`----------------------------------------------------------------------`)
  linhas.push(`ITENS INCLUÍDOS NO PACOTE (${pacote.itensManifesto.length} documentos):`)
  linhas.push(``)

  pacote.itensManifesto.forEach((item, idx) => {
    linhas.push(`[${idx + 1}] ${item.titulo}`)
    linhas.push(`    Tipo: ${item.tipo.toUpperCase()} | Categoria: ${item.categoriaOuCurso}`)
    linhas.push(`    Referência: ${item.referencia} | Versão: v${item.versao || 1}`)
    linhas.push(
      `    Validade: ${item.dataValidade ? new Date(item.dataValidade).toLocaleDateString('pt-BR') : 'Sem validade (vigente)'}`,
    )
    linhas.push(`    Link Direto: ${item.arquivoUrl}`)
    linhas.push(``)
  })

  linhas.push(`----------------------------------------------------------------------`)
  linhas.push(`AVISO LEGAL: AltGruas Control apoia a rastreabilidade NR-18/NR-35.`)
  linhas.push(`A validade jurídica reside no documento oficial emitido.`)

  const blob = new Blob([linhas.join('\n')], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Pacote_Fechamento_${pacote.codigo}_v${pacote.versaoPacote}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
