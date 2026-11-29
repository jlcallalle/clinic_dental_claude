<script setup lang="ts">
import { ChevronLeft, ChevronRight, Trash2, Check, Printer, LayoutGrid, Box } from 'lucide-vue-next'
import type { FindingKind, Surface } from '~/composables/useClinic'
import { FINDINGS, TREATMENT_PRICES, PROCEDURES, recordLabel } from '~/composables/useClinic'
import { allTeeth, rows, surfacesText, toothName, SURFACE_LABEL, type Dentition } from '~/utils/teeth'
import { money } from '~/utils/format'

const props = defineProps<{ patientId: string }>()
const { db, addRecord, removeRecord, toggleRecordDone } = useClinic()

const view = ref<'anatomica' | 'clasica'>('clasica')
const history = ref(false)
const dentition = ref<Dentition>('permanente')
const selected = ref(11)
const mode = ref<'hallazgo' | 'tratamiento'>('hallazgo')
const picked = ref<Surface[]>([])
const kind = ref<FindingKind>('caries')
const notes = ref('')
const price = ref<number>(TREATMENT_PRICES.caries)
// Tratamiento
const procedure = ref('')
const professionalId = ref('')
const indication = ref('')
const tPrice = ref<number | null>(null)
const quick = computed(() => PROCEDURES.find(p => p.label.toLowerCase() === procedure.value.trim().toLowerCase()))
const { products, bySku } = useCatalog()
// Precio desde el catálogo (Datos maestros): por SKU del botón rápido o por nombre exacto del producto
const catalogItem = computed(() => bySku(quick.value?.sku) ?? products.value.find(p => p.active && p.name.toLowerCase() === procedure.value.trim().toLowerCase()))
watch(procedure, () => { tPrice.value = catalogItem.value?.price ?? quick.value?.price ?? tPrice.value })
const canSave = computed(() => mode.value === 'hallazgo' || !!procedure.value.trim())
const summary = computed(() => {
  const what = mode.value === 'hallazgo' ? FINDINGS[kind.value].label : (procedure.value.trim() || 'Procedimiento sin indicar')
  return `${what} · pieza ${selected.value} · ${surfacesText(picked.value)}`
})

const records = computed(() => db.value.records.filter(r => r.patientId === props.patientId))
const byTooth = (t: number) => records.value.filter(r => r.tooth === t)
const teeth = computed(() => allTeeth(dentition.value))
const current = computed(() => byTooth(selected.value))

watch(dentition, () => { if (!teeth.value.includes(selected.value)) selected.value = teeth.value[0]! })
watch(kind, k => (price.value = TREATMENT_PRICES[k]))

function selectTooth(t: number) { if (t !== selected.value) { selected.value = t; picked.value = [] } }
function clickSurface(t: number, s: Surface) {
  selectTooth(t)
  picked.value = picked.value.includes(s) ? picked.value.filter(x => x !== s) : [...picked.value, s]
}
function move(step: number) {
  const list = teeth.value
  selectTooth(list[(list.indexOf(selected.value) + step + list.length) % list.length]!)
}
const nextTooth = computed(() => { const l = teeth.value; return l[(l.indexOf(selected.value) + 1) % l.length] })

function register(andNext = false) {
  if (!canSave.value) return
  if (mode.value === 'hallazgo') {
    addRecord({ patientId: props.patientId, tooth: selected.value, surfaces: [...picked.value], kind: kind.value,
      mode: 'hallazgo', done: true, notes: notes.value })
    notes.value = ''
  } else {
    const q = quick.value
    addRecord({ patientId: props.patientId, tooth: selected.value, surfaces: [...picked.value],
      kind: q?.kind ?? 'restauracion', noDraw: q ? q.noDraw : true, mode: 'tratamiento', done: false,
      procedure: procedure.value.trim(), professionalId: professionalId.value || undefined,
      notes: indication.value, price: Number(tPrice.value) || 0 })
    procedure.value = ''; indication.value = ''; tPrice.value = null
  }
  picked.value = []
  if (andNext) move(1)
}
const plan = computed(() => records.value.filter(r => r.mode === 'tratamiento').sort((a, b) => a.tooth - b.tooth))
const planTotal = computed(() => plan.value.reduce((s, r) => s + (r.price ?? 0), 0))
const print = () => window.print()
onMounted(() => {
  const h = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest('input, textarea, select')) return
    if (e.key === 'ArrowRight') move(1)
    if (e.key === 'ArrowLeft') move(-1)
  }
  window.addEventListener('keydown', h)
  onBeforeUnmount(() => window.removeEventListener('keydown', h))
})
defineExpose({ print })
</script>

<template>
  <div class="grid gap-6 xl:grid-cols-[1fr_360px]">
    <div class="min-w-0 space-y-6">
      <div class="card p-6">
        <div class="flex flex-wrap items-start gap-3">
          <div class="mr-auto">
            <h2 class="text-lg font-semibold">Odontograma</h2>
            <p class="text-sm text-slate-500">Hallazgos vigentes y registro por caras</p>
          </div>
          <div class="seg">
            <button :class="view === 'clasica' && 'on'" @click="view = 'clasica'"><LayoutGrid class="mr-1 inline size-4" />Clásica</button>
            <button :class="view === 'anatomica' && 'on'" @click="view = 'anatomica'"><Box class="mr-1 inline size-4" />3D</button>
          </div>
          <div class="seg">
            <button v-for="d in ['permanente', 'temporal', 'mixta'] as const" :key="d" :class="dentition === d && 'on'" @click="dentition = d">
              {{ d[0]!.toUpperCase() + d.slice(1) }}
            </button>
          </div>
          <button class="btn-outline !px-3" title="Imprimir" @click="print"><Printer class="size-4" /></button>
        </div>

        <ArchView v-if="view === 'anatomica'" class="mt-5" :dentition="dentition" :records="records" :selected="selected" :picked="picked"
          @select="selectTooth" @surface="clickSurface" />
        <ClassicOdontogram v-else class="mt-4" :dentition="dentition" :records="records" :selected="selected" :picked="picked"
          @select="selectTooth" @surface="clickSurface" />

        <div v-if="view === 'anatomica'" class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          <span v-for="(f, k) in FINDINGS" :key="k" class="flex items-center gap-1.5">
            <span class="size-2.5 rounded-full" :style="{ background: f.color }" />{{ f.label }}
          </span>
          <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-full bg-blue-600" />Tratamiento pendiente</span>
        </div>
      </div>

      <div class="card p-6">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Plan de tratamiento</h3>
          <span class="text-sm font-semibold">{{ money(planTotal) }}</span>
        </div>
        <p v-if="!plan.length" class="mt-2 text-sm text-slate-500">Aún no hay tratamientos. Marca "Tratamiento" en el panel para agregarlos.</p>
        <table v-else class="mt-3 w-full text-sm">
          <thead class="text-left text-xs uppercase text-slate-500"><tr><th class="py-2">Pieza</th><th>Caras</th><th>Tratamiento</th><th>Nota</th><th class="text-right">Precio</th><th class="text-right">Estado</th></tr></thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="r in plan" :key="r.id">
              <td class="py-2 font-medium">{{ r.tooth }}</td><td>{{ surfacesText(r.surfaces) }}</td>
              <td>{{ recordLabel(r) }}</td><td class="text-slate-500">{{ r.notes }}</td>
              <td class="text-right">{{ money(r.price ?? 0) }}</td>
              <td class="text-right">
                <button class="rounded-full px-2.5 py-0.5 text-xs font-medium ring-1"
                  :class="r.done ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-blue-50 text-blue-700 ring-blue-200'"
                  @click="toggleRecordDone(r.id)">{{ r.done ? 'Realizado' : 'Pendiente' }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <aside class="card h-fit p-5 print:hidden">
      <div class="flex items-center justify-between">
        <button class="text-slate-500 hover:text-slate-800" aria-label="Pieza anterior" @click="move(-1)"><ChevronLeft class="size-5" /></button>
        <div class="text-center">
          <p class="text-lg font-semibold">Pieza {{ selected }}</p>
          <p class="text-xs text-slate-500">{{ toothName(selected) }}</p>
        </div>
        <button class="text-slate-500 hover:text-slate-800" aria-label="Pieza siguiente" @click="move(1)"><ChevronRight class="size-5" /></button>
      </div>

      <ToothViews class="mt-4" :tooth="selected" :records="current" />

      <div class="seg mt-4 flex w-full">
        <button class="flex-1" :class="mode === 'hallazgo' && 'on'" @click="mode = 'hallazgo'">Hallazgo</button>
        <button class="flex-1" :class="mode === 'tratamiento' && 'on'" @click="mode = 'tratamiento'">Tratamiento</button>
      </div>

      <div class="mt-5 flex flex-col items-center">
        <SurfaceBox :tooth="selected" :records="current" :size="130" :picked="picked" letters @surface="s => clickSurface(selected, s)" />
        <button class="mt-4 rounded-full px-4 py-1.5 text-sm font-medium"
          :class="picked.length ? 'bg-slate-100 text-slate-700' : 'bg-brand-700 text-white'" @click="picked = []">
          Pieza completa
        </button>
        <p class="mt-2 text-center text-xs text-slate-500">
          {{ picked.length ? picked.map(s => SURFACE_LABEL[s]).join(', ') : 'Toca las caras afectadas; puedes marcar varias.' }}
        </p>
      </div>

      <template v-if="mode === 'hallazgo'">
        <p class="mt-5 text-sm font-medium">¿Qué encontraste?</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button v-for="(f, k) in FINDINGS" :key="k" class="rounded-full border px-3 py-1 text-sm"
            :style="kind === k ? { background: f.color, borderColor: f.color, color: 'white' } : { borderColor: f.color + '55', color: f.color }"
            @click="kind = k">{{ f.label }}</button>
        </div>
        <label class="label mt-4">Observaciones (opcional)</label>
        <textarea v-model="notes" rows="2" class="input" />
      </template>

      <template v-else>
        <label class="mt-5 block text-sm font-medium">Procedimiento</label>
        <input v-model="procedure" class="input mt-1.5" list="procedimientos" placeholder="Escribe o elige un procedimiento" />
        <datalist id="procedimientos">
          <option v-for="p in PROCEDURES" :key="p.label" :value="p.label" />
          <option v-for="p in products.filter(x => x.active)" :key="p.id" :value="p.name">{{ p.sku }} · S/ {{ p.price }}</option>
        </datalist>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <button v-for="p in PROCEDURES" :key="p.label" type="button" class="rounded-full border px-2.5 py-0.5 text-xs"
            :class="quick?.label === p.label ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'"
            @click="procedure = p.label">{{ p.label }}</button>
        </div>
        <label class="mt-4 block text-sm font-medium">Profesional responsable</label>
        <select v-model="professionalId" class="input mt-1.5">
          <option value="">Sin asignar</option>
          <option v-for="p in db.professionals" :key="p.id" :value="p.id">{{ p.name }} · {{ p.specialty }}</option>
        </select>
        <label class="mt-4 block text-sm font-medium">Indicación del tratamiento</label>
        <textarea v-model="indication" rows="2" class="input mt-1.5" placeholder="Material, sesiones, indicaciones al paciente…" />
        <label class="label mt-3">Precio (S/) <span v-if="catalogItem" class="font-normal text-slate-400">· catálogo {{ catalogItem.sku }}</span></label>
        <input v-model.number="tPrice" type="number" min="0" class="input" placeholder="0.00" />
      </template>

      <p class="mt-3 text-xs text-slate-500">{{ summary }}</p>
      <div class="mt-3 flex gap-2">
        <button class="btn-primary flex-1 justify-center" :disabled="!canSave" @click="register()">{{ mode === 'hallazgo' ? 'Registrar' : 'Planificar' }}</button>
        <button class="btn-outline flex-1 justify-center" :disabled="!canSave" @click="register(true)">Guardar y seguir · {{ nextTooth }}</button>
      </div>

      <div class="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div class="flex items-center justify-between">
          <p class="text-sm font-semibold">En esta pieza</p>
          <button class="text-sm text-slate-600 hover:underline" @click="history = !history">{{ history ? 'Ocultar historial' : 'Ver historial' }}</button>
        </div>
        <p v-if="!current.length" class="mt-2 text-sm text-slate-500">Sin hallazgos vigentes ni tratamientos para esta pieza.</p>
        <ul class="mt-2 space-y-2">
          <li v-for="r in (history ? current : current.filter(r => r.mode === 'hallazgo' || !r.done))" :key="r.id" class="flex items-start gap-2 text-sm">
            <span class="mt-1.5 size-2.5 shrink-0 rounded-full" :style="{ background: r.mode === 'tratamiento' ? '#2563eb' : FINDINGS[r.kind].color }" />
            <div class="flex-1">
              <p class="flex items-center gap-2"><span class="font-semibold">{{ recordLabel(r) }}</span>
                <span class="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800">{{ r.mode === 'hallazgo' ? 'Vigente' : r.done ? 'Realizado' : 'Pendiente' }}</span></p>
              <p class="text-xs text-slate-500">{{ surfacesText(r.surfaces) }} · {{ r.date }}<span v-if="r.professionalId"> · {{ db.professionals.find(p => p.id === r.professionalId)?.name }}</span><span v-if="r.notes"> · {{ r.notes }}</span></p>
            </div>
            <button v-if="r.mode === 'tratamiento'" class="text-slate-400 hover:text-emerald-600" :title="r.done ? 'Marcar pendiente' : 'Marcar realizado'" @click="toggleRecordDone(r.id)"><Check class="size-4" /></button>
            <button class="text-slate-400 hover:text-red-600" title="Eliminar" @click="removeRecord(r.id)"><Trash2 class="size-4" /></button>
          </li>
        </ul>
        <p class="mt-4 text-[11px] leading-snug text-slate-400">Usa ‹ › o las flechas del teclado para recorrer las piezas. Con ✓ marcas un tratamiento como realizado; entonces se dibuja en el odontograma.</p>
      </div>
    </aside>
  </div>
</template>
