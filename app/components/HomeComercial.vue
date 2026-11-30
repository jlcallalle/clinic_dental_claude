<script setup lang="ts">
// Inicio › pestaña Comercial: embudo comercial con datos del CRM (Comercial y CRM)
import { Kanban, ArrowDown } from 'lucide-vue-next'
import { wonStageId } from '~/composables/useCrm'
import { isoDate } from '~/utils/format'

const { crm, seller } = useCrm()

const S = (n: number) => 'S/ ' + Math.round(n).toLocaleString('es-PE')
const pipelineId = ref(crm.value.pipelines[0]?.id ?? '')
const pl = computed(() => crm.value.pipelines.find(p => p.id === pipelineId.value))
const PERIODOS = { mes: 'Este mes', trimestre: 'Este trimestre', anio: 'Este año', todo: 'Todo' } as const
const periodo = ref<keyof typeof PERIODOS>('anio')
const desde = computed(() => {
  const h = new Date()
  if (periodo.value === 'mes') return isoDate(new Date(h.getFullYear(), h.getMonth(), 1))
  if (periodo.value === 'trimestre') return isoDate(new Date(h.getFullYear(), Math.floor(h.getMonth() / 3) * 3, 1))
  if (periodo.value === 'anio') return isoDate(new Date(h.getFullYear(), 0, 1))
  return ''
})
const enPeriodo = (f: string) => !desde.value || f >= desde.value

// Oportunidades del pipeline en el período (por fecha de creación)
const opps = computed(() => crm.value.opportunities.filter(o => o.pipelineId === pipelineId.value && enPeriodo(o.createdAt)))
const abiertas = computed(() => opps.value.filter(o => o.status === 'Abierta'))
const ganadas = computed(() => opps.value.filter(o => o.status === 'Ganada'))
const perdidas = computed(() => opps.value.filter(o => o.status === 'Perdida'))
const suma = (l: { amount: number }[]) => l.reduce((s, o) => s + o.amount, 0)
const tasaCierre = computed(() => { const c = ganadas.value.length + perdidas.value.length; return c ? Math.round((ganadas.value.length / c) * 100) : 0 })
const ticket = computed(() => (ganadas.value.length ? suma(ganadas.value) / ganadas.value.length : 0))

// Conversión por etapa: cuántas oportunidades llegaron al menos a cada etapa
const etapas = computed(() => {
  const st = pl.value?.stages ?? []
  const ganada = wonStageId(pl.value)
  const idx = (o: typeof opps.value[number]) => (o.status === 'Ganada' ? st.findIndex(s => s.id === ganada) : st.findIndex(s => s.id === o.stageId))
  const llegaron = st.map((_, i) => opps.value.filter(o => idx(o) >= i).length)
  const max = Math.max(1, ...llegaron)
  return st.map((s, i) => {
    const actuales = opps.value.filter(o => (o.status === 'Ganada' ? s.id === ganada : o.stageId === s.id))
    const sig = llegaron[i + 1]
    const avanza = i < st.length - 1 && llegaron[i] ? Math.round(((sig ?? 0) / llegaron[i]!) * 100) : null
    return { ...s, n: llegaron[i]!, monto: suma(actuales), ancho: (llegaron[i]! / max) * 100, avanza }
  })
})
const conversionGlobal = computed(() => (opps.value.length ? Math.round((ganadas.value.length / opps.value.length) * 100) : 0))
const cicloPromedio = computed(() => {
  if (!ganadas.value.length) return 0
  const dias = ganadas.value.map(o => Math.max(0, (Date.parse(o.closeDate) - Date.parse(o.createdAt)) / 864e5))
  return Math.round(dias.reduce((a, b) => a + b, 0) / dias.length)
})

// Captación (leads)
const totalContactos = computed(() => crm.value.leads.length)
const nuevos = computed(() => crm.value.leads.filter(l => enPeriodo(l.createdAt)).length)
const sinOportunidad = computed(() => crm.value.clients.filter(c => !crm.value.opportunities.some(o => o.clientId === c.id && o.status === 'Abierta')).length)
const leadsPeriodo = computed(() => crm.value.leads.filter(l => enPeriodo(l.createdAt)))
const scorePromedio = computed(() => (leadsPeriodo.value.length ? Math.round(leadsPeriodo.value.reduce((s, l) => s + (l.score ?? 0), 0) / leadsPeriodo.value.length) : 0))

// Por responsable
const porResponsable = computed(() => {
  const ids = [...new Set(opps.value.map(o => o.sellerId))]
  return ids.map((id) => {
    const mias = opps.value.filter(o => o.sellerId === id)
    const g = mias.filter(o => o.status === 'Ganada'), p = mias.filter(o => o.status === 'Perdida'), a = mias.filter(o => o.status === 'Abierta')
    return { id, nombre: id ? seller(id) : 'Sin asignar', abiertas: a.length, enJuego: suma(a), ganadas: g.length, valorGanado: suma(g),
      cierre: g.length + p.length ? Math.round((g.length / (g.length + p.length)) * 100) : null }
  }).sort((x, y) => y.valorGanado - x.valorGanado || y.enJuego - x.enJuego)
})

</script>

<template>
  <div>
    <div class="flex flex-wrap items-end gap-3">
      <div class="mr-auto"><h2 class="text-lg font-semibold">Embudo comercial</h2><p class="text-sm text-slate-500">Oportunidades, conversión por etapa y captación de contactos.</p></div>
      <div class="relative"><label class="absolute -top-2 left-2.5 bg-slate-50 px-1 text-[11px] text-slate-600 dark:bg-slate-950" for="hc-pl">Pipeline</label>
        <select id="hc-pl" v-model="pipelineId" class="input h-11 w-44"><option v-for="p in crm.pipelines" :key="p.id" :value="p.id">{{ p.name }}</option></select></div>
      <div class="relative"><label class="absolute -top-2 left-2.5 bg-slate-50 px-1 text-[11px] text-slate-600 dark:bg-slate-950" for="hc-per">Período</label>
        <select id="hc-per" v-model="periodo" class="input h-11 w-40"><option v-for="(l, k) in PERIODOS" :key="k" :value="k">{{ l }}</option></select></div>
      <NuxtLink to="/comercial/oportunidades" class="btn-outline h-11 rounded-full"><Kanban class="size-4" />Tablero</NuxtLink>
    </div>

    <!-- KPIs -->
    <div class="mt-5 grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Abiertas</p><p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ abiertas.length }}</p></div>
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Valor en juego</p><p class="mt-1 text-2xl font-semibold text-emerald-600">{{ S(suma(abiertas)) }}</p></div>
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Ganadas</p><p class="mt-1 text-2xl font-semibold text-emerald-600">{{ ganadas.length }}</p><p class="text-xs text-slate-500">{{ S(suma(ganadas)) }}</p></div>
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Tasa de cierre</p><p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ tasaCierre }}%</p><p class="text-xs text-slate-500">{{ perdidas.length }} perdidas</p></div>
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Ticket promedio</p><p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ S(ticket) }}</p></div>
    </div>

    <!-- Conversión por etapa -->
    <div class="card mt-5 p-6">
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="mr-auto text-base font-semibold">Conversión por etapa</h3>
        <span class="text-xs text-slate-500">{{ conversionGlobal }}% de conversión global · ciclo promedio {{ cicloPromedio }} días</span>
      </div>
      <div class="mt-4 space-y-1">
        <template v-for="(e, i) in etapas" :key="e.id">
          <div class="grid items-center gap-3 sm:grid-cols-[150px_1fr]">
            <div><p class="text-sm font-medium">{{ e.name }}</p><p class="text-xs text-slate-500">{{ S(e.monto) }}</p></div>
            <div class="h-7 rounded-lg bg-slate-100 dark:bg-slate-800">
              <div class="flex h-full min-w-7 items-center rounded-lg px-2.5 text-xs font-bold text-white" :style="{ width: `${e.ancho}%`, background: e.color }">{{ e.n }}</div>
            </div>
          </div>
          <p v-if="i < etapas.length - 1" class="flex items-center gap-1.5 pl-[162px] text-xs text-slate-500">
            <ArrowDown class="size-3.5" />
            <template v-if="e.avanza !== null">{{ e.avanza }}% avanza <span class="text-red-500">· {{ 100 - e.avanza }}% se cae</span></template>
            <template v-else>— avanza</template>
          </p>
        </template>
        <p v-if="!etapas.length" class="text-sm text-slate-500">Este pipeline no tiene etapas.</p>
      </div>
    </div>

    <!-- Captación -->
    <h3 class="mt-6 text-base font-semibold">Captación</h3>
    <div class="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Total contactos</p><p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ totalContactos }}</p></div>
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Nuevos del período</p><p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ nuevos }}</p></div>
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Sin oportunidad</p><p class="mt-1 text-2xl font-semibold text-amber-600">{{ sinOportunidad }}</p><p class="text-xs text-slate-500">Clientes sin negocio abierto</p></div>
      <div class="card p-5"><p class="text-xs uppercase text-slate-500">Score promedio</p><p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ scorePromedio }}</p></div>
    </div>

    <!-- Por responsable -->
    <div class="card mt-5 p-6">
      <h3 class="text-base font-semibold">Por responsable</h3>
      <table class="mt-3 w-full text-sm">
        <thead class="text-xs uppercase text-slate-500"><tr class="border-b border-line dark:border-slate-800">
          <th class="py-2 text-left font-medium">Responsable</th><th class="text-right font-medium">Abiertas</th><th class="text-right font-medium">En juego</th>
          <th class="text-right font-medium">Ganadas</th><th class="text-right font-medium">Valor ganado</th><th class="text-right font-medium">Cierre</th>
        </tr></thead>
        <tbody>
          <tr v-for="r in porResponsable" :key="r.id" class="border-b border-[#edf1f5] last:border-0 dark:border-slate-800">
            <td class="py-2.5">{{ r.nombre }}</td><td class="text-right">{{ r.abiertas }}</td><td class="text-right">{{ S(r.enJuego) }}</td>
            <td class="text-right">{{ r.ganadas }}</td><td class="text-right">{{ S(r.valorGanado) }}</td>
            <td class="text-right" :class="r.cierre !== null && 'text-indigo-600'">{{ r.cierre === null ? '—' : `${r.cierre}%` }}</td>
          </tr>
          <tr v-if="!porResponsable.length"><td colspan="6" class="py-6 text-center text-slate-500">No hay oportunidades en este período.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
