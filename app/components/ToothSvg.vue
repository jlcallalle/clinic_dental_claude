<script setup lang="ts">
// Dibujo clásico de una pieza: 5 caras (centro + 4 trapecios).
import type { Surface, ToothRecord } from '~/composables/useClinic'
import { FINDINGS } from '~/composables/useClinic'
import { isUpper, mesialRight } from '~/utils/teeth'

const props = defineProps<{ tooth: number; records: ToothRecord[]; selected?: boolean; size?: number; picked?: Surface[] }>()
const emit = defineEmits<{ surface: [s: Surface] }>()

// Posición en el dibujo -> cara anatómica
const map = computed(() => {
  const up = isUpper(props.tooth), mr = mesialRight(props.tooth)
  return { top: up ? 'V' : 'L', bottom: up ? 'L' : 'V', left: mr ? 'D' : 'M', right: mr ? 'M' : 'D', center: 'I' } as Record<string, Surface>
})
const shapes = {
  top: '0,0 40,0 28,12 12,12', bottom: '12,28 28,28 40,40 0,40',
  left: '0,0 12,12 12,28 0,40', right: '40,0 40,40 28,28 28,12',
}

// Lo que se ve: hallazgos y tratamientos ya realizados.
const visible = computed(() => props.records.filter(r => (r.mode === 'hallazgo' || r.done) && !r.noDraw))
const pending = computed(() => props.records.some(r => r.mode === 'tratamiento' && !r.done))
const whole = (k: string) => visible.value.find(r => r.kind === k && !r.surfaces.length)
function fill(pos: string) {
  const s = map.value[pos]
  if (props.picked?.includes(s)) return '#c7d2fe'
  const r = [...visible.value].reverse().find(r => r.surfaces.includes(s) || (!r.surfaces.length && ['caries', 'restauracion'].includes(r.kind)))
  return r ? FINDINGS[r.kind].color : 'white'
}
</script>

<template>
  <svg :width="size ?? 40" :height="size ?? 40" viewBox="-4 -4 48 48" class="overflow-visible">
    <g :opacity="whole('no_erupcionada') ? 0.35 : 1" :stroke-dasharray="whole('no_erupcionada') ? '3 2' : undefined">
      <polygon
        v-for="(pts, pos) in shapes" :key="pos" :points="pts" :fill="fill(pos)"
        stroke="#475569" stroke-width="1" class="cursor-pointer hover:opacity-80"
        @click.stop="emit('surface', map[pos]!)"
      >
        <title>{{ map[pos] }}</title>
      </polygon>
      <rect x="12" y="12" width="16" height="16" :fill="fill('center')" stroke="#475569" stroke-width="1"
        class="cursor-pointer hover:opacity-80" @click.stop="emit('surface', 'I')"><title>I</title></rect>
    </g>
    <circle v-if="whole('corona')" cx="20" cy="20" r="25" fill="none" :stroke="FINDINGS.corona.color" stroke-width="3" pointer-events="none" />
    <g v-if="whole('ausente')" :stroke="FINDINGS.ausente.color" stroke-width="3.5" pointer-events="none">
      <line x1="-2" y1="-2" x2="42" y2="42" /><line x1="42" y1="-2" x2="-2" y2="42" />
    </g>
    <g v-if="whole('implante')" pointer-events="none">
      <rect x="0" y="0" width="40" height="40" fill="#cbd5e1" stroke="#475569" />
      <text x="20" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">IMP</text>
    </g>
    <line v-if="whole('endodoncia')" x1="20" :y1="isUpper(tooth) ? -12 : 52" x2="20" :y2="isUpper(tooth) ? 20 : 20"
      :stroke="FINDINGS.endodoncia.color" stroke-width="3.5" pointer-events="none" />
    <polyline v-if="whole('fractura')" points="6,2 20,18 12,24 34,38" fill="none" :stroke="FINDINGS.fractura.color" stroke-width="3" pointer-events="none" />
    <rect v-if="selected" x="-4" y="-4" width="48" height="48" rx="6" fill="none" stroke="#14a38b" stroke-width="2.5" pointer-events="none" />
    <circle v-if="pending" cx="40" cy="0" r="4.5" fill="#2563eb" pointer-events="none"><title>Tratamiento pendiente</title></circle>
  </svg>
</template>
