<script setup lang="ts">
// Inicio › pestaña Finanzas: KPIs del mes, flujo de caja de 6 meses y resultado contable.
// Usa los movimientos reales de Finanzas › Mis gastos.
import { TrendingUp, TrendingDown, Wallet, FileText, Users, ArrowRight, ArrowUpRight, ArrowDownLeft } from 'lucide-vue-next'

interface Movimiento { id: string; tipo: 'gasto' | 'ingreso'; monto: number; fecha: string; rubro: string; detalle: string; creado_en: string }
const { data, pending, error } = await useFetch<Movimiento[]>('/api/finanzas/movimientos', { default: () => [] })
const { crm } = useCrm()

const S = (n: number, dec = 2) => 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: dec, maximumFractionDigits: dec })
const hoy = new Date()
const claveMes = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const mesActual = claveMes(hoy)
const suma = (list: Movimiento[], tipo: Movimiento['tipo']) => list.filter(m => m.tipo === tipo).reduce((s, m) => s + Number(m.monto), 0)

const delMes = computed(() => data.value.filter(m => m.fecha.slice(0, 7) === mesActual))
const ingresosMes = computed(() => suma(delMes.value, 'ingreso'))
const egresosMes = computed(() => suma(delMes.value, 'gasto'))
const flujo = computed(() => ingresosMes.value - egresosMes.value)

// Pipeline comercial (CRM)
const leadsActivos = computed(() => crm.value.leads.filter(l => ['Nuevo', 'Contactado', 'Calificado'].includes(l.status)).length)
const valorPipeline = computed(() => crm.value.opportunities.filter(o => o.status === 'Abierta').reduce((s, o) => s + o.amount, 0))

// Flujo de caja: últimos 6 meses
const meses = computed(() => Array.from({ length: 6 }, (_, i) => {
  const d = new Date(hoy.getFullYear(), hoy.getMonth() - 5 + i, 1)
  const k = claveMes(d)
  const list = data.value.filter(m => m.fecha.slice(0, 7) === k)
  return { k, label: d.toLocaleDateString('es-PE', { month: 'short' }).replace('.', ''), ingresos: suma(list, 'ingreso'), egresos: suma(list, 'gasto') }
}))
// Escala "bonita" del eje Y: 4 tramos iguales con valores redondos
const maxY = computed(() => {
  const m = Math.max(...meses.value.flatMap(x => [x.ingresos, x.egresos]), 0)
  if (!m) return 100
  const bruto = m / 4
  const p = 10 ** Math.floor(Math.log10(bruto))
  const paso = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10].map(f => f * p).find(v => v >= bruto)!
  return paso * 4
})
const ticks = computed(() => [0, 1, 2, 3, 4].map(i => (i * maxY.value) / 4))
const W = 520, H = 240, L = 56, B = 28, T = 10
const plotW = W - L - 8, plotH = H - B - T
const y = (v: number) => T + plotH - (v / maxY.value) * plotH
const slot = plotW / 6, barW = Math.min(30, slot / 3)

// Resultado contable (acumulado)
const totIng = computed(() => suma(data.value, 'ingreso'))
const totGas = computed(() => suma(data.value, 'gasto'))
const resultado = computed(() => totIng.value - totGas.value)
const pct = (v: number) => (totIng.value + totGas.value ? Math.round((v / (totIng.value + totGas.value)) * 100) : 0)
const R = 70, C = 2 * Math.PI * R
const arcoIng = computed(() => (totIng.value + totGas.value ? (totIng.value / (totIng.value + totGas.value)) * C : 0))
const hover = ref<string | null>(null)

// Últimos movimientos (la API ya los devuelve del más reciente al más antiguo)
const ultimos = computed(() => data.value.slice(0, 5))
const fechaCorta = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<template>
  <div>
    <p class="text-sm text-slate-500">Cifras en <b class="text-slate-700 dark:text-slate-200">S/ PEN</b> · moneda principal de la compañía</p>
    <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">No se pudieron cargar los movimientos.</p>

    <div class="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="card p-5">
        <span class="grid size-10 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><TrendingUp class="size-5" /></span>
        <p class="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Ingresos del mes</p>
        <p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ S(ingresosMes) }}</p>
      </div>
      <div class="card p-5">
        <span class="grid size-10 place-items-center rounded-lg bg-red-50 text-red-500"><TrendingDown class="size-5" /></span>
        <p class="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Egresos del mes</p>
        <p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ S(egresosMes) }}</p>
      </div>
      <div class="card p-5">
        <span class="grid size-10 place-items-center rounded-lg bg-indigo-50 text-indigo-600"><Wallet class="size-5" /></span>
        <p class="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Flujo neto del mes</p>
        <p class="mt-1 text-2xl font-semibold" :class="flujo > 0 ? 'text-emerald-600' : flujo < 0 ? 'text-red-600' : 'text-ink-900 dark:text-white'">{{ S(flujo) }}</p>
        <p class="mt-1 text-xs text-slate-400">Ingresos − egresos confirmados</p>
      </div>
      <div class="card p-5">
        <span class="grid size-10 place-items-center rounded-lg bg-sky-50 text-sky-600"><FileText class="size-5" /></span>
        <p class="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Por cobrar</p>
        <p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ S(0) }}</p>
        <p class="mt-1 text-xs text-slate-400">0 cuenta(s) por cobrar · se activa con Cobranza</p>
      </div>
      <div class="card p-5">
        <span class="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-600"><Users class="size-5" /></span>
        <p class="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Leads en pipeline</p>
        <p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ leadsActivos }}</p>
        <p class="mt-1 text-xs text-slate-400">Valor estimado {{ S(valorPipeline, 0) }}</p>
      </div>
    </div>

    <div class="mt-6 grid gap-5 xl:grid-cols-2">
      <!-- Flujo de caja -->
      <div class="card p-6">
        <div class="flex items-start justify-between gap-3">
          <div><h3 class="text-base font-semibold">Flujo de caja</h3><p class="text-xs text-slate-500">Ingresos vs. egresos confirmados · últimos 6 meses</p></div>
          <NuxtLink to="/finanzas/mis-gastos" class="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">Ver tesorería<ArrowRight class="size-4" /></NuxtLink>
        </div>
        <div class="relative mt-4">
          <svg :viewBox="`0 0 ${W} ${H}`" class="w-full" role="img" aria-label="Gráfico de barras de ingresos y egresos de los últimos 6 meses">
            <g v-for="t in ticks" :key="t">
              <line :x1="L" :x2="W - 8" :y1="y(t)" :y2="y(t)" stroke="#e2e8f0" stroke-dasharray="4 4" />
              <text :x="L - 8" :y="y(t) + 4" text-anchor="end" font-size="11" fill="#64748b">S/ {{ t.toLocaleString('es-PE') }}</text>
            </g>
            <g v-for="(m, i) in meses" :key="m.k" @mouseenter="hover = m.k" @mouseleave="hover = null">
              <rect :x="L + i * slot" :y="T" :width="slot" :height="plotH" fill="transparent" />
              <rect :x="L + i * slot + slot / 2 - barW - 2" :y="y(m.ingresos)" :width="barW" :height="Math.max(2, plotH + T - y(m.ingresos))" rx="4" fill="#22c55e" />
              <rect :x="L + i * slot + slot / 2 + 2" :y="y(m.egresos)" :width="barW" :height="Math.max(2, plotH + T - y(m.egresos))" rx="4" fill="#ef4444" />
              <text :x="L + i * slot + slot / 2" :y="H - 8" text-anchor="middle" font-size="12" fill="#475569" class="capitalize">{{ m.label }}</text>
            </g>
          </svg>
          <div v-for="(m, i) in meses" v-show="hover === m.k" :key="'t' + m.k"
            class="pointer-events-none absolute top-2 rounded-lg bg-ink-900 px-3 py-2 text-xs text-white shadow-lg"
            :style="{ left: `${Math.min(70, ((L + i * slot) / W) * 100)}%` }">
            <p class="font-semibold capitalize">{{ m.label }}</p>
            <p>Ingresos {{ S(m.ingresos) }}</p><p>Egresos {{ S(m.egresos) }}</p>
          </div>
        </div>
        <div class="mt-2 flex justify-center gap-5 text-sm">
          <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-full bg-green-500" />Ingresos</span>
          <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-full bg-red-500" />Egresos</span>
        </div>
      </div>

      <!-- Resultado contable -->
      <div class="card p-6">
        <div class="flex items-start justify-between gap-3">
          <div><h3 class="text-base font-semibold">Resultado contable</h3><p class="text-xs text-slate-500">Ingresos vs. gastos acumulados · en S/ PEN, la moneda del libro</p></div>
          <NuxtLink to="/finanzas/mis-gastos" class="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">Ver<ArrowRight class="size-4" /></NuxtLink>
        </div>
        <div class="mt-4 flex justify-center">
          <svg viewBox="0 0 200 200" width="208" height="208" role="img" :aria-label="`Ingresos ${S(totIng)}, gastos ${S(totGas)}, resultado ${S(resultado)}`">
            <circle cx="100" cy="100" :r="R" fill="none" :stroke="totIng + totGas ? '#ef4444' : '#e2e8f0'" stroke-width="26" />
            <circle v-if="arcoIng" cx="100" cy="100" :r="R" fill="none" stroke="#22c55e" stroke-width="26"
              :stroke-dasharray="`${arcoIng} ${C}`" transform="rotate(-90 100 100)" />
            <text x="100" y="100" text-anchor="middle" font-size="20" font-weight="700" :fill="resultado < 0 ? '#dc2626' : '#08122a'">{{ S(resultado, 0) }}</text>
            <text x="100" y="120" text-anchor="middle" font-size="10" fill="#64748b" letter-spacing="1">RESULTADO</text>
          </svg>
        </div>
        <ul class="mt-4 space-y-2 text-sm">
          <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-green-500" /><span class="flex-1">Ingresos</span><b>{{ S(totIng) }}</b><span class="w-10 text-right text-xs text-slate-500">{{ pct(totIng) }}%</span></li>
          <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-red-500" /><span class="flex-1">Gastos</span><b>{{ S(totGas) }}</b><span class="w-10 text-right text-xs text-slate-500">{{ pct(totGas) }}%</span></li>
        </ul>
        <p v-if="!pending && !data.length" class="mt-3 text-center text-xs text-slate-400">Aún no hay movimientos. Regístralos en Finanzas › Mis gastos.</p>
      </div>
    </div>

    <!-- Últimos movimientos -->
    <div class="mt-5 grid gap-5 xl:grid-cols-2">
      <div class="card p-6">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-semibold">Últimos movimientos</h3>
          <NuxtLink to="/finanzas/mis-gastos" class="text-sm font-medium text-indigo-600 hover:underline">Ver todos</NuxtLink>
        </div>
        <ul class="mt-4 space-y-4">
          <li v-for="m in ultimos" :key="m.id" class="flex items-center gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-full" :class="m.tipo === 'gasto' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-600'" :aria-label="m.tipo === 'gasto' ? 'Egreso' : 'Ingreso'">
              <ArrowUpRight v-if="m.tipo === 'gasto'" class="size-4" /><ArrowDownLeft v-else class="size-4" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-ink-900 dark:text-white">{{ m.detalle || m.rubro }}</p>
              <p class="text-xs text-slate-500">{{ fechaCorta(m.fecha) }}</p>
            </div>
            <span class="text-sm font-semibold" :class="m.tipo === 'gasto' ? 'text-red-600' : 'text-emerald-600'">{{ m.tipo === 'gasto' ? '−' : '+' }}{{ S(Number(m.monto)) }}</span>
          </li>
        </ul>
        <p v-if="!pending && !ultimos.length" class="mt-2 text-sm text-slate-500">Aún no hay movimientos.</p>
      </div>
    </div>
  </div>
</template>
