<script setup lang="ts">
// Vistas oclusal y vestibular de la pieza seleccionada.
import type { ToothRecord } from '~/composables/useClinic'
import { FINDINGS } from '~/composables/useClinic'
import { isUpper } from '~/utils/teeth'
import { fissures, outline, toothSize, toothType } from '~/utils/toothShapes'

const props = defineProps<{ tooth: number; records: ToothRecord[] }>()
const type = computed(() => toothType(props.tooth))
const upper = computed(() => isUpper(props.tooth))
const size = computed(() => {
  const [w, h] = toothSize(props.tooth, upper.value)
  const k = 70 / Math.max(w, h)
  return { w: w * k, h: h * k }
})
const vis = computed(() => props.records.filter(r => (r.mode === 'hallazgo' || r.done) && !r.noDraw))
const has = (k: string) => vis.value.some(r => r.kind === k && !r.surfaces.length)
const hasAny = (k: string) => vis.value.some(r => r.kind === k)

// Vista vestibular: corona + raíz(es), raíz hacia arriba en superiores.
const crownW = computed(() => ({ incisivo: 34, canino: 34, premolar: 36, molar: 50 }[type.value]))
const crown = computed(() => {
  const w = crownW.value / 2, top = 0, bot = 44
  return type.value === 'canino'
    ? `M ${-w} ${top + 6} Q 0 ${top - 6} ${w} ${top + 6} L ${w * 0.8} ${bot - 12} L 0 ${bot} L ${-w * 0.8} ${bot - 12} Z`
    : `M ${-w} ${top + 4} Q 0 ${top - 6} ${w} ${top + 4} L ${w * 0.85} ${bot - 4} Q 0 ${bot + 4} ${-w * 0.85} ${bot - 4} Z`
})
const roots = computed(() => {
  const w = crownW.value / 2
  if (type.value === 'molar') return [`M ${-w * 0.85} 2 Q ${-w * 0.9} -40 ${-w * 0.45} -62 Q ${-w * 0.2} -40 ${-w * 0.05} 2 Z`, `M ${w * 0.05} 2 Q ${w * 0.2} -40 ${w * 0.45} -62 Q ${w * 0.9} -40 ${w * 0.85} 2 Z`]
  const len = type.value === 'canino' ? -82 : -66
  return [`M ${-w * 0.75} 2 Q ${-w * 0.55} ${len * 0.6} 0 ${len} Q ${w * 0.55} ${len * 0.6} ${w * 0.75} 2 Z`]
})
const canals = computed(() => (type.value === 'molar' ? [[-0.4, -56], [0.4, -56]] : [[0, type.value === 'canino' ? -76 : -60]]).map(([x, y]) => `M ${x! * crownW.value / 2} 4 L ${x! * crownW.value / 2} ${y}`))
</script>

<template>
  <div class="grid grid-cols-2 gap-3">
    <div class="rounded-xl bg-slate-50 p-2 text-center ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
      <svg viewBox="-50 -50 100 100" class="mx-auto h-24 w-24">
        <defs>
          <linearGradient id="enamel-big" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fffdf7" /><stop offset="60%" stop-color="#f8efd9" /><stop offset="100%" stop-color="#e2cfa6" />
          </linearGradient>
        </defs>
        <g :opacity="has('ausente') ? 0.25 : 1">
          <path :d="outline(type, size.w, size.h)" :fill="has('implante') ? '#cbd5e1' : 'url(#enamel-big)'" stroke="#c9b07c" stroke-width="1.5" />
          <path :d="fissures(type, size.w, size.h)" fill="none" stroke="#a88a55" stroke-width="1.5" stroke-linecap="round" />
        </g>
        <path v-if="has('corona')" :d="outline(type, size.w + 8, size.h + 8)" fill="none" :stroke="FINDINGS.corona.color" stroke-width="3" />
        <circle v-if="hasAny('caries')" r="7" :fill="FINDINGS.caries.color" opacity=".85" />
      </svg>
      <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Oclusal</p>
    </div>
    <div class="rounded-xl bg-slate-50 p-2 text-center ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
      <svg viewBox="-50 -95 100 150" class="mx-auto h-24 w-24">
        <g :transform="upper ? '' : 'translate(0 -40) scale(1 -1)'" :opacity="has('ausente') ? 0.25 : 1">
          <rect x="-50" y="-95" width="100" height="92" fill="#f4aeb1" />
          <template v-if="has('implante')">
            <rect x="-6" y="-70" width="12" height="70" fill="#94a3b8" stroke="#475569" />
            <path v-for="i in 6" :key="i" :d="`M -9 ${-8 - i * 10} L 9 ${-4 - i * 10}`" stroke="#475569" stroke-width="2" />
          </template>
          <template v-else>
            <path v-for="(r, i) in roots" :key="i" :d="r" fill="#f1e4c6" stroke="#c9b07c" stroke-width="1.2" />
            <path v-for="(c, i) in canals" v-show="has('endodoncia')" :key="'c' + i" :d="c" :stroke="FINDINGS.endodoncia.color" stroke-width="3" />
          </template>
          <path :d="crown" :fill="has('corona') ? '#f5d77a' : '#fbf5e6'" stroke="#c9b07c" stroke-width="1.5" />
          <path v-if="has('fractura')" d="M -12 6 L 2 20 L -4 24 L 12 40" fill="none" stroke="#1f2937" stroke-width="2" />
        </g>
      </svg>
      <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Vestibular</p>
    </div>
  </div>
</template>
