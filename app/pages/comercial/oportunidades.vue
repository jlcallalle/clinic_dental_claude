<script setup lang="ts">
import { Plus, Trophy, XCircle, Kanban, List, Settings, CalendarDays, ChevronDown, ArrowDown, ArrowUp, GripVertical } from 'lucide-vue-next'
import type { Opportunity } from '~/composables/useCrm'
import { wonStageId } from '~/composables/useCrm'
import { isoDate, money, todayIso } from '~/utils/format'

const { crm, seller, client, pipeline, add } = useCrm()

// Vista y filtros
const view = ref<'tablero' | 'lista'>('tablero')
const pipelineId = ref(crm.value.pipelines[0]?.id ?? '')
const pl = computed(() => pipeline(pipelineId.value))
const lastStageId = computed(() => wonStageId(pl.value))
const sellerId = ref('')
const from = ref('')
const to = ref('')
const showDates = ref(false)
const showPeriods = ref(false)
const showGear = ref(false)
const newestFirst = ref(pipeline(crm.value.pipelines[0]?.id ?? '')?.boardOrder !== 'antiguas')

const PERIODS: { label: string; days: number | 'month' | 'year' | null }[] = [
  { label: 'Hoy', days: 0 }, { label: 'Últimos 7 días', days: 7 }, { label: 'Últimos 30 días', days: 30 },
  { label: 'Este mes', days: 'month' }, { label: 'Este año', days: 'year' }, { label: 'Todo', days: null },
]
const periodLabel = ref('Períodos')
function setPeriod(p: typeof PERIODS[number]) {
  const now = new Date(); to.value = p.days === null ? '' : todayIso()
  if (p.days === null) from.value = ''
  else if (p.days === 'month') from.value = isoDate(new Date(now.getFullYear(), now.getMonth(), 1))
  else if (p.days === 'year') from.value = isoDate(new Date(now.getFullYear(), 0, 1))
  else { const d = new Date(); d.setDate(d.getDate() - p.days); from.value = isoDate(d) }
  periodLabel.value = p.days === null ? 'Períodos' : p.label; showPeriods.value = false
}
const dateLabel = computed(() => (from.value || to.value) ? `${from.value || '…'} – ${to.value || '…'}` : 'Fecha de creación')

const filtered = computed(() => crm.value.opportunities
  .filter(o => o.pipelineId === pipelineId.value && (!sellerId.value || o.sellerId === sellerId.value) &&
    (!from.value || o.createdAt >= from.value) && (!to.value || o.createdAt <= to.value))
  .sort((a, b) => newestFirst.value ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)))
const open = computed(() => filtered.value.filter(o => o.status === 'Abierta'))
const won = computed(() => filtered.value.filter(o => o.status === 'Ganada'))
const lost = computed(() => filtered.value.filter(o => o.status === 'Perdida'))
// En el tablero: abiertas en su etapa y ganadas en la última columna
const inStage = (id: string) => filtered.value.filter(o => o.status !== 'Perdida' && (o.status === 'Ganada' ? id === lastStageId.value : o.stageId === id))
const stageOf = (o: Opportunity) => pl.value?.stages.find(s => s.id === o.stageId)

// Arrastrar entre etapas
const dragging = ref<string | null>(null)
const over = ref<string | null>(null)
function moveTo(o: Opportunity, stageId: string) {
  o.stageId = stageId
  if (stageId === lastStageId.value) { o.status = 'Ganada'; o.closeDate = todayIso() }
  else if (o.status === 'Ganada') o.status = 'Abierta'
}
function drop(stageId: string) {
  const o = crm.value.opportunities.find(x => x.id === dragging.value)
  if (o) moveTo(o, stageId)
  dragging.value = null; over.value = null
}
function lose(o: Opportunity) { o.status = 'Perdida'; o.closeDate = todayIso() }

// Nueva oportunidad
const showNew = ref(false)
const f = reactive({ title: '', clientId: '', amount: 0, sellerId: 's1', closeDate: todayIso(), stageId: '' })
function openNew(stageId?: string) {
  f.stageId = stageId ?? pl.value?.stages.find(s => s.isDefault)?.id ?? pl.value?.stages[0]?.id ?? ''
  if (pl.value?.defaultOwnerId) f.sellerId = pl.value.defaultOwnerId
  showNew.value = true
}
function save() {
  if (!f.title.trim() || !f.clientId) return
  const won = f.stageId === lastStageId.value
  add('opportunities', { ...f, amount: Number(f.amount) || 0, pipelineId: pipelineId.value, status: won ? 'Ganada' : 'Abierta', createdAt: todayIso() })
  Object.assign(f, { title: '', clientId: '', amount: 0 }); showNew.value = false
}

onMounted(() => {
  const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('[data-pop]')) { showDates.value = false; showPeriods.value = false; showGear.value = false } }
  document.addEventListener('click', close); onBeforeUnmount(() => document.removeEventListener('click', close))
})
</script>

<template>
  <div>
    <!-- Encabezado -->
    <div class="px-6 pt-6">
      <div class="flex flex-wrap items-start gap-3">
        <div class="mr-auto">
          <h1 class="text-[26px] font-bold leading-tight">Oportunidades</h1>
          <p class="mt-1 text-sm text-slate-600">Crea, avanza y cierra tus negocios sin salir del tablero.</p>
        </div>
        <div class="seg">
          <button :class="view === 'tablero' && 'on'" title="Vista tablero" aria-label="Vista tablero" @click="view = 'tablero'"><Kanban class="size-4" /></button>
          <button :class="view === 'lista' && 'on'" title="Vista lista" aria-label="Vista lista" @click="view = 'lista'"><List class="size-4" /></button>
        </div>
        <button class="btn-primary" @click="openNew()"><Plus class="size-4" />Nueva oportunidad</button>
        <NuxtLink to="/comercial/leads" class="btn-outline"><List class="size-4" />Ver leads</NuxtLink>
        <div class="relative" data-pop>
          <button class="btn-outline !px-2.5" title="Configuración" aria-label="Configuración" @click="showGear = !showGear"><Settings class="size-4" /></button>
          <div v-if="showGear" class="card absolute right-0 z-30 mt-1 w-60 p-2 shadow-lg">
            <p class="px-2 py-1 text-xs font-semibold uppercase text-slate-500">Embudo</p>
            <button v-for="p in crm.pipelines" :key="p.id" class="block w-full rounded-md px-2 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
              :class="p.id === pipelineId && 'font-semibold text-brand-700'" @click="pipelineId = p.id; showGear = false">{{ p.name }}</button>
            <NuxtLink to="/comercial/embudos" class="mt-1 block border-t border-line px-2 pt-2 text-sm text-slate-600 hover:text-ink-900 dark:border-slate-700">Configurar embudos y etapas</NuxtLink>
          </div>
        </div>
      </div>

      <!-- Filtros -->
      <div class="mt-4 flex flex-wrap items-center gap-2">
        <div class="relative">
          <span class="absolute -top-2 left-2.5 bg-slate-50 px-1 text-[11px] text-slate-600 dark:bg-slate-950">Responsable</span>
          <select v-model="sellerId" class="input w-48"><option value="">Todos</option><option v-for="s in crm.sellers" :key="s.id" :value="s.id">{{ s.name }}</option></select>
        </div>
        <div class="relative" data-pop>
          <button class="input flex w-64 items-center justify-between text-slate-600" @click="showDates = !showDates">{{ dateLabel }}<CalendarDays class="size-4" /></button>
          <div v-if="showDates" class="card absolute left-0 z-30 mt-1 grid w-64 gap-2 p-3 shadow-lg">
            <label class="text-xs">Desde<input v-model="from" type="date" class="input mt-1" /></label>
            <label class="text-xs">Hasta<input v-model="to" type="date" class="input mt-1" /></label>
            <div class="flex justify-between"><button class="text-xs text-slate-500 hover:underline" @click="from = ''; to = ''; periodLabel = 'Períodos'">Limpiar</button><button class="text-xs font-semibold text-brand-700" @click="showDates = false">Aplicar</button></div>
          </div>
        </div>
        <div class="relative" data-pop>
          <button class="btn-outline font-medium" @click="showPeriods = !showPeriods">{{ periodLabel }}<ChevronDown class="size-3.5" /></button>
          <div v-if="showPeriods" class="card absolute left-0 z-30 mt-1 w-48 py-1 shadow-lg">
            <button v-for="p in PERIODS" :key="p.label" class="block w-full px-3 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="setPeriod(p)">{{ p.label }}</button>
          </div>
        </div>
        <button class="btn-outline font-medium" @click="newestFirst = !newestFirst">
          <ArrowDown v-if="newestFirst" class="size-4" /><ArrowUp v-else class="size-4" />{{ newestFirst ? 'Más nuevas primero' : 'Más antiguas primero' }}
        </button>
      </div>
    </div>

    <div class="space-y-5 px-6 py-5">
      <!-- KPIs -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="card p-4"><p class="text-xs text-slate-500">Abiertas</p><p class="text-2xl font-bold text-ink-900 dark:text-white">{{ open.length }}</p></div>
        <div class="card p-4"><p class="text-xs text-slate-500">Valor en juego</p><p class="text-2xl font-bold text-emerald-600">{{ money(open.reduce((s, o) => s + o.amount, 0)) }}</p></div>
        <div class="card p-4"><p class="text-xs text-slate-500">Ganadas</p><p class="text-2xl font-bold text-emerald-600">{{ won.length }}</p><p class="text-xs text-slate-500">{{ money(won.reduce((s, o) => s + o.amount, 0)) }}</p></div>
        <div class="card p-4"><p class="text-xs text-slate-500">Perdidas</p><p class="text-2xl font-bold text-red-600">{{ lost.length }}</p><p v-if="lost.length" class="text-xs text-slate-500">{{ money(lost.reduce((s, o) => s + o.amount, 0)) }}</p></div>
      </div>

      <!-- Tablero -->
      <div v-if="view === 'tablero'" class="overflow-x-auto pb-2">
        <div class="flex gap-3">
          <div v-for="s in pl?.stages" :key="s.id" class="card flex min-w-[180px] flex-1 flex-col overflow-hidden border-t-4 transition"
            :style="{ borderTopColor: s.color }" :class="over === s.id && 'ring-2 ring-brand-500'"
            @dragover.prevent="over = s.id" @dragleave="over = null" @drop="drop(s.id)">
            <div class="flex items-center gap-2 border-b border-line px-4 py-3 dark:border-slate-800">
              <p class="flex-1 font-semibold text-ink-900 dark:text-white">{{ s.name }}</p>
              <span class="rounded-md bg-slate-100 px-1.5 text-xs dark:bg-slate-800">{{ inStage(s.id).length }}</span>
              <button class="text-slate-500 hover:text-ink-900" :aria-label="`Nueva oportunidad en ${s.name}`" @click="openNew(s.id)"><Plus class="size-4" /></button>
            </div>
            <div class="flex min-h-24 flex-1 flex-col gap-2 bg-slate-50/60 p-2.5 dark:bg-slate-900">
              <p v-if="!inStage(s.id).length" class="py-4 text-center text-xs text-slate-400">Sin oportunidades</p>
              <div v-for="o in inStage(s.id)" :key="o.id" draggable="true" class="cursor-grab rounded-lg border border-line bg-white p-3 shadow-sm active:cursor-grabbing dark:border-slate-700 dark:bg-slate-800"
                @dragstart="dragging = o.id">
                <div class="flex items-start gap-1">
                  <p class="flex-1 font-semibold text-ink-900 dark:text-white">{{ o.title }}</p>
                  <GripVertical class="size-4 shrink-0 text-slate-300" />
                </div>
                <p class="text-xs text-slate-500">{{ client(o.clientId)?.name }}</p>
                <div class="mt-2 flex items-center justify-between text-xs">
                  <span class="font-bold text-ink-900 dark:text-white">{{ money(o.amount) }}</span>
                  <span :class="o.closeDate < todayIso() && o.status === 'Abierta' ? 'text-red-600' : 'text-slate-500'">{{ o.closeDate }}</span>
                </div>
                <div class="mt-2 flex items-center justify-between border-t border-line pt-2 text-xs dark:border-slate-700">
                  <span class="text-slate-500">{{ seller(o.sellerId) }}</span>
                  <StatusBadge v-if="o.status === 'Ganada'" status="Ganada" />
                  <span v-else class="flex gap-2">
                    <button class="text-emerald-600" title="Marcar ganada" @click="moveTo(o, lastStageId!)"><Trophy class="size-4" /></button>
                    <button class="text-red-500" title="Marcar perdida" @click="lose(o)"><XCircle class="size-4" /></button>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Lista -->
      <div v-else class="card overflow-x-auto p-5">
        <table class="table-theme w-full text-sm">
          <thead><tr><th>Oportunidad</th><th>Cliente</th><th>Etapa</th><th class="!text-right">Monto</th><th>Responsable</th><th>Creación</th><th>Cierre</th><th>Estado</th></tr></thead>
          <tbody>
            <tr v-for="o in filtered" :key="o.id">
              <td class="font-semibold text-ink-900 dark:text-white">{{ o.title }}</td>
              <td>{{ client(o.clientId)?.name }}</td>
              <td>
                <select :value="o.stageId" class="input h-8 w-44 text-xs" :disabled="o.status === 'Perdida'" @change="moveTo(o, ($event.target as HTMLSelectElement).value)">
                  <option v-for="s in pl?.stages" :key="s.id" :value="s.id">{{ s.name }}</option>
                </select>
              </td>
              <td class="text-right font-semibold">{{ money(o.amount) }}</td>
              <td>{{ seller(o.sellerId) }}</td>
              <td>{{ o.createdAt }}</td>
              <td>{{ o.closeDate }}</td>
              <td><StatusBadge :status="o.status" /></td>
            </tr>
            <tr v-if="!filtered.length"><td colspan="8" class="py-10 text-center text-slate-500">Sin oportunidades para estos filtros.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <AppModal v-if="showNew" title="Nueva oportunidad" @close="showNew = false">
      <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
        <div class="col-span-2"><label class="label">Título *</label><input v-model="f.title" class="input" placeholder="Ej.: Ortodoncia invisible" /></div>
        <div class="col-span-2"><label class="label">Cliente *</label><select v-model="f.clientId" class="input"><option value="" disabled>Selecciona un cliente</option><option v-for="c in crm.clients" :key="c.id" :value="c.id">{{ c.name }}</option></select></div>
        <div><label class="label">Monto (S/)</label><input v-model.number="f.amount" type="number" min="0" class="input" /></div>
        <div><label class="label">Cierre estimado</label><input v-model="f.closeDate" type="date" class="input" /></div>
        <div><label class="label">Etapa</label><select v-model="f.stageId" class="input"><option v-for="s in pl?.stages" :key="s.id" :value="s.id">{{ s.name }}</option></select></div>
        <div><label class="label">Responsable</label><select v-model="f.sellerId" class="input"><option v-for="s in crm.sellers" :key="s.id" :value="s.id">{{ s.name }}</option></select></div>
        <div class="col-span-2 flex justify-end gap-2"><button type="button" class="btn-outline" @click="showNew = false">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>
  </div>
</template>
