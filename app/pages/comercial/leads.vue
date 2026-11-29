<script setup lang="ts">
import { Plus, Search, RefreshCw, Inbox, CalendarDays, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, MessageCircle, ArrowRightCircle } from 'lucide-vue-next'
import type { Lead, LeadStatus } from '~/composables/useCrm'
import { SOURCES, ENTRY_POINTS } from '~/composables/useCrm'
import { todayIso } from '~/utils/format'

const { crm, seller, add, convertLead } = useCrm()
const STATUSES: LeadStatus[] = ['Nuevo', 'Contactado', 'Calificado', 'Descartado', 'Convertido']
const GENDERS = ['Femenino', 'Masculino', 'Otro']
const DOC_TYPES = ['DNI', 'CE', 'RUC', 'Pasaporte']

// Búsqueda general y filtros por columna
const q = ref('')
const blank = { from: '', to: '', firstName: '', lastName: '', company: '', gender: '', docType: '', docNumber: '', status: '', phone: '', email: '', entryPoint: '' }
const f = reactive({ ...blank })
const showRange = ref(false)
function refresh() { q.value = ''; Object.assign(f, blank); page.value = 0 }

const has = (v: string, s: string) => v.toLowerCase().includes(s.trim().toLowerCase())
const opps = (l: Lead) => crm.value.opportunities.filter(o => o.leadId === l.id).length
const rows = computed(() => crm.value.leads
  .filter(l =>
    (!q.value || has(`${l.name} ${l.company} ${l.docNumber} ${l.phone} ${l.email} ${l.interest} ${l.source} ${l.entryPoint}`, q.value)) &&
    (!f.from || l.createdAt >= f.from) && (!f.to || l.createdAt <= f.to) &&
    has(l.firstName, f.firstName) && has(l.lastName, f.lastName) && has(l.company, f.company) &&
    (!f.gender || l.gender === f.gender) && (!f.docType || l.docType === f.docType) && has(l.docNumber, f.docNumber) &&
    has(l.status, f.status) && has(l.phone, f.phone) && has(l.email, f.email) && has(l.entryPoint, f.entryPoint))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt)))

// Paginación
const perPage = ref(10)
const page = ref(0)
watch([q, f], () => (page.value = 0), { deep: true })
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / perPage.value)))
const visible = computed(() => rows.value.slice(page.value * perPage.value, (page.value + 1) * perPage.value))
const range = computed(() => {
  if (!rows.value.length) return '0 of 0'
  const s = page.value * perPage.value + 1
  return `${s} – ${Math.min(s + perPage.value - 1, rows.value.length)} of ${rows.value.length}`
})
const scoreClass = (n: number) => n >= 75 ? 'bg-emerald-50 text-emerald-700' : n >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'

// Registrar lead
const showNew = ref(false)
const nf = reactive({ firstName: '', lastName: '', company: '', gender: '', docType: 'DNI', docNumber: '', phone: '', email: '', source: 'Instagram', entryPoint: 'WhatsApp', interest: '', score: 50, sellerId: 's1', notes: '' })
const error = ref('')
function save() {
  error.value = ''
  if (!nf.firstName.trim()) return (error.value = 'El nombre es obligatorio.')
  if (!nf.phone.trim() && !nf.email.trim()) return (error.value = 'Indica al menos un teléfono o un correo.')
  add('leads', { ...nf, name: `${nf.firstName} ${nf.lastName}`.trim(), score: Number(nf.score) || 0, status: 'Nuevo', createdAt: todayIso() })
  Object.assign(nf, { firstName: '', lastName: '', company: '', docNumber: '', phone: '', email: '', interest: '', notes: '' }); showNew.value = false
}
const notice = ref('')
function convert(id: string) {
  const c = convertLead(id)
  if (c) notice.value = `${c.name} ahora es cliente y tiene una oportunidad en "Primer contacto".`
}
</script>

<template>
  <div>
    <PageHeader section="Leads" title="Leads" subtitle="Lista de leads captados por marketing.">
      <template #actions>
        <button class="btn-primary" @click="showNew = true"><Plus class="size-4" />Registrar lead</button>
      </template>
    </PageHeader>

    <div class="px-6 py-5">
      <div class="flex items-center justify-between gap-3">
        <div class="relative w-72">
          <Search class="absolute left-3 top-2.5 size-4 text-slate-400" />
          <input v-model="q" class="input bg-white pl-9" placeholder="Buscar..." />
        </div>
        <button class="text-slate-500 hover:text-ink-900" title="Limpiar filtros y refrescar" @click="refresh"><RefreshCw class="size-4" /></button>
      </div>
      <p v-if="notice" class="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">{{ notice }} <NuxtLink to="/comercial/oportunidades" class="font-semibold underline">Ver oportunidades</NuxtLink></p>

      <div class="card mt-4 overflow-x-auto">
        <table class="w-full min-w-[2200px] text-sm">
          <thead class="text-left text-xs font-semibold uppercase text-[#253047] dark:text-slate-200">
            <tr class="bg-slate-200 dark:bg-slate-800">
              <th v-for="h in ['Registro', 'Nombre', 'Apellido', 'Empresa', 'Género', 'Tipo doc.', 'N° identificación', 'Estado', 'Score', 'Oportunidades', 'Teléfono', 'Correo', 'Canal', 'Punto de entrada', 'Responsable', 'Acciones']" :key="h" class="whitespace-nowrap px-3 py-3.5">{{ h }}</th>
            </tr>
            <tr class="border-b border-line normal-case dark:border-slate-800">
              <th class="relative px-2 py-2 font-normal">
                <button class="input flex w-40 items-center justify-between text-xs text-slate-500" @click="showRange = !showRange">
                  <span>{{ f.from || 'Desde' }} – {{ f.to || 'Hasta' }}</span><CalendarDays class="size-4" />
                </button>
                <div v-if="showRange" class="card absolute left-2 top-full z-20 mt-1 grid w-60 gap-2 p-3 shadow-lg">
                  <label class="text-xs">Desde<input v-model="f.from" type="date" class="input mt-1" /></label>
                  <label class="text-xs">Hasta<input v-model="f.to" type="date" class="input mt-1" /></label>
                  <div class="flex justify-between"><button class="text-xs text-slate-500 hover:underline" @click="f.from = ''; f.to = ''">Limpiar</button><button class="text-xs font-semibold text-brand-700" @click="showRange = false">Aplicar</button></div>
                </div>
              </th>
              <th v-for="[k, ph] in [['firstName', 'Nombre'], ['lastName', 'Apellido'], ['company', 'Empresa']]" :key="k" class="px-2 py-2 font-normal">
                <div class="relative"><input v-model="(f as any)[k]" class="input w-40 pr-8" :placeholder="`Buscar por ${ph}`" /><Search class="absolute right-2.5 top-2.5 size-4 text-slate-400" /></div>
              </th>
              <th class="px-2 py-2 font-normal"><select v-model="f.gender" class="input w-40"><option value="">Buscar por Género</option><option v-for="g in GENDERS" :key="g">{{ g }}</option></select></th>
              <th class="px-2 py-2 font-normal"><select v-model="f.docType" class="input w-40"><option value="">Buscar por Tipo</option><option v-for="d in DOC_TYPES" :key="d">{{ d }}</option></select></th>
              <th v-for="[k, ph] in [['docNumber', 'N° identificación'], ['status', 'Estado']]" :key="k" class="px-2 py-2 font-normal">
                <div class="relative"><input v-model="(f as any)[k]" class="input w-40 pr-8" :placeholder="`Buscar por ${ph}`" /><Search class="absolute right-2.5 top-2.5 size-4 text-slate-400" /></div>
              </th>
              <th /><th />
              <th v-for="[k, ph] in [['phone', 'Teléfono'], ['email', 'Correo']]" :key="k" class="px-2 py-2 font-normal">
                <div class="relative"><input v-model="(f as any)[k]" class="input w-40 pr-8" :placeholder="`Buscar por ${ph}`" /><Search class="absolute right-2.5 top-2.5 size-4 text-slate-400" /></div>
              </th>
              <th />
              <th class="px-2 py-2 font-normal"><div class="relative"><input v-model="f.entryPoint" class="input w-40 pr-8" placeholder="Buscar por Punto de entrada" /><Search class="absolute right-2.5 top-2.5 size-4 text-slate-400" /></div></th>
              <th /><th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in visible" :key="l.id" class="border-b border-[#edf1f5] hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50">
              <td class="whitespace-nowrap px-3 py-3">{{ l.createdAt }}</td>
              <td class="px-3 py-3 font-medium text-ink-900 dark:text-white">{{ l.firstName }}</td>
              <td class="px-3 py-3">{{ l.lastName }}</td>
              <td class="px-3 py-3">{{ l.company || '—' }}</td>
              <td class="px-3 py-3">{{ l.gender || '—' }}</td>
              <td class="px-3 py-3">{{ l.docType || '—' }}</td>
              <td class="px-3 py-3">{{ l.docNumber || '—' }}</td>
              <td class="px-3 py-3">
                <select v-model="l.status" class="input h-8 w-32 text-xs" :disabled="l.status === 'Convertido'">
                  <option v-for="s in STATUSES" :key="s" :disabled="s === 'Convertido'">{{ s }}</option>
                </select>
              </td>
              <td class="px-3 py-3"><span class="rounded-md px-2 py-0.5 text-xs font-bold" :class="scoreClass(l.score)">{{ l.score }}</span></td>
              <td class="px-3 py-3 text-center">{{ opps(l) }}</td>
              <td class="whitespace-nowrap px-3 py-3">{{ l.phone || '—' }}</td>
              <td class="px-3 py-3">{{ l.email || '—' }}</td>
              <td class="px-3 py-3">{{ l.source }}</td>
              <td class="px-3 py-3">{{ l.entryPoint }}</td>
              <td class="whitespace-nowrap px-3 py-3">{{ seller(l.sellerId) }}</td>
              <td class="px-3 py-3">
                <div class="flex gap-2">
                  <a v-if="l.phone" :href="`https://wa.me/51${l.phone}`" target="_blank" rel="noopener" class="btn-outline h-8 px-2.5" title="Escribir por WhatsApp"><MessageCircle class="size-4" /></a>
                  <button v-if="!['Convertido', 'Descartado'].includes(l.status)" class="btn-accent h-8 px-2.5 text-xs" title="Convertir en cliente y oportunidad" @click="convert(l.id)"><ArrowRightCircle class="size-4" />Convertir</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!visible.length" class="sticky left-0 flex w-full max-w-[calc(100vw-320px)] flex-col items-center py-12 text-center">
          <Inbox class="size-7 text-slate-500" />
          <p class="mt-2 font-semibold text-ink-900 dark:text-white">No hay datos para mostrar</p>
          <p class="text-sm text-slate-500">Ajusta los filtros o intenta con otra búsqueda.</p>
        </div>
      </div>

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

    <AppModal v-if="showNew" title="Registrar lead" wide @close="showNew = false">
      <form class="grid gap-4 sm:grid-cols-3" @submit.prevent="save">
        <div><label class="label">Nombre *</label><input v-model="nf.firstName" class="input" /></div>
        <div><label class="label">Apellido</label><input v-model="nf.lastName" class="input" /></div>
        <div><label class="label">Empresa</label><input v-model="nf.company" class="input" placeholder="Opcional" /></div>
        <div><label class="label">Género</label><select v-model="nf.gender" class="input"><option value="">No registrado</option><option v-for="g in GENDERS" :key="g">{{ g }}</option></select></div>
        <div><label class="label">Tipo doc.</label><select v-model="nf.docType" class="input"><option v-for="d in DOC_TYPES" :key="d">{{ d }}</option></select></div>
        <div><label class="label">N° identificación</label><input v-model="nf.docNumber" class="input" /></div>
        <div><label class="label">Teléfono</label><input v-model="nf.phone" type="tel" class="input" /></div>
        <div><label class="label">Correo</label><input v-model="nf.email" type="email" class="input" /></div>
        <div><label class="label">Score (0–100)</label><input v-model.number="nf.score" type="number" min="0" max="100" class="input" /></div>
        <div><label class="label">Canal</label><select v-model="nf.source" class="input"><option v-for="s in SOURCES" :key="s">{{ s }}</option></select></div>
        <div><label class="label">Punto de entrada</label><select v-model="nf.entryPoint" class="input"><option v-for="e in ENTRY_POINTS" :key="e">{{ e }}</option></select></div>
        <div><label class="label">Responsable</label><select v-model="nf.sellerId" class="input"><option v-for="s in crm.sellers" :key="s.id" :value="s.id">{{ s.name }}</option></select></div>
        <div class="sm:col-span-3"><label class="label">Interés</label><input v-model="nf.interest" class="input" placeholder="Ej.: Ortodoncia, implantes, limpieza" /></div>
        <div class="sm:col-span-3"><label class="label">Notas</label><textarea v-model="nf.notes" rows="2" class="input" /></div>
        <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-3">{{ error }}</p>
        <div class="flex justify-end gap-2 sm:col-span-3"><button type="button" class="btn-outline" @click="showNew = false">Cancelar</button><button class="btn-primary">Registrar</button></div>
      </form>
    </AppModal>
  </div>
</template>
