<script setup lang="ts">
import { RefreshCw, Search, MoreVertical, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, Inbox, Database } from 'lucide-vue-next'

type Accion = 'creacion' | 'edicion' | 'eliminacion'
interface Evento {
  id: string; fecha: string; accion: Accion; entidad: string; entidad_id: string; usuario: string
  origen: string; ip: string; agente: string; antes: Record<string, any> | null; despues: Record<string, any> | null
}
const ACCIONES: Record<Accion, { label: string; cls: string }> = {
  creacion: { label: 'Creación', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  edicion: { label: 'Edición', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  eliminacion: { label: 'Eliminación', cls: 'bg-red-50 text-red-700 ring-red-200' },
}

// Filtros (se aplican en el servidor)
const f = reactive({ accion: '', entidad: '', entidad_id: '', usuario: '', ip: '' })
const debounced = reactive({ ...f })
let t: ReturnType<typeof setTimeout> | undefined
watch(f, () => { clearTimeout(t); t = setTimeout(() => { Object.assign(debounced, f); pagina.value = 0 }, 300) }, { deep: true })
const pagina = ref(0)
const porPagina = ref(25)
const query = computed(() => ({ ...debounced, pagina: pagina.value, porPagina: porPagina.value }))
const { data, pending, error, refresh } = await useFetch<{ total: number; items: Evento[]; backend: string }>('/api/auditoria', { query })

const total = computed(() => data.value?.total ?? 0)
const paginas = computed(() => Math.max(1, Math.ceil(total.value / porPagina.value)))
const rango = computed(() => {
  if (!total.value) return '0 of 0'
  const s = pagina.value * porPagina.value + 1
  return `${s} – ${Math.min(s + porPagina.value - 1, total.value)} of ${total.value}`
})
const fecha = (iso: string) => new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })

// Detalle
const menu = ref<string | null>(null)
const detalle = ref<Evento | null>(null)
const campos = (e: Evento) => [...new Set([...Object.keys(e.antes ?? {}), ...Object.keys(e.despues ?? {})])]
const val = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v))
const cambio = (e: Evento, k: string) => JSON.stringify(e.antes?.[k] ?? null) !== JSON.stringify(e.despues?.[k] ?? null)
</script>

<template>
  <div @click="menu = null">
    <PageHeader section="Administración" title="Auditoría" subtitle="Registro de actividad y cambios realizados por los usuarios." />

    <div class="px-6 py-5">
      <div class="mb-3 flex items-center justify-end gap-3 text-xs text-slate-500">
        <span class="flex items-center gap-1" :title="data?.backend === 'supabase' ? 'Guardado en Supabase' : 'Sin credenciales de Supabase: se guarda en .data/ de este equipo'">
          <Database class="size-3.5" />{{ data?.backend === 'supabase' ? 'Supabase' : 'Guardado local' }} · solo lectura
        </span>
        <button class="text-slate-500 hover:text-ink-900" title="Refrescar" aria-label="Refrescar" @click="refresh()"><RefreshCw class="size-4" :class="pending && 'animate-spin'" /></button>
      </div>
      <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">No se pudo cargar la auditoría: {{ error.statusMessage || error.message }}</p>

      <div class="card overflow-x-auto">
        <table class="w-full min-w-[1100px] text-sm">
          <thead class="text-left text-xs font-semibold uppercase text-[#253047] dark:text-slate-200">
            <tr class="bg-slate-200 dark:bg-slate-800">
              <th class="px-4 py-3.5">Fecha</th><th class="px-4 py-3.5">Acción</th><th class="px-4 py-3.5">Entidad</th><th class="px-4 py-3.5">ID</th>
              <th class="px-4 py-3.5">Usuario</th><th class="px-4 py-3.5">Origen</th><th class="px-4 py-3.5">IP</th><th class="px-4 py-3.5 text-right">Acciones</th>
            </tr>
            <tr class="border-b border-line normal-case dark:border-slate-800">
              <th />
              <th class="px-2 py-2.5 font-normal">
                <select v-model="f.accion" class="input h-10 w-40"><option value="">Buscar por Acción</option><option v-for="(a, k) in ACCIONES" :key="k" :value="k">{{ a.label }}</option></select>
              </th>
              <th v-for="[k, ph] in [['entidad', 'Entidad'], ['entidad_id', 'ID'], ['usuario', 'Usuario']]" :key="k" class="px-2 py-2.5 font-normal">
                <div class="relative w-40"><input v-model="(f as any)[k]" class="input h-10 pr-9" :placeholder="`Buscar por ${ph}`" /><Search class="absolute right-3 top-3 size-4 text-slate-500" /></div>
              </th>
              <th />
              <th class="px-2 py-2.5 font-normal"><div class="relative w-52"><input v-model="f.ip" class="input h-10 pr-9" placeholder="Buscar por IP" /><Search class="absolute right-3 top-3 size-4 text-slate-500" /></div></th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in data?.items" :key="e.id" class="border-b border-[#edf1f5] even:bg-slate-50/60 dark:border-slate-800 dark:even:bg-slate-800/30">
              <td class="whitespace-nowrap px-4 py-3">{{ fecha(e.fecha) }}</td>
              <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1" :class="ACCIONES[e.accion].cls"><span class="size-1.5 rounded-full bg-current" />{{ ACCIONES[e.accion].label }}</span></td>
              <td class="px-4 py-3">{{ e.entidad }}</td>
              <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500" :title="e.entidad_id">{{ e.entidad_id.length > 10 ? e.entidad_id.slice(0, 8) + '…' : e.entidad_id }}</td>
              <td class="px-4 py-3">{{ e.usuario }}</td>
              <td class="whitespace-nowrap px-4 py-3">{{ e.origen }}</td>
              <td class="max-w-52 truncate px-4 py-3" :title="e.ip">{{ e.ip || '—' }}</td>
              <td class="relative px-4 py-3 text-right">
                <button class="rounded p-1 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Acciones" @click.stop="menu = menu === e.id ? null : e.id"><MoreVertical class="size-4" /></button>
                <div v-if="menu === e.id" class="card absolute right-4 z-20 mt-1 w-40 py-1 text-left shadow-lg" @click.stop>
                  <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="detalle = e; menu = null">Ver detalle</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!data?.items.length && !pending" class="flex flex-col items-center py-12 text-center">
          <Inbox class="size-7 text-slate-500" />
          <p class="mt-2 font-semibold text-ink-900 dark:text-white">No hay datos para mostrar</p>
          <p class="text-sm text-slate-500">Los cambios que se hagan en el sistema aparecerán aquí.</p>
        </div>
      </div>

      <div class="mt-4 flex items-center gap-4 px-4 text-sm text-slate-700 dark:text-slate-300">
        <span>Items per page:</span>
        <select v-model.number="porPagina" class="input w-20" @change="pagina = 0"><option>10</option><option>25</option><option>50</option><option>100</option></select>
        <span>{{ rango }}</span>
        <button :disabled="pagina === 0" class="disabled:opacity-30" aria-label="Primera página" @click="pagina = 0"><ChevronsLeft class="size-5" /></button>
        <button :disabled="pagina === 0" class="disabled:opacity-30" aria-label="Página anterior" @click="pagina--"><ChevronLeft class="size-5" /></button>
        <button :disabled="pagina >= paginas - 1" class="disabled:opacity-30" aria-label="Página siguiente" @click="pagina++"><ChevronRight class="size-5" /></button>
        <button :disabled="pagina >= paginas - 1" class="disabled:opacity-30" aria-label="Última página" @click="pagina = paginas - 1"><ChevronsRight class="size-5" /></button>
      </div>
    </div>

    <AppModal v-if="detalle" :title="`${ACCIONES[detalle.accion].label} · ${detalle.entidad}`" wide @close="detalle = null">
      <dl class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        <div><dt class="text-xs text-slate-500">Fecha</dt><dd>{{ fecha(detalle.fecha) }}</dd></div>
        <div><dt class="text-xs text-slate-500">Usuario</dt><dd>{{ detalle.usuario }}</dd></div>
        <div><dt class="text-xs text-slate-500">IP</dt><dd class="break-all">{{ detalle.ip || '—' }}</dd></div>
        <div class="col-span-2 sm:col-span-3"><dt class="text-xs text-slate-500">ID</dt><dd class="break-all font-mono text-xs">{{ detalle.entidad_id || '—' }}</dd></div>
        <div class="col-span-2 sm:col-span-3"><dt class="text-xs text-slate-500">Navegador</dt><dd class="break-all text-xs text-slate-500">{{ detalle.agente || '—' }}</dd></div>
      </dl>
      <table class="mt-5 w-full table-fixed text-sm">
        <thead class="bg-slate-200 text-left text-xs font-semibold uppercase text-[#253047] dark:bg-slate-800 dark:text-slate-200">
          <tr><th class="w-1/4 px-3 py-2">Campo</th><th class="px-3 py-2">Antes</th><th class="px-3 py-2">Después</th></tr>
        </thead>
        <tbody>
          <tr v-for="k in campos(detalle)" :key="k" class="border-b border-[#edf1f5] align-top dark:border-slate-800" :class="detalle.accion === 'edicion' && cambio(detalle, k) && 'bg-amber-50/60 dark:bg-amber-900/10'">
            <td class="px-3 py-2 font-medium">{{ k }}</td>
            <td class="break-words px-3 py-2 text-slate-600">{{ val(detalle.antes?.[k]) }}</td>
            <td class="break-words px-3 py-2">{{ val(detalle.despues?.[k]) }}</td>
          </tr>
        </tbody>
      </table>
      <p class="mt-3 text-xs text-slate-400">Las contraseñas, hashes y claves nunca se guardan en la auditoría.</p>
    </AppModal>
  </div>
</template>
