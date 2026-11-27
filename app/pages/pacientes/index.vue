<script setup lang="ts">
import { Plus, RefreshCw, Search, MoreVertical, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-vue-next'

const { db } = useClinic()
const showNew = ref(false)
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
    <PageHeader title="Pacientes" subtitle="Personas atendidas por la clínica. El expediente clínico es independiente de la ficha de facturación.">
      <template #actions>
        <button class="btn-primary" @click="showNew = true"><Plus class="size-4" />Nuevo paciente</button>
      </template>
    </PageHeader>

    <div class="px-8 py-6">
      <div class="mb-3 flex justify-end">
        <button class="text-slate-500 hover:text-slate-800" title="Limpiar filtros" @click="Object.assign(f, { name: '', hc: '', doc: '', phone: '', status: '' })">
          <RefreshCw class="size-4" />
        </button>
      </div>
      <div class="card overflow-visible">
        <table class="w-full text-sm">
          <thead class="bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <tr>
              <th class="px-4 py-3">Paciente</th><th class="px-4 py-3">N° HC</th><th class="px-4 py-3">Documento</th>
              <th class="px-4 py-3">Nacimiento</th><th class="px-4 py-3">Teléfono</th><th class="px-4 py-3">Estado</th>
              <th class="px-4 py-3">A cargo</th><th class="px-4 py-3 text-right">Acciones</th>
            </tr>
            <tr class="bg-white normal-case dark:bg-slate-900">
              <th v-for="(k, i) in ['name', 'hc', 'doc']" :key="k" class="px-2 py-2 font-normal">
                <div class="relative"><input v-model="(f as any)[k]" class="input pr-8" :placeholder="['Buscar por paciente', 'Buscar por N° HC', 'Buscar por documento'][i]" /><Search class="absolute right-2.5 top-2.5 size-4 text-slate-400" /></div>
              </th>
              <th />
              <th class="px-2 py-2 font-normal"><div class="relative"><input v-model="f.phone" class="input pr-8" placeholder="Buscar por teléfono" /><Search class="absolute right-2.5 top-2.5 size-4 text-slate-400" /></div></th>
              <th class="px-2 py-2 font-normal">
                <select v-model="f.status" class="input"><option value="">Todos</option><option>Activo</option><option>Inactivo</option></select>
              </th>
              <th /><th />
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="p in visible" :key="p.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td class="px-4 py-3"><NuxtLink :to="`/pacientes/${p.id}`" class="font-medium text-indigo-600 hover:underline dark:text-indigo-400">{{ p.firstName }}, {{ p.lastName }}</NuxtLink></td>
              <td class="px-4 py-3">{{ p.hc }}</td>
              <td class="px-4 py-3">{{ p.docType.toLowerCase() }} {{ p.docNumber }}</td>
              <td class="px-4 py-3">{{ p.birthDate || '—' }}</td>
              <td class="px-4 py-3">{{ p.phone || '—' }}</td>
              <td class="px-4 py-3"><StatusBadge :status="p.status" /></td>
              <td class="px-4 py-3">{{ p.inCharge || 'Sin profesional asignado' }}</td>
              <td class="relative px-4 py-3 text-right">
                <button class="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Acciones" @click.stop="menu = menu === p.id ? null : p.id"><MoreVertical class="size-4" /></button>
                <div v-if="menu === p.id" class="card absolute right-4 z-20 mt-1 w-48 py-1 text-left" @click.stop>
                  <NuxtLink :to="`/pacientes/${p.id}`" class="block px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">Ver ficha</NuxtLink>
                  <NuxtLink :to="`/pacientes/${p.id}?tab=odontologia`" class="block px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">Odontograma</NuxtLink>
                  <NuxtLink :to="`/agenda?nueva=1&paciente=${p.id}`" class="block px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">Agendar cita</NuxtLink>
                  <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="toggleStatus(p.id)">{{ p.status === 'Activo' ? 'Desactivar' : 'Activar' }}</button>
                </div>
              </td>
            </tr>
            <tr v-if="!visible.length"><td colspan="8" class="px-4 py-10 text-center text-slate-500">No se encontraron pacientes.</td></tr>
          </tbody>
        </table>
      </div>

      <div class="mt-4 flex items-center gap-4 text-sm text-slate-600">
        <span>Filas por página</span>
        <select v-model.number="perPage" class="input w-20" @change="page = 0"><option>10</option><option>25</option><option>50</option></select>
        <span>{{ range }}</span>
        <button :disabled="page === 0" class="disabled:opacity-30" aria-label="Primera" @click="page = 0"><ChevronsLeft class="size-5" /></button>
        <button :disabled="page === 0" class="disabled:opacity-30" aria-label="Anterior" @click="page--"><ChevronLeft class="size-5" /></button>
        <button :disabled="page >= pages - 1" class="disabled:opacity-30" aria-label="Siguiente" @click="page++"><ChevronRight class="size-5" /></button>
        <button :disabled="page >= pages - 1" class="disabled:opacity-30" aria-label="Última" @click="page = pages - 1"><ChevronsRight class="size-5" /></button>
      </div>
    </div>

    <AppModal v-if="showNew" title="Nuevo paciente" wide @close="showNew = false">
      <PatientForm @cancel="showNew = false" @saved="id => navigateTo(`/pacientes/${id}`)" />
    </AppModal>
  </div>
</template>
