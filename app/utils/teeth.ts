import type { Surface } from '~/composables/useClinic'

export type Dentition = 'permanente' | 'temporal' | 'mixta'

const Q = (q: number, from: number, to: number) => {
  const out: number[] = []
  if (from > to) for (let i = from; i >= to; i--) out.push(q * 10 + i)
  else for (let i = from; i <= to; i++) out.push(q * 10 + i)
  return out
}
// Filas tal como se ven de frente al paciente (su derecha a la izquierda de la pantalla).
export function rows(d: Dentition) {
  const perm = { up: [...Q(1, 8, 1), ...Q(2, 1, 8)], down: [...Q(4, 8, 1), ...Q(3, 1, 8)] }
  const temp = { up: [...Q(5, 5, 1), ...Q(6, 1, 5)], down: [...Q(8, 5, 1), ...Q(7, 1, 5)] }
  if (d === 'permanente') return [perm.up, perm.down]
  if (d === 'temporal') return [temp.up, temp.down]
  return [perm.up, temp.up, temp.down, perm.down]
}
export const allTeeth = (d: Dentition) => rows(d).flat()

export const isUpper = (t: number) => [1, 2, 5, 6].includes(Math.floor(t / 10))
// En cuadrantes 1/4/5/8 la cara mesial queda a la derecha del dibujo.
export const mesialRight = (t: number) => [1, 4, 5, 8].includes(Math.floor(t / 10))
export const isAnterior = (t: number) => (t % 10) <= 3

const PERM = ['', 'Incisivo central', 'Incisivo lateral', 'Canino', 'Primer premolar', 'Segundo premolar', 'Primer molar', 'Segundo molar', 'Tercer molar']
const TEMP = ['', 'Incisivo central', 'Incisivo lateral', 'Canino', 'Primer molar', 'Segundo molar']
export function toothName(t: number) {
  const q = Math.floor(t / 10), i = t % 10
  const temporal = q >= 5
  const base = (temporal ? TEMP : PERM)[i] ?? ''
  const pos = `${isUpper(t) ? 'superior' : 'inferior'} ${[1, 4, 5, 8].includes(q) ? 'derecho' : 'izquierdo'}`
  return `${base} ${pos}${temporal ? ' (temporal)' : ''}`
}

export const SURFACE_LABEL: Record<Surface, string> = {
  V: 'Vestibular', D: 'Distal', M: 'Mesial', I: 'Oclusal / Incisal', L: 'Lingual / Palatino',
}
export const surfacesText = (s: Surface[]) => (s.length ? s.join(', ') : 'Pieza completa')
