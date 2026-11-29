<script setup lang="ts">
import { TrendingUp, Trophy, Percent, Wallet } from 'lucide-vue-next'
import { money, todayIso } from '~/utils/format'
import { quoteTotal } from '~/composables/useCrm'

const { crm, seller, client, pipeline } = useCrm()
const pipelineId = ref(crm.value.pipelines[0]?.id ?? '')
const pl = computed(() => pipeline(pipelineId.value))

const opps = computed(() => crm.value.opportunities.filter(o => o.pipelineId === pipelineId.value))
const open = computed(() => opps.value.filter(o => o.status === 'Abierta'))
const won = computed(() => crm.value.opportunities.filter(o => o.status === 'Ganada'))
const lost = computed(() => crm.value.opportunities.filter(o => o.status === 'Perdida'))
const winRate = computed(() => { const c = won.value.length + lost.value.length; return c ? Math.round((won.value.length / c) * 100) : 0 })
const weighted = computed(() => open.value.reduce((s, o) => {
  const st = pl.value?.stages.find(x => x.id === o.stageId); return s + o.amount * ((st?.probability ?? 0) / 100)
}, 0))

const byStage = computed(() => (pl.value?.stages ?? []).map(st => {
  const list = open.value.filter(o => o.stageId === st.id)
  return { ...st, count: list.length, amount: list.reduce((s, o) => s + o.amount, 0) }
}))
const maxStage = computed(() => Math.max(1, ...byStage.value.map(s => s.amount)))

const ranking = computed(() => crm.value.sellers.map(s => {
  const mine = crm.value.opportunities.filter(o => o.sellerId === s.id)
  return {
    ...s, open: mine.filter(o => o.status === 'Abierta').reduce((a, o) => a + o.amount, 0),
    won: mine.filter(o => o.status === 'Ganada').reduce((a, o) => a + o.amount, 0),
    quotes: crm.value.quotes.filter(q => q.sellerId === s.id).length,
  }
}).sort((a, b) => b.won + b.open - (a.won + a.open)))

const sources = computed(() => {
  const m: Record<string, number> = {}
  for (const l of crm.value.leads) m[l.source] = (m[l.source] ?? 0) + 1
  return Object.entries(m).sort((a, b) => b[1] - a[1])
})
const maxSource = computed(() => Math.max(1, ...sources.value.map(s => s[1])))
const recent = computed(() => [...crm.value.opportunities].filter(o => o.status !== 'Abierta').sort((a, b) => b.closeDate.localeCompare(a.closeDate)).slice(0, 5))
</script>

<template>
  <div>
    <PageHeader section="Consola de ventas" title="Consola de ventas" subtitle="Resumen del embudo, del equipo comercial y del origen de los leads.">
      <template #actions>
        <select v-model="pipelineId" class="input w-56"><option v-for="p in crm.pipelines" :key="p.id" :value="p.id">Embudo: {{ p.name }}</option></select>
      </template>
    </PageHeader>

    <div class="space-y-5 px-6 py-5">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard :icon="Wallet" label="En embudo" :value="money(open.reduce((s, o) => s + o.amount, 0))" :sub="`${open.length} oportunidades abiertas`" tone="teal" />
        <KpiCard :icon="TrendingUp" label="Pronóstico ponderado" :value="money(weighted)" sub="Monto × probabilidad de la etapa" tone="purple" />
        <KpiCard :icon="Trophy" label="Ganado" :value="money(won.reduce((s, o) => s + o.amount, 0))" :sub="`${won.length} oportunidades`" tone="orange" />
        <KpiCard :icon="Percent" label="Tasa de cierre" :value="`${winRate}%`" :sub="`${won.length} ganadas · ${lost.length} perdidas`" tone="pink" />
      </div>

      <div class="grid gap-5 xl:grid-cols-2">
        <div class="card p-5">
          <h2 class="text-lg font-bold">Embudo por etapa</h2>
          <div class="mt-4 space-y-3">
            <div v-for="s in byStage" :key="s.id">
              <div class="flex justify-between text-sm"><span class="font-medium">{{ s.name }} <span class="text-slate-400">· {{ s.probability }}%</span></span><span>{{ s.count }} · {{ money(s.amount) }}</span></div>
              <div class="mt-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800"><div class="h-full rounded-full" :style="{ width: `${(s.amount / maxStage) * 100}%`, background: s.color }" /></div>
            </div>
          </div>
        </div>
        <div class="card p-5">
          <h2 class="text-lg font-bold">Origen de los leads</h2>
          <div class="mt-4 space-y-3">
            <div v-for="[src, n] in sources" :key="src" class="flex items-center gap-3 text-sm">
              <span class="w-28 shrink-0">{{ src }}</span>
              <div class="h-2.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-800"><div class="h-full rounded-full bg-brand-500" :style="{ width: `${(n / maxSource) * 100}%` }" /></div>
              <span class="w-6 text-right font-semibold">{{ n }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div class="card p-5">
          <h2 class="text-lg font-bold">Equipo comercial</h2>
          <table class="table-theme mt-4 w-full text-sm">
            <thead><tr><th>Vendedor</th><th class="!text-right">En curso</th><th class="!text-right">Ganado</th><th class="!text-right">Cotizaciones</th></tr></thead>
            <tbody>
              <tr v-for="r in ranking" :key="r.id"><td class="font-medium">{{ r.name }}</td><td class="text-right">{{ money(r.open) }}</td><td class="text-right font-semibold text-emerald-700">{{ money(r.won) }}</td><td class="text-right">{{ r.quotes }}</td></tr>
            </tbody>
          </table>
        </div>
        <div class="card p-5">
          <h2 class="text-lg font-bold">Últimos cierres</h2>
          <ul class="mt-3 divide-y divide-line text-sm dark:divide-slate-800">
            <li v-for="o in recent" :key="o.id" class="flex items-center gap-3 py-2.5">
              <div class="flex-1"><p class="font-medium">{{ o.title }}</p><p class="text-xs text-slate-500">{{ client(o.clientId)?.name }} · {{ seller(o.sellerId) }} · {{ o.closeDate }}</p></div>
              <span class="font-semibold">{{ money(o.amount) }}</span><StatusBadge :status="o.status" />
            </li>
          </ul>
          <p class="mt-3 text-xs text-slate-400">Cotizado este mes: {{ money(crm.quotes.filter(q => q.date.slice(0, 7) === todayIso().slice(0, 7)).reduce((s, q) => s + quoteTotal(q), 0)) }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
