<script setup lang="ts">
// Vista anatómica: arcada superior e inferior con encía, paladar/lengua y dientes dibujados.
import type { Surface, ToothRecord } from '~/composables/useClinic'
import { FINDINGS } from '~/composables/useClinic'
import { rows, type Dentition } from '~/utils/teeth'
import { fissures, outline, toothSize, toothType } from '~/utils/toothShapes'

const props = defineProps<{ dentition: Dentition; records: ToothRecord[]; selected: number; picked: Surface[] }>()
const emit = defineEmits<{ select: [t: number]; surface: [t: number, s: Surface] }>()

const W = 520, H = 420, CX = 260
const TMAX = (100 * Math.PI) / 180

interface Placed { t: number; x: number; y: number; rot: number; w: number; h: number; lx: number; ly: number; outer: number; mesial: number }

// Puntos a lo largo del arco (θ = 0 en la línea media)
function ellipse(rx: number, ry: number, cy: number, upper: boolean) {
  const N = 600, pts: { th: number; s: number }[] = []
  let s = 0, px = 0, py = 0
  for (let i = 0; i <= N; i++) {
    const th = (TMAX * i) / N
    const x = rx * Math.sin(th), y = ry * Math.cos(th)
    if (i) s += Math.hypot(x - px, y - py)
    pts.push({ th, s }); px = x; py = y
  }
  const thAt = (len: number) => {
    const k = pts.findIndex(p => p.s >= len)
    return k < 0 ? TMAX : pts[k]!.th
  }
  const pos = (th: number, side: -1 | 1, grow = 0) => ({
    x: CX + side * (rx + grow) * Math.sin(th),
    y: upper ? cy - (ry + grow) * Math.cos(th) : cy + (ry + grow) * Math.cos(th),
  })
  return { total: s, thAt, pos }
}

function place(teeth: number[], upper: boolean, rx: number, ry: number, cy: number, depthScale = 1): Placed[] {
  const half = teeth.length / 2
  const sides: [number[], -1 | 1][] = [[teeth.slice(0, half).reverse(), -1], [teeth.slice(half), 1]]
  const e = ellipse(rx, ry, cy, upper)
  const out: Placed[] = []
  for (const [list, side] of sides) {
    const sizes = list.map(t => toothSize(t, upper))
    const gap = 2.5
    const raw = sizes.reduce((s, [w]) => s + w, 0)
    const scale = (e.total * 0.97 - gap * list.length) / raw
    let s = 1.5
    list.forEach((t, i) => {
      const [w0, h0] = sizes[i]!
      const w = w0 * scale, h = h0 * scale * depthScale
      const th = e.thAt(s + w / 2)
      s += w + gap
      const p = e.pos(th, side)
      // Tangente hacia la línea media (lado -1) o hacia distal (lado 1)
      const dx = side * rx * Math.cos(th), dy = (upper ? 1 : -1) * ry * Math.sin(th)
      const rot = side === -1 ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx)
      const lab = e.pos(th, side, 47)
      out.push({ t, x: p.x, y: p.y, rot: (rot * 180) / Math.PI, w, h, lx: lab.x, ly: lab.y, outer: upper ? -1 : 1, mesial: side === -1 ? 1 : -1 })
    })
  }
  return out
}

const arches = computed(() => {
  const r = rows(props.dentition)
  const upperRows = props.dentition === 'mixta' ? [r[0]!, r[1]!] : [r[0]!]
  const lowerRows = props.dentition === 'mixta' ? [r[3]!, r[2]!] : [r[1]!]
  const mk = (upper: boolean, list: number[][]) => {
    const cy = upper ? 310 : 110
    const outerR = { rx: 165, ry: 215 }
    const teeth = place(list[0]!, upper, outerR.rx, outerR.ry, cy)
    const inner = list[1] ? place(list[1], upper, outerR.rx * 0.66, outerR.ry * 0.66, cy, 0.9) : []
    return { upper, cy, rx: outerR.rx, ry: outerR.ry, teeth: [...teeth, ...inner] }
  }
  return [mk(true, upperRows), mk(false, lowerRows)]
})

function arcPath(rx: number, ry: number, cy: number, upper: boolean) {
  const sy = upper ? -1 : 1
  const n = 60, pts: string[] = []
  for (let i = -n; i <= n; i++) {
    const th = (TMAX * 1.04 * i) / n
    pts.push(`${(CX + rx * Math.sin(th)).toFixed(1)},${(cy + sy * ry * Math.cos(th)).toFixed(1)}`)
  }
  return 'M ' + pts.join(' L ')
}
function innerArea(rx: number, ry: number, cy: number, upper: boolean) {
  const p = arcPath(rx, ry, cy, upper)
  return `${p} Z`
}

// Registros visibles por pieza
const byTooth = (t: number) => props.records.filter(r => r.tooth === t)
const visible = (t: number) => byTooth(t).filter(r => (r.mode === 'hallazgo' || r.done) && !r.noDraw)
const whole = (t: number, k: string) => visible(t).some(r => r.kind === k && !r.surfaces.length)
const pending = (t: number) => byTooth(t).some(r => r.mode === 'tratamiento' && !r.done)

function surfaceSpots(p: Placed) {
  const at: Record<Surface, [number, number]> = {
    I: [0, 0], V: [0, p.outer * p.h * 0.3], L: [0, -p.outer * p.h * 0.3],
    M: [p.mesial * p.w * 0.3, 0], D: [-p.mesial * p.w * 0.3, 0],
  }
  const spots: { x: number; y: number; color: string; picked?: boolean }[] = []
  for (const r of visible(p.t)) {
    for (const s of r.surfaces) spots.push({ x: at[s][0], y: at[s][1], color: FINDINGS[r.kind].color })
  }
  if (props.selected === p.t) for (const s of props.picked) spots.push({ x: at[s][0], y: at[s][1], color: '#6366f1', picked: true })
  return spots
}
function wholeFill(t: number) {
  const r = [...visible(t)].reverse().find(r => !r.surfaces.length && ['caries', 'restauracion'].includes(r.kind))
  return r ? (r.kind === 'caries' ? '#7c4a2d' : '#9fb3c8') : null
}
// Clic en el diente: elige la cara más cercana si la pieza ya está seleccionada
function clickTooth(p: Placed, e: MouseEvent) {
  if (props.selected !== p.t) return emit('select', p.t)
  const svg = (e.currentTarget as SVGGElement).ownerSVGElement!
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY
  const loc = pt.matrixTransform((e.currentTarget as SVGGElement).getScreenCTM()!.inverse())
  const nx = loc.x / (p.w / 2), ny = loc.y / (p.h / 2)
  let s: Surface = 'I'
  if (Math.hypot(nx, ny) > 0.45) {
    if (Math.abs(nx) > Math.abs(ny)) s = Math.sign(nx) === p.mesial ? 'M' : 'D'
    else s = Math.sign(ny) === p.outer ? 'V' : 'L'
  }
  emit('surface', p.t, s)
}
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-2">
    <div v-for="a in arches" :key="String(a.upper)" class="rounded-2xl bg-gradient-to-b from-rose-50 to-rose-100/70 p-2 dark:from-rose-950/40 dark:to-rose-900/20">
      <p class="pt-2 text-center text-xs font-semibold uppercase tracking-widest text-rose-700/80">
        Arcada {{ a.upper ? 'superior' : 'inferior' }}
      </p>
      <svg :viewBox="`0 0 ${W} ${H}`" class="w-full select-none">
        <defs>
          <radialGradient :id="`palate-${a.upper}`" cx="50%" :cy="a.upper ? '65%' : '35%'" r="65%">
            <stop offset="0%" stop-color="#d9636e" /><stop offset="70%" stop-color="#e98b92" /><stop offset="100%" stop-color="#f3b3b6" />
          </radialGradient>
          <linearGradient id="enamel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fffdf7" /><stop offset="60%" stop-color="#f8efd9" /><stop offset="100%" stop-color="#e9d8b3" />
          </linearGradient>
          <radialGradient id="metal" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#f1f5f9" /><stop offset="70%" stop-color="#94a3b8" /><stop offset="100%" stop-color="#475569" />
          </radialGradient>
        </defs>

        <!-- Encía -->
        <path :d="arcPath(a.rx, a.ry, a.cy, a.upper)" fill="none" stroke="#e48c92" stroke-width="74" stroke-linecap="round" />
        <path :d="arcPath(a.rx, a.ry, a.cy, a.upper)" fill="none" stroke="#f4aeb1" stroke-width="62" stroke-linecap="round" />
        <!-- Paladar / piso de boca -->
        <path :d="innerArea(a.rx - 33, a.ry - 33, a.cy, a.upper)" :fill="`url(#palate-${a.upper})`" stroke="#e48c92" stroke-width="2" />
        <line v-if="a.upper" :x1="CX" :y1="a.cy - a.ry + 44" :x2="CX" :y2="a.cy - 10" stroke="#c2505b" stroke-opacity=".45" stroke-width="2" />

        <!-- Números -->
        <text v-for="p in a.teeth" :key="'n' + p.t" :x="p.lx" :y="p.ly + 4" text-anchor="middle" font-size="12" font-weight="600"
          :fill="selected === p.t ? '#0f8a75' : '#9f4650'" class="cursor-pointer" @click="emit('select', p.t)">{{ p.t }}</text>

        <!-- Dientes -->
        <g v-for="p in a.teeth" :key="p.t" :transform="`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})`"
          class="cursor-pointer" @click="clickTooth(p, $event)">
          <title>Pieza {{ p.t }}</title>
          <template v-if="whole(p.t, 'implante')">
            <path :d="outline(toothType(p.t), p.w, p.h)" fill="#fbe3e4" stroke="#e48c92" stroke-width="1" />
            <circle :r="Math.min(p.w, p.h) * 0.36" fill="url(#metal)" stroke="#334155" stroke-width="1.2" />
            <circle :r="Math.min(p.w, p.h) * 0.14" fill="#475569" />
          </template>
          <template v-else>
            <path :d="outline(toothType(p.t), p.w, p.h)" :fill="wholeFill(p.t) ?? 'url(#enamel)'"
              :stroke="whole(p.t, 'ausente') ? '#94a3b8' : '#d3bd8f'" stroke-width="1.3"
              :opacity="whole(p.t, 'ausente') ? 0.25 : whole(p.t, 'no_erupcionada') ? 0.4 : 1"
              :stroke-dasharray="whole(p.t, 'no_erupcionada') ? '3 2' : undefined" />
            <path :d="fissures(toothType(p.t), p.w, p.h)" fill="none" stroke="#a88a55" stroke-width="1.1" stroke-linecap="round"
              :opacity="whole(p.t, 'ausente') ? 0.15 : 0.8" />
          </template>
          <circle v-for="(s, i) in surfaceSpots(p)" :key="i" :cx="s.x" :cy="s.y" :r="Math.min(p.w, p.h) * (s.picked ? 0.17 : 0.15)"
            :fill="s.color" :fill-opacity="s.picked ? 0.55 : 0.9" :stroke="s.picked ? '#4338ca' : 'none'" stroke-width="1.5" />
          <g v-if="whole(p.t, 'ausente')" stroke="#64748b" stroke-width="2.2" stroke-linecap="round">
            <line :x1="-p.w * 0.3" :y1="-p.h * 0.3" :x2="p.w * 0.3" :y2="p.h * 0.3" /><line :x1="p.w * 0.3" :y1="-p.h * 0.3" :x2="-p.w * 0.3" :y2="p.h * 0.3" />
          </g>
          <path v-if="whole(p.t, 'fractura')" :d="`M ${-p.w * 0.38} ${p.h * 0.3} L ${-p.w * 0.05} ${-p.h * 0.02} L ${-p.w * 0.18} ${p.h * 0.08} L ${p.w * 0.36} ${-p.h * 0.34}`"
            fill="none" stroke="#1f2937" stroke-width="2" stroke-linejoin="round" />
          <path v-if="whole(p.t, 'corona')" :d="outline(toothType(p.t), p.w + 6, p.h + 6)" fill="none" :stroke="FINDINGS.corona.color" stroke-width="2.5" />
          <g v-if="whole(p.t, 'endodoncia')"><circle r="3.5" :fill="FINDINGS.endodoncia.color" /><circle :r="Math.min(p.w, p.h) * 0.3" fill="none" :stroke="FINDINGS.endodoncia.color" stroke-width="1.5" stroke-dasharray="2 2" /></g>
          <path v-if="selected === p.t" :d="outline(toothType(p.t), p.w + 7, p.h + 7)" fill="none" stroke="#14a38b" stroke-width="2.6" />
          <circle v-if="pending(p.t)" :cx="0" :cy="p.outer * (p.h / 2 + 8)" r="4" fill="#2563eb" stroke="white" stroke-width="1.2" />
        </g>
      </svg>
    </div>
  </div>
</template>
