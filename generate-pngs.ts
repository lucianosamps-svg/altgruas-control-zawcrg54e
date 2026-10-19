import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

interface DecodedPng {
  width: number
  height: number
  rgba: Uint8Array
}

export function decodePng(buf: Buffer): DecodedPng {
  // Check PNG signature
  if (
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47 ||
    buf[4] !== 0x0d ||
    buf[5] !== 0x0a ||
    buf[6] !== 0x1a ||
    buf[7] !== 0x0a
  ) {
    throw new Error('Not a valid PNG file')
  }

  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  const idatChunks: Buffer[] = []

  while (offset < buf.length) {
    const chunkLen = buf.readUInt32BE(offset)
    const chunkType = buf.toString('ascii', offset + 4, offset + 8)
    const chunkData = buf.subarray(offset + 8, offset + 8 + chunkLen)
    offset += 8 + chunkLen + 4 // +4 for CRC

    if (chunkType === 'IHDR') {
      width = chunkData.readUInt32BE(0)
      height = chunkData.readUInt32BE(4)
      bitDepth = chunkData[8]
      colorType = chunkData[9]
    } else if (chunkType === 'IDAT') {
      idatChunks.push(chunkData)
    } else if (chunkType === 'IEND') {
      break
    }
  }

  if (bitDepth !== 8) {
    throw new Error(`Unsupported bit depth: ${bitDepth}`)
  }
  if (colorType !== 6 && colorType !== 2) {
    throw new Error(`Unsupported color type: ${colorType} (only RGB=2 and RGBA=6 supported)`)
  }

  const compressedData = Buffer.concat(idatChunks)
  const decompressed = zlib.inflateSync(compressedData)

  const bytesPerPixel = colorType === 6 ? 4 : 3
  const rowStride = width * bytesPerPixel
  const rgba = new Uint8Array(width * height * 4)

  function paethPredictor(a: number, b: number, c: number): number {
    const p = a + b - c
    const pa = Math.abs(p - a)
    const pb = Math.abs(p - b)
    const pc = Math.abs(p - c)
    if (pa <= pb && pa <= pc) return a
    if (pb <= pc) return b
    return c
  }

  const rawRow = new Uint8Array(rowStride)
  const prevRow = new Uint8Array(rowStride)

  let inOffset = 0
  for (let y = 0; y < height; y++) {
    const filterType = decompressed[inOffset++]
    for (let x = 0; x < rowStride; x++) {
      const cur = decompressed[inOffset++]
      const left = x >= bytesPerPixel ? rawRow[x - bytesPerPixel] : 0
      const above = prevRow[x]
      const aboveLeft = x >= bytesPerPixel ? prevRow[x - bytesPerPixel] : 0

      let val = 0
      if (filterType === 0) {
        val = cur
      } else if (filterType === 1) {
        val = (cur + left) & 0xff
      } else if (filterType === 2) {
        val = (cur + above) & 0xff
      } else if (filterType === 3) {
        val = (cur + Math.floor((left + above) / 2)) & 0xff
      } else if (filterType === 4) {
        val = (cur + paethPredictor(left, above, aboveLeft)) & 0xff
      } else {
        throw new Error(`Unknown PNG filter type: ${filterType}`)
      }
      rawRow[x] = val
    }

    // Copy to RGBA
    const outRowOffset = y * width * 4
    if (colorType === 6) {
      for (let i = 0; i < width; i++) {
        const inI = i * 4
        const outI = outRowOffset + i * 4
        rgba[outI] = rawRow[inI]
        rgba[outI + 1] = rawRow[inI + 1]
        rgba[outI + 2] = rawRow[inI + 2]
        rgba[outI + 3] = rawRow[inI + 3]
      }
    } else {
      // RGB
      for (let i = 0; i < width; i++) {
        const inI = i * 3
        const outI = outRowOffset + i * 4
        rgba[outI] = rawRow[inI]
        rgba[outI + 1] = rawRow[inI + 1]
        rgba[outI + 2] = rawRow[inI + 2]
        rgba[outI + 3] = 255
      }
    }

    prevRow.set(rawRow)
  }

  return { width, height, rgba }
}

// Resampling using high quality area-averaging / box-filtering
export function resizeRgba(
  srcRgba: Uint8Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): Uint8Array {
  const dst = new Uint8Array(dstW * dstH * 4)
  const xRatio = srcW / dstW
  const yRatio = srcH / dstH

  for (let dy = 0; dy < dstH; dy++) {
    const srcY0 = dy * yRatio
    const srcY1 = (dy + 1) * yRatio

    for (let dx = 0; dx < dstW; dx++) {
      const srcX0 = dx * xRatio
      const srcX1 = (dx + 1) * xRatio

      let rSum = 0
      let gSum = 0
      let bSum = 0
      let aSum = 0
      let weightSum = 0

      const yStart = Math.max(0, Math.floor(srcY0))
      const yEnd = Math.min(srcH - 1, Math.floor(srcY1))
      const xStart = Math.max(0, Math.floor(srcX0))
      const xEnd = Math.min(srcW - 1, Math.floor(srcX1))

      for (let sy = yStart; sy <= yEnd; sy++) {
        const yWeight = Math.min(sy + 1, srcY1) - Math.max(sy, srcY0)
        if (yWeight <= 0) continue

        for (let sx = xStart; sx <= xEnd; sx++) {
          const xWeight = Math.min(sx + 1, srcX1) - Math.max(sx, srcX0)
          if (xWeight <= 0) continue

          const weight = xWeight * yWeight
          const idx = (sy * srcW + sx) * 4
          const a = srcRgba[idx + 3] / 255

          rSum += srcRgba[idx] * a * weight
          gSum += srcRgba[idx + 1] * a * weight
          bSum += srcRgba[idx + 2] * a * weight
          aSum += srcRgba[idx + 3] * weight
          weightSum += weight
        }
      }

      const dstIdx = (dy * dstW + dx) * 4
      if (weightSum > 0 && aSum > 0) {
        const totalA = aSum / weightSum
        const alphaNorm = totalA / 255
        dst[dstIdx] = Math.round(rSum / (weightSum * alphaNorm))
        dst[dstIdx + 1] = Math.round(gSum / (weightSum * alphaNorm))
        dst[dstIdx + 2] = Math.round(bSum / (weightSum * alphaNorm))
        dst[dstIdx + 3] = Math.round(totalA)
      } else {
        dst[dstIdx] = 0
        dst[dstIdx + 1] = 0
        dst[dstIdx + 2] = 0
        dst[dstIdx + 3] = 0
      }
    }
  }

  return dst
}

// Letterbox/Pillarbox composite maintaining aspect ratio onto a square canvas
export function fitRgbaToSquare(
  srcRgba: Uint8Array,
  srcW: number,
  srcH: number,
  dstSize: number,
  contentScale: number = 0.9,
  bgColor: [number, number, number] = [0, 43, 73], // #002B49
): Uint8Array {
  const dst = new Uint8Array(dstSize * dstSize * 4)

  // Preenche todo o fundo com a cor base oficial AltGruas (#002B49)
  for (let i = 0; i < dstSize * dstSize; i++) {
    const idx = i * 4
    dst[idx] = bgColor[0]
    dst[idx + 1] = bgColor[1]
    dst[idx + 2] = bgColor[2]
    dst[idx + 3] = 255
  }

  // Calcula escala mantendo proporção original do asset
  const maxContentDim = Math.round(dstSize * contentScale)
  const scale = Math.min(maxContentDim / srcW, maxContentDim / srcH)
  const renderW = Math.max(1, Math.round(srcW * scale))
  const renderH = Math.max(1, Math.round(srcH * scale))

  const scaled = resizeRgba(srcRgba, srcW, srcH, renderW, renderH)

  const offsetX = Math.round((dstSize - renderW) / 2)
  const offsetY = Math.round((dstSize - renderH) / 2)

  // Composite na tela quadrada
  for (let y = 0; y < renderH; y++) {
    const dy = offsetY + y
    if (dy < 0 || dy >= dstSize) continue
    for (let x = 0; x < renderW; x++) {
      const dx = offsetX + x
      if (dx < 0 || dx >= dstSize) continue

      const sIdx = (y * renderW + x) * 4
      const dIdx = (dy * dstSize + dx) * 4
      const alpha = scaled[sIdx + 3] / 255

      if (alpha === 1) {
        dst[dIdx] = scaled[sIdx]
        dst[dIdx + 1] = scaled[sIdx + 1]
        dst[dIdx + 2] = scaled[sIdx + 2]
        dst[dIdx + 3] = 255
      } else if (alpha > 0) {
        const bgA = dst[dIdx + 3] / 255
        const outA = alpha + bgA * (1 - alpha)
        dst[dIdx] = Math.round((scaled[sIdx] * alpha + dst[dIdx] * bgA * (1 - alpha)) / outA)
        dst[dIdx + 1] = Math.round(
          (scaled[sIdx + 1] * alpha + dst[dIdx + 1] * bgA * (1 - alpha)) / outA,
        )
        dst[dIdx + 2] = Math.round(
          (scaled[sIdx + 2] * alpha + dst[dIdx + 2] * bgA * (1 - alpha)) / outA,
        )
        dst[dIdx + 3] = Math.round(outA * 255)
      }
    }
  }

  return dst
}

// Encode PNG chunks
const crcTable = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    if (c & 1) c = 0xedb88320 ^ (c >>> 1)
    else c = c >>> 1
  }
  crcTable[n] = c >>> 0
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function makeChunk(type: string, data: Buffer): Buffer {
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

export function encodeRgbaToPng(width: number, height: number, rgba: Uint8Array): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8 // bit depth
  ihdrData[9] = 6 // color type 6: RGBA
  ihdrData[10] = 0 // compression method
  ihdrData[11] = 0 // filter method
  ihdrData[12] = 0 // interlace method
  const ihdr = makeChunk('IHDR', ihdrData)

  const rowStride = width * 4
  const filtered = Buffer.alloc(height * (rowStride + 1))
  for (let y = 0; y < height; y++) {
    const outOffset = y * (rowStride + 1)
    filtered[outOffset] = 0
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

// Build standard multi-resolution ICO file from PNG buffers (16x16, 32x32, 48x48)
export function createIcoFromPngs(pngBuffers: Array<{ size: number; png: Buffer }>): Buffer {
  const count = pngBuffers.length
  const headerSize = 6
  const dirEntrySize = 16
  let offset = headerSize + count * dirEntrySize

  const header = Buffer.alloc(headerSize)
  header.writeUInt16LE(0, 0) // Reserved
  header.writeUInt16LE(1, 2) // Type 1 = ICO
  header.writeUInt16LE(count, 4) // Number of images

  const entries: Buffer[] = []
  const dataList: Buffer[] = []

  for (const item of pngBuffers) {
    const entry = Buffer.alloc(dirEntrySize)
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 0) // width
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 1) // height
    entry.writeUInt8(0, 2) // color count
    entry.writeUInt8(0, 3) // reserved
    entry.writeUInt16LE(1, 4) // color planes
    entry.writeUInt16LE(32, 6) // bits per pixel
    entry.writeUInt32LE(item.png.length, 8) // image data size
    entry.writeUInt32LE(offset, 12) // offset of image data

    entries.push(entry)
    dataList.push(item.png)
    offset += item.png.length
  }

  return Buffer.concat([header, ...entries, ...dataList])
}

export function generateAllIcons() {
  const sourceAssetPath = path.resolve(__dirname, 'src/assets/imagemgerada1792255941688-6ee2c.png')
  if (!fs.existsSync(sourceAssetPath)) {
    throw new Error(`Asset not found: ${sourceAssetPath}`)
  }

  const sourceBuf = fs.readFileSync(sourceAssetPath)
  console.log('Decoding source asset PNG...')
  const decoded = decodePng(sourceBuf)
  console.log(`Decoded source: ${decoded.width}x${decoded.height}`)

  // Sample corner color to use as background if needed
  const cR = decoded.rgba[0]
  const cG = decoded.rgba[1]
  const cB = decoded.rgba[2]
  console.log(`Corner color: rgb(${cR}, ${cG}, ${cB})`)

  // Detect center-ish background color
  const sampleX = Math.round(decoded.width * 0.1)
  const sampleY = Math.round(decoded.height * 0.1)
  const bgIdx = (sampleY * decoded.width + sampleX) * 4
  const bgR = decoded.rgba[bgIdx]
  const bgG = decoded.rgba[bgIdx + 1]
  const bgB = decoded.rgba[bgIdx + 2]
  console.log(`Background color around (10%, 10%): rgb(${bgR}, ${bgG}, ${bgB})`)
  const bgColor: [number, number, number] = [bgR, bgG, bgB]

  const publicDir = path.resolve(__dirname, 'public')
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true })
  }

  // Cores institucionais AltGruas:
  // Se a imagem tiver fundo próprio no canto/borda, podemos usar a amostragem ou o azul #002B49
  const brandDarkBlue: [number, number, number] = [0, 43, 73] // #002B49
  const effectiveBgColor: [number, number, number] =
    bgR > 0 || bgG > 0 || bgB > 0 ? [bgR, bgG, bgB] : brandDarkBlue

  // 1. icon-512.png e icon-512-v34.png (512x512) - purpose: any
  console.log('Generating icon-512.png...')
  const rgba512 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    512,
    0.88,
    effectiveBgColor,
  )
  const png512 = encodeRgbaToPng(512, 512, rgba512)
  fs.writeFileSync(path.join(publicDir, 'icon-512.png'), png512)
  fs.writeFileSync(path.join(publicDir, 'icon-512-v34.png'), png512)

  // 2. icon-192.png e icon-192-v34.png (192x192) - purpose: any
  console.log('Generating icon-192.png...')
  const rgba192 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    192,
    0.88,
    effectiveBgColor,
  )
  const png192 = encodeRgbaToPng(192, 192, rgba192)
  fs.writeFileSync(path.join(publicDir, 'icon-192.png'), png192)
  fs.writeFileSync(path.join(publicDir, 'icon-192-v34.png'), png192)

  // 3. apple-touch-icon.png e apple-touch-icon-v34.png (180x180)
  console.log('Generating apple-touch-icon.png (180x180)...')
  const rgba180 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    180,
    0.88,
    effectiveBgColor,
  )
  const png180 = encodeRgbaToPng(180, 180, rgba180)
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), png180)
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon-v34.png'), png180)

  // 4. icon-maskable-512.png e icon-maskable-512-v34.png (512x512 with safe zone ~70%)
  console.log('Generating icon-maskable-512.png...')
  const rgbaMaskable512 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    512,
    0.7,
    effectiveBgColor,
  )
  const pngMaskable512 = encodeRgbaToPng(512, 512, rgbaMaskable512)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-512.png'), pngMaskable512)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-512-v34.png'), pngMaskable512)

  // 5. icon-maskable-192.png e icon-maskable-192-v34.png (192x192 with safe zone ~70%)
  console.log('Generating icon-maskable-192.png...')
  const rgbaMaskable192 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    192,
    0.7,
    effectiveBgColor,
  )
  const pngMaskable192 = encodeRgbaToPng(192, 192, rgbaMaskable192)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-192.png'), pngMaskable192)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-192-v34.png'), pngMaskable192)

  // 6. favicon-32x32.png, favicon-16x16.png e versões v34
  console.log('Generating favicon-32x32 and 16x16...')
  const rgba32 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    32,
    0.9,
    effectiveBgColor,
  )
  const png32 = encodeRgbaToPng(32, 32, rgba32)
  fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), png32)
  fs.writeFileSync(path.join(publicDir, 'favicon-32x32-v34.png'), png32)

  const rgba16 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    16,
    0.9,
    effectiveBgColor,
  )
  const png16 = encodeRgbaToPng(16, 16, rgba16)
  fs.writeFileSync(path.join(publicDir, 'favicon-16x16.png'), png16)
  fs.writeFileSync(path.join(publicDir, 'favicon-16x16-v34.png'), png16)

  const rgba48 = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    48,
    0.9,
    effectiveBgColor,
  )
  const png48 = encodeRgbaToPng(48, 48, rgba48)

  // 7. favicon.ico e favicon-v34.ico
  console.log('Generating favicon.ico...')
  const icoBuffer = createIcoFromPngs([
    { size: 16, png: png16 },
    { size: 32, png: png32 },
    { size: 48, png: png48 },
  ])
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer)
  fs.writeFileSync(path.join(publicDir, 'favicon-v34.ico'), icoBuffer)

  // 8. og-image.png (se desejado manter harmônico)
  console.log('Updating og-image.png...')
  const rgbaOg = fitRgbaToSquare(
    decoded.rgba,
    decoded.width,
    decoded.height,
    512,
    0.85,
    effectiveBgColor,
  )
  const pngOg = encodeRgbaToPng(512, 512, rgbaOg)
  fs.writeFileSync(path.join(publicDir, 'og-image.png'), pngOg)

  console.log('✓ Todos os ícones foram gerados com sucesso a partir da arte enviada!')
}

// Se executado diretamente
try {
  generateAllIcons()
} catch (err) {
  console.error('Erro gerando ícones:', err)
}
