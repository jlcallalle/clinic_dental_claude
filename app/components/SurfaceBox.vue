<script setup lang="ts">
// Caja de 5 caras del odontograma clásico (V, D, M, O/I, L/P).
import type { Surface, ToothRecord, FindingKind } from '~/composables/useClinic'
import { isAnterior, isUpper, mesialRight } from '~/utils/teeth'

const props = defineProps<{ tooth: number; records: ToothRecord[]; picked?: Surface[]; size?: number; letters?: boolean }>()
const emit = defineEmits<{ surface: [s: Surface] }>()

type Tint = 'lesion' | 'restauracion' | 'ausente'
const TINT: Record<FindingKind, Tint> = {
  caries: 'lesion', fractura: 'lesion', restauracion: 'restauracion', corona: 'restauracion',
  endodoncia: 'restauracion', implante: 'restauracion', ausente: 'ausente', no_erupcionada: 'ausente',
}
const COLORS: Record<Tint, { fill: string; stroke: string }> = {
  lesion: { fill: '#fecaca', stroke: '#dc2626' },
  restauracion: { fill: '#bfdbfe', stroke: '#2563eb' },
  ausente: { fill: '#e2e8f0', stroke: '#64748b' },
}

const map = computed(() => {
  const up = isUpper(props.tooth), mr = mesialRight(props.tooth)
  return { top: up ? 'V' : 'L', bottom: up ? 'L' : 'V', left: mr ? 'D' : 'M', right: mr ? 'M' : 'D', center: 'I' } as Record<string, Surface>
})
const shapes: Record<string, string> = {
  top: '0,0 40,0 28,12 12,12', bottom: '12,28 28,28 40,40 0,40',
  left: '0,0 12,12 12,28 0,40', right: '40,0 40,40 28,28 28,12',
}
const label = (s: Surface) => (s === 'I' ? (isAnterior(props.tooth) ? 'I' : 'O') : s === 'L' ? 'L/P' : s)
const visible = computed(() => props.records.filter(r => (r.mode === 'hallazgo' || r.done) && !r.noDraw))
const whole = (k: FindingKind) => visible.value.some(r => r.kind === k && !r.surfaces.length)

function fill(s: Surface) {
  if (props.picked?.includes(s)) return '#c7d2fe'
  const r = [...visible.value].reverse().find(r => !r.surfaces.length || r.surfaces.includes(s))
  return r ? COLORS[TINT[r.kind]].fill : '#ffffff'
}
</script>

<template>
  <svg :width="size ?? 34" :height="size ?? 34" viewBox="-1 -1 42 42">
    <polygon v-for="(pts, pos) in shapes" :key="pos" :points="pts" :fill="fill(map[pos]!)" stroke="#94a3b8" stroke-width="1"
      class="cursor-pointer hover:brightness-95" @click.stop="emit('surface', map[pos]!)"><title>{{ label(map[pos]!) }}</title></polygon>
    <rect x="12" y="12" width="16" height="16" :fill="fill('I')" stroke="#94a3b8" stroke-width="1"
      class="cursor-pointer hover:brightness-95" @click.stop="emit('surface', 'I')"><title>{{ label('I') }}</title></rect>
    <polyline v-if="whole('fractura')" points="3,26 11,14 18,24 25,12 31,22 37,10" fill="none" stroke="#dc2626" stroke-width="2" pointer-events="none" />
    <g v-if="whole('ausente')" stroke="#64748b" stroke-width="2" pointer-events="none"><line x1="2" y1="2" x2="38" y2="38" /><line x1="38" y1="2" x2="2" y2="38" /></g>
    <template v-if="letters">
      <text x="20" y="8" text-anchor="middle" font-size="5.5" font-weight="600" fill="#1e293b" pointer-events="none">{{ label(map.top!) }}</text>
      <text x="20" y="36.5" text-anchor="middle" font-size="5.5" font-weight="600" fill="#1e293b" pointer-events="none">{{ label(map.bottom!) }}</text>
      <text x="6" y="22" text-anchor="middle" font-size="5.5" font-weight="600" fill="#1e293b" pointer-events="none">{{ label(map.left!) }}</text>
      <text x="34" y="22" text-anchor="middle" font-size="5.5" font-weight="600" fill="#1e293b" pointer-events="none">{{ label(map.right!) }}</text>
      <text x="20" y="22" text-anchor="middle" font-size="5.5" font-weight="600" fill="#1e293b" pointer-events="none">{{ label('I') }}</text>
    </template>
  </svg>
</template>
