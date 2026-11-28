<script setup lang="ts">
import { Plus, RefreshCw, Search, MoreVertical, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-vue-next'

const { db } = useClinic()
const f = reactive({ name: '', hc: '', doc: '', phone: '', status: '' })
const perPage = ref(25)
const page = ref(0)
const menu = ref<string | null>(null)

const rows = computed(() => {
  const has = (v: string, q: string) => v.toLowerCase().includes(q.trim().toLowerCase())
  return db.value.patients
    .filter(p => has(`${p.firstName} ${p.lastName}`, f.name) && has(p.hc, f.hc) && has(`${p.docType} ${p.docNumber}`, f.doc)
      && has(p.phone, f.phone) && (!f.status || p.status === f.status))
    .sort((a, b) => a.hc.localeCompare(b.hc))
})
watch(f, () => (page.value = 0))
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / perPage.value)))
const visible = computed(() => rows.value.slice(page.value * perPage.value, (page.value + 1) * perPage.value))
const range = computed(() => {
  if (!rows.value.length) return '0 de 0'
  const s = page.value * perPage.value + 1
  return `${s} – ${Math.min(s + perPage.value - 1, rows.value.length)} de ${rows.value.length}`
})
function toggleStatus(id: string) {
  const p = db.value.patients.find(x => x.id === id)
  if (p) p.status = p.status === 'Activo' ? 'Inactivo' : 'Activo'
  menu.value = null
}
</script>

<template>
  <div @click="menu = null">
    <PageHeader title="Pacientes" />

    <div class="px-6 py-5">
      <div class="card p-5">
        <div class="flex flex-wrap items-start gap-3">
          <div class="mr-auto">
            <h2 class="flex items-center gap-2 text-base font-bold">
              Pacientes
              <span class="rounded-md border border-line px-1.5 text-[11px] font-semibold text-slate-600">{{ db.patients.filter(p => p.status === 'Activo').length }}</span>
              <span class="rounded-md border border-line px-1.5 text-[11px] font-semibold text-slate-600">{{ rows.length }}/{{ db.patients.length }}</span>
            </h2>
            <p class="mt-0.5 text-sm text-slate-600">Personas atendidas por la clínica. El expediente clínico es independiente de la ficha de facturación.</p>
          </div>
          <button class="btn-outline" title="Limpiar filtros" @click="Object.assign(f, { name: '', hc: '', doc: '', phone: '', status: '' })"><RefreshCw class="size-4" />Limpiar filtros</button>
          <NuxtLink to="/pacientes/nuevo" class="btn-primary"><Plus class="size-4" />Nuevo paciente</NuxtLink>
        </div>

        <div class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div v-for="(k, i) in ['name', 'hc', 'doc', 'phone']" :key="k" class="relative">
            <Search class="absolute left-3 top-2.5 size-4 text-slate-400" />
            <input v-model="(f as any)[k]" class="input pl-9" :placeholder="['Buscar por paciente…', 'Buscar por N° HC…', 'Buscar por documento…', 'Buscar por teléfono…'][i]" />
          </div>
          <select v-model="f.status" class="input"><option value="">Todos los estados</option><option>Activo</option><option>Inactivo</option></select>
        </div>

        <div class="mt-5 overflow-x-auto rounded-lg">
          <table class="table-theme w-full text-sm">
            <thead>
              <tr>
                <th>Paciente</th><th>N° HC</th><th>Documento</th><th>Nacimiento</th><th>Teléfono</th><th>Estado</th><th>A cargo</th><th class="!text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in visible" :key="p.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td><NuxtLink :to="`/pacientes/${p.id}`" class="font-medium text-ink-900 hover:text-brand-700 hover:underline dark:text-white">{{ p.firstName }} {{ p.lastName }}</NuxtLink></td>
                <td>{{ p.hc }}</td>
                <td>{{ p.docType }} {{ p.docNumber }}</td>
                <td>{{ p.birthDate || '—' }}</td>
                <td>{{ p.phone || '—' }}</td>
                <td><StatusBadge :status="p.status" /></td>
                <td>{{ p.inCharge || 'Sin profesional asignado' }}</td>
                <td class="relative text-right">
                  <button class="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Acciones" @click.stop="menu = menu === p.id ? null : p.id"><MoreVertical class="size-4" /></button>
                  <div v-if="menu === p.id" class="card absolute right-4 z-20 mt-1 w-48 py-1 text-left shadow-lg" @click.stop>
                    <NuxtLink :to="`/pacientes/${p.id}`" class="block px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">Ver ficha</NuxtLink>
                    <NuxtLink :to="`/pacientes/${p.id}?tab=odontologia`" class="block px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">Odontograma</NuxtLink>
                    <NuxtLink :to="`/agenda?nueva=1&paciente=${p.id}`" class="block px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">Agendar cita</NuxtLink>
                    <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="toggleStatus(p.id)">{{ p.status === 'Activo' ? 'Desactivar' : 'Activar' }}</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!visible.length"><td colspan="8" class="py-10 text-center text-slate-500">No se encontraron pacientes.</td></tr>
            </tbody>
          </table>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span>Mostrar</span>
          <select v-model.number="perPage" class="input w-20" @change="page = 0"><option>10</option><option>25</option><option>50</option></select>
          <span>registros</span>
          <span class="mx-auto">Mostrando {{ range }}</span>
          <button :disabled="page === 0" class="btn-outline h-7 px-2 text-xs font-normal" aria-label="Primera" @click="page = 0"><ChevronsLeft class="size-4" /></button>
          <button :disabled="page === 0" class="btn-outline h-7 px-2 text-xs font-normal" @click="page--"><ChevronLeft class="size-4" />Anterior</button>
          <span>Página {{ page + 1 }} de {{ pages }}</span>
          <button :disabled="page >= pages - 1" class="btn-outline h-7 px-2 text-xs font-normal" @click="page++">Siguiente<ChevronRight class="size-4" /></button>
          <button :disabled="page >= pages - 1" class="btn-outline h-7 px-2 text-xs font-normal" aria-label="Última" @click="page = pages - 1"><ChevronsRight class="size-4" /></button>
        </div>
      </div>
    </div>
  </div>
</template>
