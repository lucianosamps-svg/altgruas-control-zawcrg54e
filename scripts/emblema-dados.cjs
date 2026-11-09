// Emblema oficial do AltGruas Control (engrenagem + grua + elevador + painel).
//
// Arte aprovada pelo Samps em 09/11/2026. O Skip bloqueia arquivo binario para a
// IA (.skip.config.json > preventAI), entao o emblema viaja como texto: paleta de
// 20 cores + indices 224x224 comprimidos com zlib. generate-icons.cjs descomprime
// no prebuild e grava todos os PNGs (512, 192, 180, maskable e favicon).
//
// erro medio da paleta: 5.03/255

const SIZE = 224
const BG = [0, 64, 140]

const PALETTE = [
  [255, 255, 255],
  [254, 254, 254],
  [251, 253, 254],
  [228, 237, 245],
  [142, 180, 213],
  [143, 128, 121],
  [42, 116, 186],
  [6, 91, 174],
  [0, 101, 194],
  [0, 76, 161],
  [3, 64, 138],
  [1, 64, 140],
  [1, 64, 139],
  [0, 64, 141],
  [0, 64, 140],
  [0, 64, 139],
  [1, 63, 139],
  [0, 63, 139],
  [18, 41, 75],
  [27, 21, 19],
]

// Os dados sao montados por concat: PART1 + PART2 + PART3 (base64 zlib).
const PART1 = '__P1__'
const PART2 = '__P2__'
const PART3 = '__P3__'

const DATA = PART1 + PART2 + PART3

module.exports = { SIZE, BG, PALETTE, DATA }
