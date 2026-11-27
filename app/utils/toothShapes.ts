// Formas de diente vistas desde oclusal, en coordenadas locales centradas en (0,0).
// Eje x = ancho mesio-distal, eje y = vestíbulo-lingual.
export type ToothType = 'incisivo' | 'canino' | 'premolar' | 'molar'

export const toothType = (t: number): ToothType => {
  const q = Math.floor(t / 10), i = t % 10
  if (i <= 2) return 'incisivo'
  if (i === 3) return 'canino'
  if (q >= 5) return 'molar'
  return i <= 5 ? 'premolar' : 'molar'
}

// Ancho y profundidad relativos (px en el dibujo de la arcada)
export function toothSize(t: number, upper: boolean) {
  const q = Math.floor(t / 10), i = t % 10
  if (q >= 5) return ([[0, 0], [17, 12], [14, 11], [16, 14], [21, 19], [24, 22]][i] ?? [18, 16]) as [number, number]
  const up = [[0, 0], [27, 16], [21, 15], [22, 21], [21, 22], [20, 22], [30, 30], [28, 28], [25, 26]]
  const lo = [[0, 0], [16, 13], [17, 14], [20, 19], [21, 21], [21, 21], [32, 29], [29, 28], [26, 26]]
  return ((upper ? up : lo)[i] ?? [22, 22]) as [number, number]
}

// Contorno exterior del diente
export function outline(type: ToothType, w: number, h: number) {
  const x = w / 2, y = h / 2
  switch (type) {
    case 'incisivo': // borde incisal fino y curvo
      return `M ${-x} ${-y * 0.15} Q ${-x * 0.9} ${-y} 0 ${-y} Q ${x * 0.9} ${-y} ${x} ${-y * 0.15} Q ${x * 0.7} ${y} 0 ${y} Q ${-x * 0.7} ${y} ${-x} ${-y * 0.15} Z`
    case 'canino': // en forma de rombo redondeado
      return `M ${-x} 0 Q ${-x * 0.8} ${-y * 0.9} 0 ${-y} Q ${x * 0.8} ${-y * 0.9} ${x} 0 Q ${x * 0.75} ${y * 0.95} 0 ${y} Q ${-x * 0.75} ${y * 0.95} ${-x} 0 Z`
    case 'premolar':
      return `M ${-x} 0 C ${-x} ${-y * 1.1} ${x} ${-y * 1.1} ${x} 0 C ${x} ${y * 1.1} ${-x} ${y * 1.1} ${-x} 0 Z`
    default: { // molar: cuadrado muy redondeado
      const r = Math.min(w, h) * 0.32
      return `M ${-x + r} ${-y} H ${x - r} Q ${x} ${-y} ${x} ${-y + r} V ${y - r} Q ${x} ${y} ${x - r} ${y} H ${-x + r} Q ${-x} ${y} ${-x} ${y - r} V ${-y + r} Q ${-x} ${-y} ${-x + r} ${-y} Z`
    }
  }
}

// Surcos de la cara oclusal
export function fissures(type: ToothType, w: number, h: number) {
  const x = w / 2, y = h / 2
  switch (type) {
    case 'incisivo': return `M ${-x * 0.55} ${-y * 0.2} Q 0 ${-y * 0.45} ${x * 0.55} ${-y * 0.2}`
    case 'canino': return `M 0 ${-y * 0.55} L 0 ${y * 0.25} M ${-x * 0.45} ${y * 0.05} L 0 ${y * 0.25} L ${x * 0.45} ${y * 0.05}`
    case 'premolar': return `M ${-x * 0.55} 0 Q 0 ${-y * 0.15} ${x * 0.55} 0 M ${-x * 0.2} ${-y * 0.45} L 0 0 L ${x * 0.15} ${y * 0.45}`
    default: return `M ${-x * 0.6} ${-y * 0.05} Q 0 ${y * 0.12} ${x * 0.6} ${-y * 0.05} M ${-x * 0.05} ${-y * 0.62} Q ${x * 0.12} 0 ${-x * 0.05} ${y * 0.62} M ${-x * 0.6} ${-y * 0.05} L ${-x * 0.72} ${-y * 0.4} M ${x * 0.6} ${-y * 0.05} L ${x * 0.72} ${y * 0.35}`
  }
}
