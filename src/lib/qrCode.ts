/**
 * Gerador de QR Code puramente local e autocontido (SVG).
 * Implementa codificação QR Code ISO/IEC 18004 (versões 1 a 4, Byte Mode, Error Correction Level L ou M).
 * Não depende de serviços externos, garantindo privacidade e funcionamento offline.
 */

// Tabela de logaritmos e exponenciais no corpo de Galois GF(256) com polinômio primitivo 0x11d
const EXP_TABLE = new Uint8Array(512)
const LOG_TABLE = new Uint8Array(256)

;(() => {
  let val = 1
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = val
    EXP_TABLE[i + 255] = val
    LOG_TABLE[val] = i
    val = (val << 1) ^ (val & 0x80 ? 0x11d : 0)
  }
  LOG_TABLE[0] = 0
})()

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return EXP_TABLE[LOG_TABLE[a] + LOG_TABLE[b]]
}

function polyMultiply(p1: number[], p2: number[]): number[] {
  const result = new Array(p1.length + p2.length - 1).fill(0)
  for (let i = 0; i < p1.length; i++) {
    for (let j = 0; j < p2.length; j++) {
      result[i + j] ^= gfMul(p1[i], p2[j])
    }
  }
  return result
}

function getGeneratorPoly(ecCount: number): number[] {
  let poly = [1]
  for (let i = 0; i < ecCount; i++) {
    poly = polyMultiply(poly, [1, EXP_TABLE[i]])
  }
  return poly
}

function calculateRS(data: number[], ecCount: number): number[] {
  const gen = getGeneratorPoly(ecCount)
  const remainder = [...data, ...new Array(ecCount).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const factor = remainder[i]
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        remainder[i + j] ^= gfMul(gen[j], factor)
      }
    }
  }
  return remainder.slice(data.length)
}

// Configurações para tamanhos suportados (Versões 1 a 6)
interface QRVersionConfig {
  version: number
  totalCodewords: number
  ecCodewords: number
  dataCodewords: number
  alignmentPatterns: number[]
}

const QR_CONFIGS: QRVersionConfig[] = [
  { version: 1, totalCodewords: 26, ecCodewords: 7, dataCodewords: 19, alignmentPatterns: [] },
  {
    version: 2,
    totalCodewords: 44,
    ecCodewords: 10,
    dataCodewords: 34,
    alignmentPatterns: [6, 18],
  },
  {
    version: 3,
    totalCodewords: 70,
    ecCodewords: 15,
    dataCodewords: 55,
    alignmentPatterns: [6, 22],
  },
  {
    version: 4,
    totalCodewords: 100,
    ecCodewords: 20,
    dataCodewords: 80,
    alignmentPatterns: [6, 26],
  },
  {
    version: 5,
    totalCodewords: 134,
    ecCodewords: 26,
    dataCodewords: 108,
    alignmentPatterns: [6, 30],
  },
  {
    version: 6,
    totalCodewords: 172,
    ecCodewords: 36,
    dataCodewords: 136,
    alignmentPatterns: [6, 34],
  },
]

function chooseVersion(byteLength: number): QRVersionConfig {
  for (const cfg of QR_CONFIGS) {
    // Modo Byte: 4 bits modo + 8 bits contagem de caracteres + bytes * 8 + 4 bits terminator
    const neededCodewords = Math.ceil((4 + 8 + byteLength * 8 + 4) / 8)
    if (neededCodewords <= cfg.dataCodewords) {
      return cfg
    }
  }
  return QR_CONFIGS[QR_CONFIGS.length - 1]
}

function encodeData(text: string, cfg: QRVersionConfig): number[] {
  const utf8 = new TextEncoder().encode(text)
  const bits: number[] = []

  const pushBits = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) {
      bits.push((value >> i) & 1)
    }
  }

  // 1. Modo 0100 (Byte mode)
  pushBits(0b0100, 4)
  // 2. Tamanho dos dados (8 bits para versões 1 a 9 em byte mode)
  pushBits(utf8.length, 8)
  // 3. Bytes
  for (let i = 0; i < utf8.length; i++) {
    pushBits(utf8[i], 8)
  }
  // 4. Terminador (até 4 bits 0)
  const maxBits = cfg.dataCodewords * 8
  const termLen = Math.min(4, maxBits - bits.length)
  pushBits(0, termLen)

  // 5. Alinhamento para múltiplo de 8
  while (bits.length % 8 !== 0) {
    bits.push(0)
  }

  // 6. Padding de preenchimento (0xEC, 0x11)
  const padBytes = [0xec, 0x11]
  let padIdx = 0
  while (bits.length < maxBits) {
    pushBits(padBytes[padIdx % 2], 8)
    padIdx++
  }

  // Converte bits para array de bytes
  const bytes: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let byteVal = 0
    for (let b = 0; b < 8; b++) {
      byteVal = (byteVal << 1) | bits[i + b]
    }
    bytes.push(byteVal)
  }

  return bytes
}

// Retorna uma matriz booleana com os módulos do QR Code
export function generateQRMatrix(text: string): boolean[][] {
  const cfg = chooseVersion(new TextEncoder().encode(text).length)
  const size = cfg.version * 4 + 17
  const matrix: (boolean | null)[][] = Array.from({ length: size }, () =>
    new Array(size).fill(null),
  )
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false))

  const markFunc = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      matrix[r][c] = val
      isFunction[r][c] = true
    }
  }

  // 1. Finder patterns (3 cantos)
  const addFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const nr = row + r
        const nc = col + c
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          if (r >= 0 && r <= 6 && c >= 0 && c <= 6) {
            const isBorder = r === 0 || r === 6 || c === 0 || c === 6
            const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
            markFunc(nr, nc, isBorder || isCenter)
          } else {
            // Separador branco
            markFunc(nr, nc, false)
          }
        }
      }
    }
  }

  addFinder(0, 0)
  addFinder(0, size - 7)
  addFinder(size - 7, 0)

  // 2. Alignment patterns para versão >= 2
  if (cfg.alignmentPatterns.length > 0) {
    const coords = cfg.alignmentPatterns
    for (const r of coords) {
      for (const c of coords) {
        // Ignora cantos dos Finders
        if (
          (r === coords[0] && c === coords[0]) ||
          (r === coords[0] && c === coords[coords.length - 1]) ||
          (r === coords[coords.length - 1] && c === coords[0])
        ) {
          continue
        }
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const nr = r + dr
            const nc = c + dc
            const isOuter = Math.abs(dr) === 2 || Math.abs(dc) === 2
            const isCenter = dr === 0 && dc === 0
            markFunc(nr, nc, isOuter || isCenter)
          }
        }
      }
    }
  }

  // 3. Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunction[6][i]) markFunc(6, i, i % 2 === 0)
    if (!isFunction[i][6]) markFunc(i, 6, i % 2 === 0)
  }

  // 4. Dark module
  markFunc(size - 8, 8, true)

  // 5. Reservar áreas de informação de formato
  for (let i = 0; i < 9; i++) {
    if (!isFunction[8]![i]) isFunction[8]![i] = true
    if (!isFunction[i]![8]) isFunction[i]![8] = true
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunction[8]![size - 1 - i]) isFunction[8]![size - 1 - i] = true
    const rowIdx = size - 1 - i
    const row = isFunction[rowIdx]
    if (row && !row[8]) {
      row[8] = true
    }
  }

  // 6. Dados e Error Correction
  const dataBytes = encodeData(text, cfg)
  const ecBytes = calculateRS(dataBytes, cfg.ecCodewords)
  const allCodewords = [...dataBytes, ...ecBytes]

  const bits: number[] = []
  for (const b of allCodewords) {
    for (let i = 7; i >= 0; i--) {
      bits.push((b >> i) & 1)
    }
  }

  // 7. Preencher matriz de dados
  let bitIndex = 0
  let upward = true
  for (let rightCol = size - 1; rightCol > 0; rightCol -= 2) {
    if (rightCol === 6) rightCol-- // Pula coluna de timing
    const cols = [rightCol, rightCol - 1]
    const rowRange = upward
      ? Array.from({ length: size }, (_, i) => size - 1 - i)
      : Array.from({ length: size }, (_, i) => i)

    for (const row of rowRange) {
      for (const col of cols) {
        if (!isFunction[row][col]) {
          const bitVal = bitIndex < bits.length ? bits[bitIndex++] : 0
          // Aplicamos máscara 0: (row + col) % 2 === 0
          const mask = (row + col) % 2 === 0
          matrix[row][col] = (bitVal === 1) !== mask
        }
      }
    }
    upward = !upward
  }

  // 8. Informação de Formato para Nível L + Máscara 0: bits 111011111000100
  // (Formato 15 bits: Error Correction L = 01, Mask 0 = 000, BCH = 111011111000100 com mask XOR 101010000010010)
  // Valor pré-calculado padrão QR para (L, mask 0): 0b111011111000100 ^ 0b101010000010010 = 0b010001111010110
  const formatBits = [0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0]

  // Linha 8 / Coluna 8
  const formatCoordsTopLeft = [
    [8, 0],
    [8, 1],
    [8, 2],
    [8, 3],
    [8, 4],
    [8, 5],
    [8, 7],
    [8, 8],
    [7, 8],
    [5, 8],
    [4, 8],
    [3, 8],
    [2, 8],
    [1, 8],
    [0, 8],
  ]
  for (let i = 0; i < 15; i++) {
    const [r, c] = formatCoordsTopLeft[i]
    matrix[r][c] = formatBits[i] === 1
  }

  // Cantos opostos
  for (let i = 0; i < 7; i++) {
    matrix[size - 1 - i][8] = formatBits[i] === 1
  }
  for (let i = 0; i < 8; i++) {
    matrix[8][size - 8 + i] = formatBits[7 + i] === 1
  }

  // Converte null para false por garantia
  return matrix.map((row) => row.map((cell) => Boolean(cell)))
}
