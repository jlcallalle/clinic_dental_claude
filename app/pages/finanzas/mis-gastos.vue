<script setup lang="ts">
import {
  Plus, RefreshCw, CalendarDays, Search, MoreVertical, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, Inbox, Paperclip, X,
  IdCard, Home, Zap, Car, Archive, Megaphone, Landmark, MoreHorizontal, Store, Database,
} from 'lucide-vue-next'
import { todayIso } from '~/utils/format'

type Tipo = 'gasto' | 'ingreso'
interface Movimiento {
  id: string; tipo: Tipo; monto: number; rubro: string; fecha: string; cuenta: string; detalle: string
  comprobante_path: string | null; comprobante_nombre: string | null; creado_en: string
}

const ICONS: Record<string, any> = {
  'Sueldos y honorarios': IdCard, Alquiler: Home, 'Servicios (luz, agua, internet)': Zap, 'Movilidad y viáticos': Car,
  'Materiales e insumos': Archive, Publicidad: Megaphone, 'Comisiones bancarias': Landmark, 'Otros gastos': MoreHorizontal,
  'Ventas y servicios': Store, 'Otros ingresos': MoreHorizontal,
}

const { data: config } = await useFetch<{ rubros: Record<Tipo, string[]>; cuentas: string[]; backend: 'supabase' | 'local' }>('/api/finanzas/config')

// Filtros (se envían al servidor)
const f = reactive({ desde: '', hasta: '', tipo: '', rubro: '', q: '' })
const qDebounced = ref('')
let t: ReturnType<typeof setTimeout> | undefined
watch(() => f.q, v => { clearTimeout(t); t = setTimeout(() => (qDebounced.value = v), 300) })
const query = computed(() => ({ desde: f.desde, hasta: f.hasta, tipo: f.tipo, rubro: f.rubro, q: qDebounced.value }))
const { data, pending, error: loadError, refresh } = await useFetch<Movimiento[]>('/api/finanzas/movimientos', { query, default: () => [] })
const showRange = ref(false)
const allRubros = computed(() => f.tipo ? config.value?.rubros[f.tipo as Tipo] ?? [] : [...(config.value?.rubros.gasto ?? []), ...(config.value?.rubros.ingreso ?? [])])
watch(() => f.tipo, () => { if (f.rubro && !allRubros.value.includes(f.rubro)) f.rubro = '' })
function clearFilters() { Object.assign(f, { desde: '', hasta: '', tipo: '', rubro: '', q: '' }); qDebounced.value = ''; refresh() }

// Paginación
const perPage = ref(10)
const page = ref(0)
watch(query, () => (page.value = 0))
const rows = computed(() => data.value ?? [])
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / perPage.value)))
const visible = computed(() => rows.value.slice(page.value * perPage.value, (page.value + 1) * perPage.value))
const range = computed(() => {
  if (!rows.value.length) return '0 of 0'
  const s = page.value * perPage.value + 1
  return `${s} – ${Math.min(s + perPage.value - 1, rows.value.length)} of ${rows.value.length}`
})
const money = (n: number) => 'S/ ' + Number(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fecha = (iso: string) => iso.split('-').reverse().join('/')
const totales = computed(() => rows.value.reduce((t, m) => (m.tipo === 'ingreso' ? { ...t, ing: t.ing + Number(m.monto) } : { ...t, gas: t.gas + Number(m.monto) }), { ing: 0, gas: 0 }))

// Modal registrar / editar
const modal = ref<null | { id?: string; tipo: Tipo; monto: string; rubro: string; fecha: string; cuenta: string; detalle: string; comprobante_nombre?: string | null }>(null)
const archivo = ref<File | null>(null)
const saving = ref(false)
const formError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
function abrir(tipo: Tipo) {
  modal.value = { tipo, monto: '', rubro: '', fecha: todayIso(), cuenta: config.value?.cuentas[0] ?? 'Caja (efectivo)', detalle: '' }
  archivo.value = null; formError.value = ''
}
function editar(m: Movimiento) {
  modal.value = { id: m.id, tipo: m.tipo, monto: String(m.monto), rubro: m.rubro, fecha: m.fecha, cuenta: m.cuenta, detalle: m.detalle, comprobante_nombre: m.comprobante_nombre }
  archivo.value = null; formError.value = ''; menu.value = null
}
watch(() => modal.value?.tipo, (tipo, old) => { if (modal.value && old && tipo !== old) modal.value.rubro = '' })
const puedeGuardar = computed(() => !!modal.value && Number(modal.value.monto) > 0 && !!modal.value.rubro && !saving.value)
function elegirArchivo(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0] ?? null
  formError.value = ''
  if (file && file.size > 5 * 1024 * 1024) { formError.value = 'El comprobante no puede superar 5 MB.'; return }
  archivo.value = file
}
const apiError = (e: any) => e?.data?.statusMessage || e?.statusMessage || 'No se pudo guardar. Intenta de nuevo.'
async function guardar() {
  if (!modal.value || !puedeGuardar.value) return
  saving.value = true; formError.value = ''
  const { id, comprobante_nombre, ...body } = modal.value
  try {
    const mov = id
      ? await $fetch<Movimiento>(`/api/finanzas/movimientos/${id}`, { method: 'PUT', body: { ...body, monto: Number(body.monto) } })
      : await $fetch<Movimiento>('/api/finanzas/movimientos', { method: 'POST', body: { ...body, monto: Number(body.monto) } })
    if (archivo.value) {
      const fd = new FormData(); fd.append('archivo', archivo.value)
      try { await $fetch(`/api/finanzas/movimientos/${mov.id}/comprobante`, { method: 'POST', body: fd }) }
      catch (e) { await refresh(); formError.value = `El movimiento se guardó, pero el comprobante no: ${apiError(e)}`; modal.value.id = mov.id; return }
    }
    modal.value = null
    await refresh()
  } catch (e) { formError.value = apiError(e) } finally { saving.value = false }
}

// Acciones de fila
const menu = ref<string | null>(null)
const adjuntarA = ref<string | null>(null)
const rowFile = ref<HTMLInputElement | null>(null)
const aviso = ref('')
function pedirComprobante(id: string) { adjuntarA.value = id; menu.value = null; rowFile.value?.click() }
async function subirComprobante(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ''
  if (!file || !adjuntarA.value) return
  const fd = new FormData(); fd.append('archivo', file)
  try { await $fetch(`/api/finanzas/movimientos/${adjuntarA.value}/comprobante`, { method: 'POST', body: fd }); aviso.value = 'Comprobante adjuntado.'; await refresh() }
  catch (err) { aviso.value = apiError(err) }
}
async function borrar(m: Movimiento) {
  menu.value = null
  if (!confirm(`¿Eliminar el ${m.tipo} de ${money(m.monto)} del ${fecha(m.fecha)}? No se puede deshacer.`)) return
  try { await $fetch(`/api/finanzas/movimientos/${m.id}`, { method: 'DELETE' }); await refresh() } catch (e) { aviso.value = apiError(e) }
}
</script>

<template>
  <div @click="menu = null; showRange = false">
    <PageHeader section="Finanzas" title="Mis gastos" subtitle="Lo que registraste tú. Adjunta el comprobante cuando lo tengas.">
      <template #actions>
        <button class="btn-outline" @click.stop="abrir('ingreso')"><Plus class="size-4" />Ingreso</button>
        <button class="btn-primary" @click.stop="abrir('gasto')"><Plus class="size-4" />Gasto</button>
      </template>
    </PageHeader>

    <div class="px-6 py-5">
      <div class="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <span class="rounded-lg bg-white px-3 py-1.5 shadow-sm dark:bg-slate-900">Ingresos <b class="text-emerald-600">{{ money(totales.ing) }}</b></span>
        <span class="rounded-lg bg-white px-3 py-1.5 shadow-sm dark:bg-slate-900">Gastos <b class="text-red-600">{{ money(totales.gas) }}</b></span>
        <span class="rounded-lg bg-white px-3 py-1.5 shadow-sm dark:bg-slate-900">Saldo <b class="text-ink-900 dark:text-white">{{ money(totales.ing - totales.gas) }}</b></span>
        <span class="ml-auto flex items-center gap-1.5 text-xs text-slate-500" :title="config?.backend === 'supabase' ? 'Datos guardados en Supabase' : 'Sin credenciales de Supabase: se guarda en .data/ de este equipo'">
          <Database class="size-3.5" />{{ config?.backend === 'supabase' ? 'Supabase' : 'Guardado local' }}
        </span>
        <button class="text-slate-500 hover:text-ink-900" title="Limpiar filtros y refrescar" aria-label="Refrescar" @click="clearFilters"><RefreshCw class="size-4" :class="pending && 'animate-spin'" /></button>
      </div>
      <p v-if="aviso" class="mb-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">{{ aviso }} <button class="ml-2 underline" @click="aviso = ''">Cerrar</button></p>
      <p v-if="loadError" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">No se pudieron cargar los movimientos: {{ loadError.statusMessage || loadError.message }}</p>

      <div class="card overflow-x-auto">
        <table class="w-full min-w-[900px] text-sm">
          <thead class="text-left text-xs font-semibold uppercase text-[#253047] dark:text-slate-200">
            <tr class="bg-slate-200 dark:bg-slate-800">
              <th class="px-4 py-3.5">Fecha</th><th class="px-4 py-3.5">Tipo</th><th class="px-4 py-3.5">Rubro</th><th class="px-4 py-3.5">Concepto</th>
              <th class="px-4 py-3.5">Cuenta</th><th class="px-4 py-3.5">Total</th><th class="px-4 py-3.5 text-right">Acciones</th>
            </tr>
            <tr class="border-b border-line normal-case dark:border-slate-800">
              <th class="relative px-2 py-2.5 font-normal">
                <button class="input flex h-10 w-44 items-center justify-between text-xs text-slate-500" @click.stop="showRange = !showRange">
                  <span>{{ f.desde ? fecha(f.desde) : 'Desde' }} – {{ f.hasta ? fecha(f.hasta) : 'Hasta' }}</span><CalendarDays class="size-4" />
                </button>
                <div v-if="showRange" class="card absolute left-2 top-full z-20 mt-1 grid w-60 gap-2 p-3 shadow-lg" @click.stop>
                  <label class="text-xs">Desde<input v-model="f.desde" type="date" class="input mt-1" /></label>
                  <label class="text-xs">Hasta<input v-model="f.hasta" type="date" class="input mt-1" :min="f.desde || undefined" /></label>
                  <div class="flex justify-between"><button class="text-xs text-slate-500 hover:underline" @click="f.desde = ''; f.hasta = ''">Limpiar</button><button class="text-xs font-semibold text-brand-700" @click="showRange = false">Aplicar</button></div>
                </div>
              </th>
              <th class="px-2 py-2.5 font-normal"><select v-model="f.tipo" class="input h-10 w-44"><option value="">Buscar por Tipo</option><option value="gasto">Egreso</option><option value="ingreso">Ingreso</option></select></th>
              <th class="px-2 py-2.5 font-normal"><select v-model="f.rubro" class="input h-10 w-52"><option value="">Buscar por Rubro</option><option v-for="r in allRubros" :key="r">{{ r }}</option></select></th>
              <th class="px-2 py-2.5 font-normal"><div class="relative w-48"><input v-model="f.q" class="input h-10 pr-9" placeholder="Buscar por Concepto" /><Search class="absolute right-3 top-3 size-4 text-slate-500" /></div></th>
              <th colspan="3" />
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in visible" :key="m.id" class="border-b border-[#edf1f5] even:bg-slate-50/60 dark:border-slate-800 dark:even:bg-slate-800/30">
              <td class="px-4 py-3">{{ fecha(m.fecha) }}</td>
              <td class="px-4 py-3">{{ m.tipo === 'gasto' ? 'Egreso' : 'Ingreso' }}</td>
              <td class="px-4 py-3">{{ m.rubro }}</td>
              <td class="px-4 py-3">
                {{ m.detalle || '—' }}
                <a v-if="m.comprobante_path" :href="`/api/finanzas/movimientos/${m.id}/comprobante`" target="_blank" rel="noopener" class="ml-1 inline-flex items-center gap-0.5 text-xs text-brand-700 hover:underline" :title="m.comprobante_nombre ?? ''"><Paperclip class="size-3" />Comprobante</a>
              </td>
              <td class="px-4 py-3">{{ m.cuenta }}</td>
              <td class="px-4 py-3" :class="m.tipo === 'gasto' ? 'text-slate-800 dark:text-slate-200' : 'text-emerald-700'">{{ money(m.monto) }}</td>
              <td class="relative px-4 py-3 text-right">
                <button class="rounded p-1 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Acciones" @click.stop="menu = menu === m.id ? null : m.id"><MoreVertical class="size-4" /></button>
                <div v-if="menu === m.id" class="card absolute right-4 z-20 mt-1 w-48 py-1 text-left shadow-lg" @click.stop>
                  <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="editar(m)">Editar</button>
                  <a v-if="m.comprobante_path" :href="`/api/finanzas/movimientos/${m.id}/comprobante`" target="_blank" rel="noopener" class="block px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800" @click="menu = null">Ver comprobante</a>
                  <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="pedirComprobante(m.id)">{{ m.comprobante_path ? 'Reemplazar comprobante' : 'Adjuntar comprobante' }}</button>
                  <button class="block w-full px-3 py-2 text-left text-red-600 hover:bg-slate-50 dark:hover:bg-slate-800" @click="borrar(m)">Eliminar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!visible.length && !pending" class="flex flex-col items-center py-12 text-center">
          <Inbox class="size-7 text-slate-500" />
          <p class="mt-2 font-semibold text-ink-900 dark:text-white">No hay datos para mostrar</p>
          <p class="text-sm text-slate-500">Registra un gasto o ingreso, o ajusta los filtros.</p>
        </div>
      </div>
      <input ref="rowFile" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" class="hidden" @change="subirComprobante" />

      <div class="mt-4 flex items-center gap-4 px-4 text-sm text-slate-700 dark:text-slate-300">
        <span>Items per page:</span>
        <select v-model.number="perPage" class="input w-20" @change="page = 0"><option>10</option><option>25</option><option>50</option></select>
        <span>{{ range }}</span>
        <button :disabled="page === 0" class="disabled:opacity-30" aria-label="Primera página" @click="page = 0"><ChevronsLeft class="size-5" /></button>
        <button :disabled="page === 0" class="disabled:opacity-30" aria-label="Página anterior" @click="page--"><ChevronLeft class="size-5" /></button>
        <button :disabled="page >= pages - 1" class="disabled:opacity-30" aria-label="Página siguiente" @click="page++"><ChevronRight class="size-5" /></button>
        <button :disabled="page >= pages - 1" class="disabled:opacity-30" aria-label="Última página" @click="page = pages - 1"><ChevronsRight class="size-5" /></button>
      </div>
    </div>

    <!-- Modal Gasto / Ingreso -->
    <Teleport to="body">
      <div v-if="modal" class="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" @mousedown.self="modal = null" @keydown.esc="modal = null">
        <form class="card w-full max-w-lg" @submit.prevent="guardar">
          <div class="flex items-center justify-between border-b border-line px-6 py-5 dark:border-slate-800">
            <h2 class="text-lg font-semibold">{{ modal.id ? 'Editar' : 'Nuevo' }} {{ modal.tipo }}</h2>
            <div class="seg">
              <button type="button" :class="modal.tipo === 'gasto' && 'on'" @click="modal.tipo = 'gasto'">Gasto</button>
              <button type="button" :class="modal.tipo === 'ingreso' && 'on'" @click="modal.tipo = 'ingreso'">Ingreso</button>
            </div>
          </div>
          <div class="space-y-5 px-6 py-5">
            <div>
              <label class="mb-1.5 block text-sm font-medium" for="monto">Monto<span class="text-red-500">*</span></label>
              <input id="monto" v-model="modal.monto" type="number" min="0.01" step="0.01" inputmode="decimal" class="input h-11" autofocus />
            </div>
            <div>
              <p class="mb-2 text-xs text-slate-500">Rubro</p>
              <div class="flex flex-wrap gap-2">
                <button v-for="r in config?.rubros[modal.tipo]" :key="r" type="button"
                  class="flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition"
                  :class="modal.rubro === r ? 'border-brand-600 bg-brand-500 text-white' : 'border-line text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'"
                  @click="modal.rubro = r"><component :is="ICONS[r] ?? MoreHorizontal" class="size-3.5" />{{ r }}</button>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div><label class="mb-1.5 block text-sm font-medium" for="fecha">Fecha</label><input id="fecha" v-model="modal.fecha" type="date" class="input h-11" required /></div>
              <div><label class="mb-1.5 block text-sm font-medium" for="cuenta">{{ modal.tipo === 'gasto' ? 'Pagado desde' : 'Cobrado en' }}</label>
                <select id="cuenta" v-model="modal.cuenta" class="input h-11"><option v-for="c in config?.cuentas" :key="c">{{ c }}</option></select></div>
            </div>
            <div><label class="mb-1.5 block text-sm font-medium" for="detalle">Detalle (opcional)</label><input id="detalle" v-model="modal.detalle" maxlength="300" class="input h-11" :placeholder="modal.tipo === 'gasto' ? 'Ej.: compra de guantes y anestesia' : 'Ej.: curación paciente Gómez'" /></div>
            <div>
              <input ref="fileInput" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" class="hidden" @change="elegirArchivo" />
              <div class="flex items-center gap-2 text-sm">
                <button type="button" class="flex items-center gap-1.5 text-indigo-600 hover:underline" @click="fileInput?.click()"><Paperclip class="size-4" />{{ archivo ? 'Cambiar comprobante' : modal.comprobante_nombre ? 'Reemplazar comprobante' : 'Adjuntar comprobante' }}</button>
                <span v-if="archivo" class="flex items-center gap-1 truncate text-slate-500">{{ archivo.name }}<button type="button" aria-label="Quitar archivo" @click="archivo = null"><X class="size-3.5" /></button></span>
                <span v-else-if="modal.comprobante_nombre" class="truncate text-slate-500">{{ modal.comprobante_nombre }}</span>
              </div>
              <p class="mt-1 text-xs text-slate-400">PDF o imagen, hasta 5 MB.</p>
            </div>
            <p v-if="formError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError }}</p>
          </div>
          <div class="flex justify-end gap-2 border-t border-line px-6 py-4 dark:border-slate-800">
            <button type="button" class="btn text-slate-700 dark:text-slate-200" @click="modal = null">Cancelar</button>
            <button class="btn-primary" :disabled="!puedeGuardar">{{ saving ? 'Guardando…' : modal.id ? 'Guardar' : 'Registrar' }}</button>
          </div>
        </form>
      </div>
    </Teleport>
  </div>
</template>
