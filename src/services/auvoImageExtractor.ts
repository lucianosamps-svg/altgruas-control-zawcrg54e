import * as pdfjsLib from 'pdfjs-dist'

export interface FotoExtraidaPdf {
  id: string
  blob: Blob
  dataUrl: string
  largura: number
  altura: number
  paginaOrigem: number
  tamanhoBytes: number
  legenda?: string
}

/**
 * Converte ImageData do pdf.js ou canvas para Blob PNG
 */
function imageDataParaBlob(imgData: ImageData): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    canvas.width = imgData.width
    canvas.height = imgData.height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      reject(new Error('Canvas 2D context indisponível'))
      return
    }
    ctx.putImageData(imgData, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Falha ao gerar Blob a partir de ImageData'))
      },
      'image/jpeg',
      0.88,
    )
  })
}

/**
 * Converte ImageBitmap ou HTMLImageElement para Blob JPEG
 */
function imageBitmapParaBlob(bitmap: ImageBitmap | HTMLImageElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      reject(new Error('Canvas 2D context indisponível'))
      return
    }
    ctx.drawImage(bitmap, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Falha ao gerar Blob a partir de ImageBitmap'))
      },
      'image/jpeg',
      0.88,
    )
  })
}

/**
 * Converte Blob para Data URL (para preview imediato no navegador)
 */
function blobParaDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

/**
 * Converte buffer raw RGBA / RGB para ImageData
 */
function rawParaImageData(
  data: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  channels: number,
): ImageData {
  const clamped = new Uint8ClampedArray(width * height * 4)
  if (channels === 4) {
    clamped.set(data)
  } else if (channels === 3) {
    let srcIdx = 0
    let dstIdx = 0
    const totalPixels = width * height
    for (let p = 0; p < totalPixels; p++) {
      clamped[dstIdx] = data[srcIdx]
      clamped[dstIdx + 1] = data[srcIdx + 1]
      clamped[dstIdx + 2] = data[srcIdx + 2]
      clamped[dstIdx + 3] = 255
      srcIdx += 3
      dstIdx += 4
    }
  } else if (channels === 1) {
    // Grayscale
    let srcIdx = 0
    let dstIdx = 0
    const totalPixels = width * height
    for (let p = 0; p < totalPixels; p++) {
      const val = data[srcIdx]
      clamped[dstIdx] = val
      clamped[dstIdx + 1] = val
      clamped[dstIdx + 2] = val
      clamped[dstIdx + 3] = 255
      srcIdx += 1
      dstIdx += 4
    }
  }
  return new ImageData(clamped, width, height)
}

/**
 * Extrai todas as imagens de tamanho relevante de dentro das páginas de um PDF
 * Filtra ícones pequenos, logos diminutos e bordas (largura >= 120 e altura >= 120 e área >= 20000)
 */
export async function extrairFotosDePdf(arquivo: File): Promise<FotoExtraidaPdf[]> {
  const fotos: FotoExtraidaPdf[] = []
  const arrayBuffer = await arquivo.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)

  let pdfDoc: any = null
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: bytes,
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
    })
    pdfDoc = await loadingTask.promise
  } catch (err: any) {
    console.warn('[AuvoImageExtractor] Erro ao carregar PDF com worker:', err?.message)
    return []
  }

  if (!pdfDoc) return []

  const numPages = pdfDoc.numPages || 1

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    try {
      const page = await pdfDoc.getPage(pageNum)
      const operatorList = await page.getOperatorList()

      // Guarda os objetos comuns e da página
      const objs = page.objs
      const commonObjs = page.commonObjs

      // Varre as operações procurando paintImageXObject ou paintInlineImageXObject
      for (let i = 0; i < operatorList.fnArray.length; i++) {
        const fn = operatorList.fnArray[i]
        const args = operatorList.argsArray[i]

        // pdfjsLib.OPS.paintImageXObject === 85 ou paintInlineImageXObject === 86
        // Para evitar dependência de enum instável entre versões, checamos pelo nome da função ou operador
        const isPaintImage =
          fn === (pdfjsLib as any).OPS?.paintImageXObject ||
          fn === (pdfjsLib as any).OPS?.paintInlineImageXObject ||
          fn === 85 ||
          fn === 86

        if (!isPaintImage || !args || !args[0]) {
          continue
        }

        const imgObjId = args[0]
        let imgData: any = null

        // Tenta buscar no page.objs primeiro, depois commonObjs
        try {
          if (objs && typeof objs.get === 'function') {
            imgData = await new Promise((res) => {
              try {
                objs.get(imgObjId, (data: any) => res(data))
              } catch {
                res(null)
              }
            })
          }
        } catch {
          // ignora
        }

        if (!imgData && commonObjs && typeof commonObjs.get === 'function') {
          try {
            imgData = await new Promise((res) => {
              try {
                commonObjs.get(imgObjId, (data: any) => res(data))
              } catch {
                res(null)
              }
            })
          } catch {
            // ignora
          }
        }

        if (!imgData) {
          continue
        }

        const width = imgData.width || 0
        const height = imgData.height || 0

        // Filtra fotos reais: imagens muito pequenas são ícones de status, checkmarks ou logos diminutos
        // Fotos do Auvo costumam ter pelo menos 200x200 ou 400x300
        if (width < 140 || height < 140 || width * height < 30000) {
          continue
        }

        try {
          let blob: Blob | null = null

          if (imgData.bitmap && typeof imgData.bitmap.close === 'function') {
            blob = await imageBitmapParaBlob(imgData.bitmap)
          } else if (
            imgData instanceof ImageBitmap ||
            (typeof ImageBitmap !== 'undefined' && imgData.constructor?.name === 'ImageBitmap')
          ) {
            blob = await imageBitmapParaBlob(imgData)
          } else if (imgData.data) {
            const channels = imgData.data.length / (width * height)
            const idata = rawParaImageData(imgData.data, width, height, Math.round(channels))
            blob = await imageDataParaBlob(idata)
          }

          if (blob && blob.size > 2000) {
            const dataUrl = await blobParaDataUrl(blob)
            const fotoId = `auvo-foto-p${pageNum}-${fotos.length + 1}-${Date.now()}`
            fotos.push({
              id: fotoId,
              blob,
              dataUrl,
              largura: width,
              altura: height,
              paginaOrigem: pageNum,
              tamanhoBytes: blob.size,
              legenda: `Foto extraída da OS Auvo (Pág. ${pageNum})`,
            })
          }
        } catch (convErr) {
          console.warn(
            `[AuvoImageExtractor] Falha ao converter imagem ${imgObjId} na pág ${pageNum}:`,
            convErr,
          )
        }
      }
    } catch (pageErr) {
      console.warn(`[AuvoImageExtractor] Erro ao analisar página ${pageNum}:`, pageErr)
    }
  }

  return fotos
}
