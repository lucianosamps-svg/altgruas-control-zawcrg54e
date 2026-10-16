import React, { useId } from 'react'
import { generateQRMatrix } from '@/lib/qrCode'

interface QRCodeSVGProps {
  value: string
  size?: number
  className?: string
  fgColor?: string
  bgColor?: string
  includeMargin?: boolean
}

export const QRCodeSVG: React.FC<QRCodeSVGProps> = ({
  value,
  size = 200,
  className = '',
  fgColor = '#0F4C5C',
  bgColor = '#FFFFFF',
  includeMargin = true,
}) => {
  const clipId = useId()
  const matrix = React.useMemo(() => {
    try {
      return generateQRMatrix(value)
    } catch (e) {
      console.error('Erro ao gerar matriz de QR Code:', e)
      return []
    }
  }, [value])

  if (!matrix.length) {
    return (
      <div
        className="flex items-center justify-center bg-slate-100 text-slate-400 text-xs rounded"
        style={{ width: size, height: size }}
      >
        Erro QR
      </div>
    )
  }

  const margin = includeMargin ? 4 : 0
  const matrixSize = matrix.length
  const totalSize = matrixSize + margin * 2

  // Cria um SVG path combinando todos os módulos pretos para máxima eficiência
  let path = ''
  for (let r = 0; r < matrixSize; r++) {
    for (let c = 0; c < matrixSize; c++) {
      if (matrix[r][c]) {
        const x = c + margin
        const y = r + margin
        path += `M${x},${y}h1v1h-1z `
      }
    }
  }

  return (
    <svg
      role="img"
      aria-label={`Código QR para ${value}`}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${totalSize} ${totalSize}`}
      width={size}
      height={size}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect width={totalSize} height={totalSize} fill={bgColor} />
      <path d={path} fill={fgColor} />
    </svg>
  )
}
