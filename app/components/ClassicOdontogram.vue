<script setup lang="ts">
// Vista clásica: una fila por arcada, cada pieza con raíces, caja de 5 caras y contador de registros.
import type { Surface, ToothRecord } from '~/composables/useClinic'
import { isUpper, rows, type Dentition } from '~/utils/teeth'

const props = defineProps<{ dentition: Dentition; records: ToothRecord[]; selected: number; picked: Surface[] }>()
const emit = defineEmits<{ select: [t: number]; surface: [t: number, s: Surface] }>()

const byTooth = (t: number) => props.records.filter(r => r.tooth === t)
const visible = (t: number) => byTooth(t).filter(r => (r.mode === 'hallazgo' || r.done) && !r.noDraw)
const whole = (t: number, k: string) => visible(t).some(r => r.kind === k && !r.surfaces.length)
const pending = (t: number) => byTooth(t).some(r => r.mode === 'tratamiento' && !r.done)

function rootCount(t: number) {
  const q = Math.floor(t / 10), i = t % 10, up = isUpper(t)
  if (q >= 5) return i >= 4 ? (up ? 3 : 2) : 1
  if (i >= 6) return up ? 3 : 2
  if (i === 4 && up) return 2
  return 1
}
// Raíces dibujadas apuntando hacia arriba; en la arcada inferior se invierten.
function roots(t: number) {
  const n = rootCount(t), w = 26, rw = w / n
  return Array.from({ length: n }, (_, k) => {
    const x0 = 7 + k * rw
    return `M ${x0 + 1} 18 L ${x0 + rw / 2} 2 L ${x0 + rw - 1} 18`
  })
}

const groups = computed(() => {
  const r = rows(props.dentition)
  if (props.dentition === 'mixta') return [
    { label: 'Dentición permanente · superior', teeth: r[0]!, upper: true },
    { label: 'Dentición temporal · superior', teeth: r[1]!, upper: true },
    { label: 'Dentición temporal · inferior', teeth: r[2]!, upper: false },
    { label: 'Dentición permanente · inferior', teeth: r[3]!, upper: false },
  ]
  return [{ label: '', teeth: r[0]!, upper: true }, { label: '', teeth: r[1]!, upper: false }]
})
function onSurface(t: number, s: Surface) {
  if (props.selected !== t) emit('select', t)
  emit('surface', t, s)
}
</script>

<template>
  <div>
    <p class="text-xs text-slate-500">Vista del odontólogo · derecha del paciente a la izquierda. Toca una pieza para abrir su ficha; toca una cara para marcarla.</p>
    <p class="mt-3 text-xs font-semibold text-slate-600">Dentición {{ dentition }}</p>

    <div class="mt-2 overflow-x-auto pb-2">
      <template v-for="(g, gi) in groups" :key="gi">
        <div v-if="!g.upper && (gi === 0 || groups[gi - 1]!.upper)" class="my-3 border-t border-dashed border-slate-300" />
        <p v-if="g.label" class="mb-1 mt-2 text-center text-[11px] text-slate-400">{{ g.label }}</p>
        <div class="flex justify-center gap-1.5" :class="g.upper ? 'items-end' : 'items-start'">
          <button
            v-for="t in g.teeth" :key="t"
            class="flex w-11 shrink-0 items-center gap-1 rounded-lg border-2 px-0.5 py-1 transition"
            :class="[g.upper ? 'flex-col' : 'flex-col-reverse', selected === t ? 'border-brand-600 bg-brand-50/40' : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800']"
            @click="emit('select', t)"
          >
            <span class="rounded-md px-1.5 text-xs font-bold" :class="selected === t ? 'bg-brand-700 text-white' : 'text-slate-700 dark:text-slate-200'">{{ t }}</span>
            <!-- Raíces o implante -->
            <svg width="40" height="20" viewBox="0 0 40 20" :class="!g.upper && 'rotate-180'">
              <g v-if="whole(t, 'implante')" stroke="#475569" stroke-width="1" fill="#e2e8f0">
                <rect x="15" y="1" width="10" height="18" rx="1.5" />
                <line v-for="k in 5" :key="k" x1="15" :y1="1 + k * 3" x2="25" :y2="1 + k * 3" />
              </g>
              <template v-else>
                <path v-for="(d, k) in roots(t)" :key="k" :d="d" fill="none" :stroke="whole(t, 'endodoncia') ? '#dc2626' : '#94a3b8'"
                  :stroke-width="whole(t, 'endodoncia') ? 1.8 : 1.2" :opacity="whole(t, 'ausente') ? 0.35 : 1" stroke-linejoin="round" />
              </template>
            </svg>
            <SurfaceBox :tooth="t" :records="byTooth(t)" :picked="selected === t ? picked : []" :size="34" @surface="s => onSurface(t, s)" />
            <span class="flex h-3 items-center gap-0.5 text-[10px] leading-none text-slate-500">
              <span v-if="pending(t)" class="size-1.5 rounded-full bg-blue-600" title="Tratamiento pendiente" />
              {{ byTooth(t).length || '·' }}
            </span>
          </button>
        </div>
      </template>
    </div>

    <div class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      <span class="flex items-center gap-1.5"><span class="size-2.5 border border-slate-400 bg-white" />Sin registro</span>
      <span class="flex items-center gap-1.5"><span class="size-2.5 border border-red-500 bg-red-200" />Caries / fractura</span>
      <span class="flex items-center gap-1.5"><span class="size-2.5 border border-blue-500 bg-blue-200" />Restauración / tratamiento</span>
      <span class="flex items-center gap-1.5"><span class="size-2.5 border border-slate-500 bg-slate-200" />Ausente / no erupcionada</span>
      <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-full bg-blue-600" />Tratamiento pendiente</span>
    </div>
    <p class="mt-2 text-xs text-slate-400">Un área sin registro no confirma una pieza sana. Consulta los hallazgos para ver todas las condiciones de la pieza.</p>
  </div>
</template>
