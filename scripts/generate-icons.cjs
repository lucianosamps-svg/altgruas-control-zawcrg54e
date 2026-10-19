/**
 * Script de renderização vetorial e rasterização para ícones PWA da AltGruas Control.
 * Gera imagens PNG nos tamanhos necessários com fundos sólidos, transparência e formatos ICO.
 * Focado em legibilidade técnica nos tamanhos pequenos (16px, 32px, 180px, 192px, 512px).
 */

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const crcTable = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    if (c & 1) c = 0xedb88320 ^ (c >>> 1)
    else c = c >>> 1
  }
  crcTable[n] = c >>> 0
}

function crc32(buf) {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const len = data.length
  const res = Buffer.alloc(4 + 4 + len + 4)
  res.writeUInt32BE(len, 0)
  typeBuf.copy(res, 4)
  data.copy(res, 8)
  const checksum = crc32(Buffer.concat([typeBuf, data]))
  res.writeUInt32BE(checksum, 8 + len)
  return res
}

function encodeRgbaToPng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8 // bit depth
  ihdrData[9] = 6 // RGBA
  ihdrData[10] = 0 // deflate
  ihdrData[11] = 0 // filter
  ihdrData[12] = 0 // interlace
  const ihdr = makeChunk('IHDR', ihdrData)

  const rowStride = width * 4
  const filtered = Buffer.alloc(height * (rowStride + 1))
  for (let y = 0; y < height; y++) {
    const outOffset = y * (rowStride + 1)
    filtered[outOffset] = 0 // No filter
    const inOffset = y * rowStride
    for (let x = 0; x < rowStride; x++) {
      filtered[outOffset + 1 + x] = rgba[inOffset + x]
    }
  }

  const compressed = zlib.deflateSync(filtered, { level: 9 })
  const idat = makeChunk('IDAT', compressed)
  const iend = makeChunk('IEND', Buffer.alloc(0))

  return Buffer.concat([signature, ihdr, idat, iend])
}

function createIcoFromPngs(pngBuffers) {
  const count = pngBuffers.length
  const headerSize = 6
  const dirEntrySize = 16
  let offset = headerSize + count * dirEntrySize

  const header = Buffer.alloc(headerSize)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2) // ICO
  header.writeUInt16LE(count, 4)

  const entries = []
  const dataList = []

  for (const item of pngBuffers) {
    const entry = Buffer.alloc(dirEntrySize)
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 0)
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 1)
    entry.writeUInt8(0, 2)
    entry.writeUInt8(0, 3)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(item.png.length, 8)
    entry.writeUInt32LE(offset, 12)

    entries.push(entry)
    dataList.push(item.png)
    offset += item.png.length
  }

  return Buffer.concat([header, ...entries, ...dataList])
}

// -------------------------------------------------------------------------
// RENDERIZADOR RASTER 2D DE ALTA PERFORMANCE (Software Rasterizer)
// Renderiza o símbolo técnico da AltGruas (torre de grua + lança + gancho + A)
// Diretamente em buffer RGBA em qualquer resolução (16 a 512 px)
// -------------------------------------------------------------------------

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val))
}

function blendPixel(rgba, w, h, x, y, r, g, b, a) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  if (ix < 0 || ix >= w || iy < 0 || iy >= h) return
  if (a <= 0) return

  const idx = (iy * w + ix) * 4
  const srcA = clamp(a, 0, 1)
  const dstA = rgba[idx + 3] / 255

  if (dstA === 0 || srcA === 1) {
    rgba[idx] = Math.round(r)
    rgba[idx + 1] = Math.round(g)
    rgba[idx + 2] = Math.round(b)
    rgba[idx + 3] = Math.round(srcA * 255)
    return
  }

  const outA = srcA + dstA * (1 - srcA)
  rgba[idx] = Math.round((r * srcA + rgba[idx] * dstA * (1 - srcA)) / outA)
  rgba[idx + 1] = Math.round((g * srcA + rgba[idx + 1] * dstA * (1 - srcA)) / outA)
  rgba[idx + 2] = Math.round((b * srcA + rgba[idx + 2] * dstA * (1 - srcA)) / outA)
  rgba[idx + 3] = Math.round(outA * 255)
}

function fillRect(rgba, w, h, x0, y0, rw, rh, color) {
  const xEnd = Math.min(w, Math.ceil(x0 + rw))
  const yEnd = Math.min(h, Math.ceil(y0 + rh))
  const xStart = Math.max(0, Math.floor(x0))
  const yStart = Math.max(0, Math.floor(y0))

  for (let y = yStart; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      blendPixel(rgba, w, h, x, y, color[0], color[1], color[2], color[3] ?? 1)
    }
  }
}

function fillCircle(rgba, w, h, cx, cy, r, color) {
  const x0 = Math.max(0, Math.floor(cx - r - 1))
  const x1 = Math.min(w - 1, Math.ceil(cx + r + 1))
  const y0 = Math.max(0, Math.floor(cy - r - 1))
  const y1 = Math.min(h - 1, Math.ceil(cy + r + 1))

  const rSq = r * r
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy))
      if (d <= r - 0.5) {
        blendPixel(rgba, w, h, x, y, color[0], color[1], color[2], color[3] ?? 1)
      } else if (d < r + 0.5) {
        const aa = 1 - (d - (r - 0.5))
        blendPixel(rgba, w, h, x, y, color[0], color[1], color[2], (color[3] ?? 1) * aa)
      }
    }
  }
}

function drawLine(rgba, w, h, x0, y0, x1, y1, thick, color) {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy)
  if (len === 0) return

  const nx = -dy / len
  const ny = dx / len
  const half = thick / 2

  const minX = Math.max(0, Math.floor(Math.min(x0, x1) - half - 1))
  const maxX = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + half + 1))
  const minY = Math.max(0, Math.floor(Math.min(y0, y1) - half - 1))
  const maxY = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + half + 1))

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      // Projeção do ponto no segmento
      const px = x - x0
      const py = y - y0
      const t = clamp((px * dx + py * dy) / (len * len), 0, 1)
      const projX = x0 + t * dx
      const projY = y0 + t * dy
      const dist = Math.hypot(x - projX, y - projY)

      if (dist <= half - 0.5) {
        blendPixel(rgba, w, h, x, y, color[0], color[1], color[2], color[3] ?? 1)
      } else if (dist < half + 0.5) {
        const aa = 1 - (dist - (half - 0.5))
        blendPixel(rgba, w, h, x, y, color[0], color[1], color[2], (color[3] ?? 1) * aa)
      }
    }
  }
}

function fillPolygon(rgba, w, h, points, color) {
  let minY = h
  let maxY = 0
  for (const pt of points) {
    if (pt[1] < minY) minY = pt[1]
    if (pt[1] > maxY) maxY = pt[1]
  }
  minY = Math.max(0, Math.floor(minY))
  maxY = Math.min(h - 1, Math.ceil(maxY))

  for (let y = minY; y <= maxY; y++) {
    const nodes = []
    const sampleY = y + 0.5
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i]
      const p2 = points[(i + 1) % points.length]
      if ((p1[1] <= sampleY && p2[1] > sampleY) || (p2[1] <= sampleY && p1[1] > sampleY)) {
        const x = p1[0] + ((sampleY - p1[1]) / (p2[1] - p1[1])) * (p2[0] - p1[0])
        nodes.push(x)
      }
    }
    nodes.sort((a, b) => a - b)
    for (let i = 0; i < nodes.length; i += 2) {
      if (i + 1 < nodes.length) {
        const xStart = Math.max(0, Math.floor(nodes[i]))
        const xEnd = Math.min(w - 1, Math.ceil(nodes[i + 1]))
        for (let x = xStart; x <= xEnd; x++) {
          blendPixel(rgba, w, h, x, y, color[0], color[1], color[2], color[3] ?? 1)
        }
      }
    }
  }
}

/**
 * Desenha a letra "A" em alta definição / contraste
 */
function drawLetterA(rgba, w, h, cx, cy, size, color) {
  const halfW = size * 0.38
  const halfH = size * 0.45
  const thick = Math.max(1.5, size * 0.18)

  const topX = cx
  const topY = cy - halfH
  const leftX = cx - halfW
  const leftY = cy + halfH
  const rightX = cx + halfW
  const rightY = cy + halfH

  // Pernas do A
  drawLine(rgba, w, h, topX, topY, leftX, leftY, thick, color)
  drawLine(rgba, w, h, topX, topY, rightX, rightY, thick, color)

  // Barra horizontal do A
  const barY = cy + halfH * 0.15
  const barLeftX = cx - halfW * 0.55
  const barRightX = cx + halfW * 0.55
  drawLine(rgba, w, h, barLeftX, barY, barRightX, barY, thick * 0.9, color)
}

/**
 * Gera um canvas RGBA com o ícone oficial AltGruas Control
 * @param {number} size - Largura/altura em pixels
 * @param {boolean} isMaskable - Se true, preenche 100% de fundo e ajusta escala para safe-zone (~72%)
 */
function renderAltGruasIcon(size, isMaskable = false) {
  const rgba = new Uint8Array(size * size * 4)

  // Cores institucionais AltGruas
  // #002B49 (RGB: 0, 43, 73) Azul marinho institucional
  // #EA6A1E (RGB: 234, 106, 30) Laranja institucional
  // #F48024 (RGB: 244, 128, 36) Laranja destaque
  // #FFFFFF (RGB: 255, 255, 255) Branco estrutural
  const colorDarkBlue = [0, 43, 73, 1]
  const colorTopBlue = [0, 53, 90, 1]
  const colorOrange = [234, 106, 30, 1]
  const colorLightOrange = [244, 128, 36, 1]
  const colorWhite = [255, 255, 255, 1]
  const colorSilver = [226, 232, 240, 1]
  const colorGray = [148, 163, 184, 1]

  // 1. Fundo institucional com gradiente vertical suave
  const cornerRadius = isMaskable ? 0 : Math.round(size * 0.22) // Squircle suave para `any`

  for (let y = 0; y < size; y++) {
    const t = y / size
    const r = Math.round(colorTopBlue[0] * (1 - t) + colorDarkBlue[0] * t)
    const g = Math.round(colorTopBlue[1] * (1 - t) + colorDarkBlue[1] * t)
    const b = Math.round(colorTopBlue[2] * (1 - t) + colorDarkBlue[2] * t)

    for (let x = 0; x < size; x++) {
      if (!isMaskable && cornerRadius > 0) {
        // Checagem de cantos arredondados
        let inside = true
        let distCorner = 0
        if (x < cornerRadius && y < cornerRadius) {
          distCorner = Math.hypot(x - cornerRadius, y - cornerRadius)
          if (distCorner > cornerRadius) inside = false
        } else if (x >= size - cornerRadius && y < cornerRadius) {
          distCorner = Math.hypot(x - (size - cornerRadius - 1), y - cornerRadius)
          if (distCorner > cornerRadius) inside = false
        } else if (x < cornerRadius && y >= size - cornerRadius) {
          distCorner = Math.hypot(x - cornerRadius, y - (size - cornerRadius - 1))
          if (distCorner > cornerRadius) inside = false
        } else if (x >= size - cornerRadius && y >= size - cornerRadius) {
          distCorner = Math.hypot(x - (size - cornerRadius - 1), y - (size - cornerRadius - 1))
          if (distCorner > cornerRadius) inside = false
        }

        if (!inside) {
          if (distCorner < cornerRadius + 1) {
            const aa = 1 - (distCorner - cornerRadius)
            blendPixel(rgba, size, size, x, y, r, g, b, aa)
          }
          continue
        }
      }

      const idx = (y * size + x) * 4
      rgba[idx] = r
      rgba[idx + 1] = g
      rgba[idx + 2] = b
      rgba[idx + 3] = 255
    }
  }

  // Se tamanho for minúsculo (16x16 ou 32x32), desenhamos uma variante ultra simplificada
  // com a torre e o gancho em alto contraste para máxima leitura na aba do navegador!
  if (size <= 32) {
    const scale = size / 32
    // Mastro central
    fillRect(rgba, size, size, 14 * scale, 8 * scale, 4 * scale, 21 * scale, colorWhite)
    // Lança horizontal
    fillRect(rgba, size, size, 5 * scale, 7 * scale, 22 * scale, 4 * scale, colorOrange)
    // Contra-peso
    fillRect(rgba, size, size, 5 * scale, 11 * scale, 5 * scale, 5 * scale, colorSilver)
    // Cúspide
    fillPolygon(
      rgba,
      size,
      size,
      [
        [16 * scale, 2 * scale],
        [13 * scale, 7 * scale],
        [19 * scale, 7 * scale],
      ],
      colorOrange,
    )
    // Gancho / Moitão
    fillRect(rgba, size, size, 22 * scale, 11 * scale, 4 * scale, 8 * scale, colorLightOrange)
    // Base sapata
    fillRect(rgba, size, size, 10 * scale, 28 * scale, 12 * scale, 3 * scale, colorOrange)
    return rgba
  }

  // Para tamanhos médios e grandes (48, 180, 192, 512):
  // Sistema de coordenadas padrão: 512x512
  const standardW = 512
  const scale = isMaskable ? (size / standardW) * 0.72 : (size / standardW) * 0.84
  const offsetX = isMaskable ? (size - standardW * scale) / 2 : (size - standardW * scale) / 2
  const offsetY = isMaskable
    ? (size - standardW * scale) / 2 + 10 * scale
    : (size - standardW * scale) / 2 + 8 * scale

  function S(x) {
    return offsetX + x * scale
  }
  function SY(y) {
    return offsetY + y * scale
  }

  // 1. Sapatas / Fundação da grua
  fillRect(rgba, size, size, S(176), SY(436), 160 * scale, 18 * scale, colorOrange)
  fillPolygon(
    rgba,
    size,
    size,
    [
      [S(196), SY(436)],
      [S(216), SY(396)],
      [S(296), SY(396)],
      [S(316), SY(436)],
    ],
    colorLightOrange,
  )

  // 2. Mastro vertical da grua (Colunas brancas)
  const mastColW = Math.max(2, 13 * scale)
  fillRect(rgba, size, size, S(225), SY(146), mastColW, 252 * scale, colorWhite)
  fillRect(rgba, size, size, S(274), SY(146), mastColW, 252 * scale, colorWhite)

  // 3. Treliçado diagonal em X
  const trussThick = Math.max(1.8, 6.5 * scale)
  const trussY = [156, 196, 236, 276, 316, 356, 396]
  for (let i = 0; i < trussY.length - 1; i++) {
    const y0 = trussY[i]
    const y1 = trussY[i + 1]
    drawLine(rgba, size, size, S(235), SY(y0), S(276), SY(y1), trussThick, colorWhite)
    drawLine(rgba, size, size, S(276), SY(y0), S(235), SY(y1), trussThick, colorWhite)
  }

  // 4. Cabine de comando (Laranja com janela branca)
  fillRect(rgba, size, size, S(198), SY(154), 42 * scale, 48 * scale, colorOrange)
  fillRect(rgba, size, size, S(204), SY(162), 18 * scale, 24 * scale, colorWhite)

  // 5. Cúspide / Torre piramidal superior
  fillPolygon(
    rgba,
    size,
    size,
    [
      [S(256), SY(64)],
      [S(236), SY(146)],
      [S(276), SY(146)],
    ],
    colorOrange,
  )

  // 6. Lança horizontal (Braço frontal) e Contra-lança (Braço traseiro)
  fillRect(rgba, size, size, S(242), SY(136), 196 * scale, 16 * scale, colorOrange)
  fillRect(rgba, size, size, S(96), SY(136), 146 * scale, 16 * scale, colorOrange)

  // 7. Blocos de contrapeso
  fillRect(rgba, size, size, S(102), SY(152), 54 * scale, 36 * scale, colorSilver)
  fillRect(rgba, size, size, S(106), SY(156), 46 * scale, 28 * scale, colorGray)

  // 8. Tirantes / Cabos de sustentação da lança
  const cableThick = Math.max(1.5, 4.5 * scale)
  drawLine(rgba, size, size, S(256), SY(66), S(416), SY(136), cableThick, colorLightOrange)
  drawLine(rgba, size, size, S(256), SY(66), S(330), SY(136), cableThick * 0.8, colorOrange)
  drawLine(rgba, size, size, S(256), SY(66), S(126), SY(136), cableThick, colorLightOrange)

  // 9. Trolley (Carrinho)
  fillRect(rgba, size, size, S(344), SY(148), 34 * scale, 16 * scale, colorWhite)

  // 10. Cabo de aço do içamento
  drawLine(
    rgba,
    size,
    size,
    S(361),
    SY(164),
    S(361),
    SY(228),
    Math.max(1.5, 3.8 * scale),
    colorWhite,
  )

  // 11. Moitão e Gancho de Elevação AltGruas
  fillCircle(rgba, size, size, S(361), SY(236), 10 * scale, colorLightOrange)
  fillCircle(rgba, size, size, S(361), SY(236), 6 * scale, colorWhite)

  // Corpo do gancho robusto em curva
  const hookThick = Math.max(2, 6.5 * scale)
  drawLine(rgba, size, size, S(361), SY(245), S(361), SY(266), hookThick, colorOrange)
  drawLine(rgba, size, size, S(361), SY(266), S(342), SY(272), hookThick, colorOrange)
  drawLine(rgba, size, size, S(342), SY(272), S(338), SY(254), hookThick, colorOrange)
  drawLine(rgba, size, size, S(338), SY(254), S(346), SY(248), hookThick, colorOrange)
  // Trava de segurança do gancho
  drawLine(
    rgba,
    size,
    size,
    S(344),
    SY(250),
    S(358),
    SY(258),
    Math.max(1.2, 2.8 * scale),
    colorWhite,
  )

  // 12. Monograma "A" de AltGruas circular na base (marca registrada)
  const badgeCx = S(392)
  const badgeCy = SY(392)
  const badgeR = 44 * scale
  fillCircle(rgba, size, size, badgeCx, badgeCy, badgeR, colorOrange)
  fillCircle(rgba, size, size, badgeCx, badgeCy, badgeR - 6 * scale, colorDarkBlue)
  drawLetterA(rgba, size, size, badgeCx, badgeCy + 1 * scale, 46 * scale, colorWhite)

  return rgba
}

function generateAllIcons() {
  const publicDir = path.resolve(__dirname, '../public')
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true })
  }

  console.log('[generate-icons] Gerando novo Ícone de Instalação AltGruas Control (v35)...')

  // 1. icon-512.png e icon-512-v35.png (512x512) - purpose: any
  console.log(' -> icon-512.png & icon-512-v35.png')
  const rgba512 = renderAltGruasIcon(512, false)
  const png512 = encodeRgbaToPng(512, 512, rgba512)
  fs.writeFileSync(path.join(publicDir, 'icon-512.png'), png512)
  fs.writeFileSync(path.join(publicDir, 'icon-512-v35.png'), png512)

  // 2. icon-192.png e icon-192-v35.png (192x192) - purpose: any
  console.log(' -> icon-192.png & icon-192-v35.png')
  const rgba192 = renderAltGruasIcon(192, false)
  const png192 = encodeRgbaToPng(192, 192, rgba192)
  fs.writeFileSync(path.join(publicDir, 'icon-192.png'), png192)
  fs.writeFileSync(path.join(publicDir, 'icon-192-v35.png'), png192)

  // 3. apple-touch-icon.png e apple-touch-icon-v35.png (180x180)
  console.log(' -> apple-touch-icon.png & apple-touch-icon-v35.png')
  const rgba180 = renderAltGruasIcon(180, false)
  const png180 = encodeRgbaToPng(180, 180, rgba180)
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), png180)
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon-v35.png'), png180)

  // 4. icon-maskable-512.png e icon-maskable-512-v35.png (512x512 safe zone)
  console.log(' -> icon-maskable-512.png & icon-maskable-512-v35.png')
  const rgbaMaskable512 = renderAltGruasIcon(512, true)
  const pngMaskable512 = encodeRgbaToPng(512, 512, rgbaMaskable512)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-512.png'), pngMaskable512)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-512-v35.png'), pngMaskable512)

  // 5. icon-maskable-192.png e icon-maskable-192-v35.png (192x192 safe zone)
  console.log(' -> icon-maskable-192.png & icon-maskable-192-v35.png')
  const rgbaMaskable192 = renderAltGruasIcon(192, true)
  const pngMaskable192 = encodeRgbaToPng(192, 192, rgbaMaskable192)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-192.png'), pngMaskable192)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-192-v35.png'), pngMaskable192)

  // 6. favicons 32x32 e 16x16
  console.log(' -> favicon-32x32 & favicon-16x16')
  const rgba32 = renderAltGruasIcon(32, false)
  const png32 = encodeRgbaToPng(32, 32, rgba32)
  fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), png32)
  fs.writeFileSync(path.join(publicDir, 'favicon-32x32-v35.png'), png32)

  const rgba16 = renderAltGruasIcon(16, false)
  const png16 = encodeRgbaToPng(16, 16, rgba16)
  fs.writeFileSync(path.join(publicDir, 'favicon-16x16.png'), png16)
  fs.writeFileSync(path.join(publicDir, 'favicon-16x16-v35.png'), png16)

  const rgba48 = renderAltGruasIcon(48, false)
  const png48 = encodeRgbaToPng(48, 48, rgba48)

  // 7. favicon.ico e favicon-v35.ico
  console.log(' -> favicon.ico & favicon-v35.ico')
  const icoBuffer = createIcoFromPngs([
    { size: 16, png: png16 },
    { size: 32, png: png32 },
    { size: 48, png: png48 },
  ])
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer)
  fs.writeFileSync(path.join(publicDir, 'favicon-v35.ico'), icoBuffer)

  // 8. og-image.png (512x512)
  console.log(' -> og-image.png')
  fs.writeFileSync(path.join(publicDir, 'og-image.png'), png512)

  console.log('✓ Todos os ícones dedicados v35 foram gerados com sucesso!')
}

try {
  generateAllIcons()
} catch (err) {
  console.error('[generate-icons] Erro:', err)
  process.exit(1)
}

module.exports = { generateAllIcons }
