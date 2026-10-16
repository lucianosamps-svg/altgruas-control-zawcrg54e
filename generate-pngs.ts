import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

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

class Surface {
  width: number
  height: number
  buffer: Uint8Array

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.buffer = new Uint8Array(width * height * 4)
  }

  setPixel(x: number, y: number, r: number, g: number, b: number, a = 255) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return
    const idx = (y * this.width + x) * 4
    if (a === 255) {
      this.buffer[idx] = r
      this.buffer[idx + 1] = g
      this.buffer[idx + 2] = b
      this.buffer[idx + 3] = 255
    } else {
      const alpha = a / 255
      const bgAlpha = this.buffer[idx + 3] / 255
      const outAlpha = alpha + bgAlpha * (1 - alpha)
      if (outAlpha > 0) {
        this.buffer[idx] = Math.round(
          (r * alpha + this.buffer[idx] * bgAlpha * (1 - alpha)) / outAlpha,
        )
        this.buffer[idx + 1] = Math.round(
          (g * alpha + this.buffer[idx + 1] * bgAlpha * (1 - alpha)) / outAlpha,
        )
        this.buffer[idx + 2] = Math.round(
          (b * alpha + this.buffer[idx + 2] * bgAlpha * (1 - alpha)) / outAlpha,
        )
        this.buffer[idx + 3] = Math.round(outAlpha * 255)
      }
    }
  }

  fillRoundRect(
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    radius: number,
    r: number,
    g: number,
    b: number,
    a = 255,
  ) {
    const x0 = Math.max(0, Math.floor(rx))
    const y0 = Math.max(0, Math.floor(ry))
    const x1 = Math.min(this.width, Math.ceil(rx + rw))
    const y1 = Math.min(this.height, Math.ceil(ry + rh))
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        let inside = true
        if (x < rx + radius && y < ry + radius) {
          const dx = x - (rx + radius)
          const dy = y - (ry + radius)
          if (dx * dx + dy * dy > radius * radius) inside = false
        } else if (x >= rx + rw - radius && y < ry + radius) {
          const dx = x - (rx + rw - radius)
          const dy = y - (ry + radius)
          if (dx * dx + dy * dy > radius * radius) inside = false
        } else if (x < rx + radius && y >= ry + rh - radius) {
          const dx = x - (rx + radius)
          const dy = y - (ry + rh - radius)
          if (dx * dx + dy * dy > radius * radius) inside = false
        } else if (x >= rx + rw - radius && y >= ry + rh - radius) {
          const dx = x - (rx + rw - radius)
          const dy = y - (ry + rh - radius)
          if (dx * dx + dy * dy > radius * radius) inside = false
        }
        if (inside) {
          this.setPixel(x, y, r, g, b, a)
        }
      }
    }
  }

  fillCircle(cx: number, cy: number, radius: number, r: number, g: number, b: number, a = 255) {
    const x0 = Math.max(0, Math.floor(cx - radius))
    const y0 = Math.max(0, Math.floor(cy - radius))
    const x1 = Math.min(this.width, Math.ceil(cx + radius))
    const y1 = Math.min(this.height, Math.ceil(cy + radius))
    const r2 = radius * radius
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const dx = x - cx
        const dy = y - cy
        if (dx * dx + dy * dy <= r2) {
          this.setPixel(x, y, r, g, b, a)
        }
      }
    }
  }

  fillPolygon(points: Array<[number, number]>, r: number, g: number, b: number, a = 255) {
    if (points.length < 3) return
    let minX = this.width
    let maxX = 0
    let minY = this.height
    let maxY = 0
    for (const [px, py] of points) {
      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py
    }
    const y0 = Math.max(0, Math.floor(minY))
    const y1 = Math.min(this.height - 1, Math.ceil(maxY))

    for (let y = y0; y <= y1; y++) {
      const nodeX: number[] = []
      let j = points.length - 1
      for (let i = 0; i < points.length; i++) {
        const [xi, yi] = points[i]
        const [xj, yj] = points[j]
        if ((yi < y && yj >= y) || (yj < y && yi >= y)) {
          nodeX.push(xi + ((y - yi) / (yj - yi)) * (xj - xi))
        }
        j = i
      }
      nodeX.sort((a, b) => a - b)
      for (let k = 0; k < nodeX.length; k += 2) {
        if (nodeX[k] >= this.width) break
        if (nodeX[k + 1] > 0) {
          const startX = Math.max(0, Math.floor(nodeX[k]))
          const endX = Math.min(this.width - 1, Math.ceil(nodeX[k + 1]))
          for (let x = startX; x <= endX; x++) {
            this.setPixel(x, y, r, g, b, a)
          }
        }
      }
    }
  }

  drawLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeWidth: number,
    r: number,
    g: number,
    b: number,
    a = 255,
  ) {
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy)
    if (len === 0) return
    const half = strokeWidth / 2
    const nx = (-dy / len) * half
    const ny = (dx / len) * half

    const p1: [number, number] = [x1 + nx, y1 + ny]
    const p2: [number, number] = [x2 + nx, y2 + ny]
    const p3: [number, number] = [x2 - nx, y2 - ny]
    const p4: [number, number] = [x1 - nx, y1 - ny]
    this.fillPolygon([p1, p2, p3, p4], r, g, b, a)
  }
}

export function generateIconPng(size: number, isMaskable: boolean): Buffer {
  const surface = new Surface(size, size)

  // Gradient background
  for (let y = 0; y < size; y++) {
    const t = y / size
    const bgR = Math.round(15 * (1 - t) + 9 * t)
    const bgG = Math.round(76 * (1 - t) + 43 * t)
    const bgB = Math.round(92 * (1 - t) + 52 * t)
    for (let x = 0; x < size; x++) {
      if (!isMaskable) {
        const radius = size * 0.2
        let inside = true
        if (x < radius && y < radius) {
          if ((x - radius) ** 2 + (y - radius) ** 2 > radius ** 2) inside = false
        } else if (x >= size - radius && y < radius) {
          if ((x - (size - radius)) ** 2 + (y - radius) ** 2 > radius ** 2) inside = false
        } else if (x < radius && y >= size - radius) {
          if ((x - radius) ** 2 + (y - (size - radius)) ** 2 > radius ** 2) inside = false
        } else if (x >= size - radius && y >= size - radius) {
          if ((x - (size - radius)) ** 2 + (y - (size - radius)) ** 2 > radius ** 2) inside = false
        }
        if (inside) {
          surface.setPixel(x, y, bgR, bgG, bgB, 255)
        }
      } else {
        surface.setPixel(x, y, bgR, bgG, bgB, 255)
      }
    }
  }

  const scale = isMaskable ? (size / 512) * 0.74 : size / 512
  const offsetX = isMaskable ? size * 0.13 : 0
  const offsetY = isMaskable ? size * 0.11 : 0

  const S = (val: number) => val * scale
  const X = (val: number) => offsetX + S(val)
  const Y = (val: number) => offsetY + S(val)

  // Grid
  for (let g = 128; g <= 384; g += 128) {
    surface.drawLine(X(64), Y(g), X(448), Y(g), Math.max(1, S(1.5)), 255, 255, 255, 20)
    surface.drawLine(X(g), Y(64), X(g), Y(448), Math.max(1, S(1.5)), 255, 255, 255, 20)
  }

  // Foundation
  surface.fillRoundRect(X(180), Y(440), S(152), S(16), S(4), 255, 140, 66)
  surface.fillPolygon(
    [
      [X(196), Y(440)],
      [X(212), Y(400)],
      [X(300), Y(400)],
      [X(316), Y(440)],
    ],
    255,
    140,
    66,
    230,
  )

  // Mast
  surface.fillRoundRect(X(226), Y(160), S(10), S(240), S(3), 255, 255, 255)
  surface.fillRoundRect(X(276), Y(160), S(10), S(240), S(3), 255, 255, 255)

  // Truss
  const trussY = [
    [170, 210],
    [210, 250],
    [250, 290],
    [290, 330],
    [330, 370],
    [370, 400],
  ]
  const trussWidth = Math.max(2, S(5))
  for (const [yStart, yEnd] of trussY) {
    surface.drawLine(X(236), Y(yStart), X(276), Y(yEnd), trussWidth, 255, 255, 255)
    surface.drawLine(X(276), Y(yStart), X(236), Y(yEnd), trussWidth, 255, 255, 255)
  }

  // Cabin
  surface.fillRoundRect(X(210), Y(166), S(34), S(42), S(6), 255, 159, 90)
  surface.fillRoundRect(X(214), Y(172), S(16), S(20), S(3), 255, 255, 255)

  // Apex
  surface.fillPolygon(
    [
      [X(256), Y(86)],
      [X(242), Y(160)],
      [X(270), Y(160)],
    ],
    255,
    140,
    66,
  )

  // Jib
  surface.fillRoundRect(X(242), Y(152), S(194), S(12), S(3), 255, 140, 66)
  // Counter-jib
  surface.fillRoundRect(X(110), Y(152), S(134), S(12), S(3), 255, 140, 66)

  // Counterweights
  surface.fillRoundRect(X(114), Y(164), S(46), S(28), S(4), 226, 232, 240)
  surface.fillRoundRect(X(118), Y(167), S(38), S(22), S(2), 148, 163, 184)

  // Cables
  const cableWidth = Math.max(1.5, S(4))
  surface.drawLine(X(256), Y(88), X(416), Y(152), cableWidth, 255, 159, 90)
  surface.drawLine(X(256), Y(88), X(330), Y(152), Math.max(1, S(3)), 255, 159, 90)
  surface.drawLine(X(256), Y(88), X(136), Y(152), cableWidth, 255, 159, 90)

  // Trolley & hook
  surface.fillRoundRect(X(348), Y(162), S(28), S(14), S(3), 255, 255, 255)
  surface.drawLine(X(362), Y(176), X(362), Y(242), Math.max(1.5, S(3)), 255, 255, 255)
  surface.fillRoundRect(X(356), Y(242), S(12), S(16), S(4), 255, 140, 66)

  // Badge
  const badgeCX = X(406)
  const badgeCY = Y(406)
  const badgeR = S(40)
  surface.fillCircle(badgeCX, badgeCY, badgeR, 255, 140, 66)
  surface.fillCircle(badgeCX, badgeCY, badgeR * 0.86, 15, 76, 92)
  surface.fillPolygon(
    [
      [badgeCX, badgeCY - badgeR * 0.45],
      [badgeCX + badgeR * 0.4, badgeCY - badgeR * 0.3],
      [badgeCX + badgeR * 0.4, badgeCY + badgeR * 0.1],
      [badgeCX, badgeCY + badgeR * 0.55],
      [badgeCX - badgeR * 0.4, badgeCY + badgeR * 0.1],
      [badgeCX - badgeR * 0.4, badgeCY - badgeR * 0.3],
    ],
    255,
    140,
    66,
  )
  const checkWidth = Math.max(2, S(3.5))
  surface.drawLine(
    badgeCX - badgeR * 0.22,
    badgeCY - badgeR * 0.02,
    badgeCX - badgeR * 0.05,
    badgeCY + badgeR * 0.16,
    checkWidth,
    255,
    255,
    255,
  )
  surface.drawLine(
    badgeCX - badgeR * 0.05,
    badgeCY + badgeR * 0.16,
    badgeCX + badgeR * 0.24,
    badgeCY - badgeR * 0.18,
    checkWidth,
    255,
    255,
    255,
  )

  return encodeRgbaToPng(size, size, surface.buffer)
}

// Generate files if executed
const publicDir = path.resolve(__dirname, 'public')
if (fs.existsSync(publicDir)) {
  const icon192 = generateIconPng(192, false)
  fs.writeFileSync(path.join(publicDir, 'icon-192.png'), icon192)
  console.log('✓ icon-192.png created:', icon192.length)

  const icon512 = generateIconPng(512, false)
  fs.writeFileSync(path.join(publicDir, 'icon-512.png'), icon512)
  console.log('✓ icon-512.png created:', icon512.length)

  const iconMaskable512 = generateIconPng(512, true)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-512.png'), iconMaskable512)
  console.log('✓ icon-maskable-512.png created:', iconMaskable512.length)

  const iconMaskable192 = generateIconPng(192, true)
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-192.png'), iconMaskable192)
  console.log('✓ icon-maskable-192.png created:', iconMaskable192.length)

  const appleIcon = generateIconPng(180, false)
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), appleIcon)
  console.log('✓ apple-touch-icon.png created:', appleIcon.length)
}
