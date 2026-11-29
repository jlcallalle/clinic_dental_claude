<script setup lang="ts">
import { Phone, MessageCircle, Users, Mail, RefreshCw, CheckCircle2, Circle, Plus, Target, UserPlus, FileText, CalendarClock } from 'lucide-vue-next'
import type { Task } from '~/composables/useCrm'
import { capitalize, longDate, money, todayIso } from '~/utils/format'

const { crm, seller, client, stage, add, remove } = useCrm()
const me = ref('s1')
const today = todayIso()

const mine = computed(() => crm.value.tasks.filter(t => !me.value || t.sellerId === me.value))
const todayTasks = computed(() => mine.value.filter(t => t.date === today).sort((a, b) => a.time.localeCompare(b.time)))
const overdue = computed(() => mine.value.filter(t => t.date < today && !t.done))
const upcoming = computed(() => mine.value.filter(t => t.date > today && !t.done).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)))
const myOpps = computed(() => crm.value.opportunities.filter(o => o.status === 'Abierta' && (!me.value || o.sellerId === me.value)))
const closingSoon = computed(() => [...myOpps.value].sort((a, b) => a.closeDate.localeCompare(b.closeDate)).slice(0, 5))
const newLeads = computed(() => crm.value.leads.filter(l => l.status === 'Nuevo' && (!me.value || l.sellerId === me.value)))
const openQuotes = computed(() => crm.value.quotes.filter(q => q.status === 'Enviada' && (!me.value || q.sellerId === me.value)))

const ICON: Record<Task['type'], any> = { Llamada: Phone, WhatsApp: MessageCircle, Reunión: Users, Correo: Mail, Seguimiento: RefreshCw }

const showNew = ref(false)
const nt = reactive({ title: '', type: 'Llamada' as Task['type'], date: today, time: '10:00', relatedTo: '' })
function saveTask() {
  if (!nt.title.trim()) return
  add('tasks', { ...nt, sellerId: me.value || 's1', done: false })
  Object.assign(nt, { title: '', relatedTo: '' }); showNew.value = false
}
</script>

<template>
  <div>
    <PageHeader section="Mi día comercial" :title="`Hola, ${me ? seller(me).split(' ')[0] : 'equipo'}`" :subtitle="capitalize(longDate(new Date()))">
      <template #actions>
        <select v-model="me" class="input w-52"><option value="">Todo el equipo</option><option v-for="s in crm.sellers" :key="s.id" :value="s.id">{{ s.name }}</option></select>
        <button class="btn-accent" @click="showNew = true"><Plus class="size-4" />Nueva tarea</button>
      </template>
    </PageHeader>

    <div class="space-y-5 px-6 py-5">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard :icon="CalendarClock" label="Tareas de hoy" :value="`${todayTasks.filter(t => t.done).length}/${todayTasks.length}`" sub="Completadas" tone="teal" />
        <KpiCard :icon="UserPlus" label="Leads nuevos" :value="newLeads.length" sub="Sin contactar" tone="orange" />
        <KpiCard :icon="Target" label="Oportunidades abiertas" :value="money(myOpps.reduce((s, o) => s + o.amount, 0))" :sub="`${myOpps.length} en curso`" tone="purple" />
        <KpiCard :icon="FileText" label="Cotizaciones por responder" :value="openQuotes.length" sub="Enviadas" tone="pink" />
      </div>

      <div class="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div class="card p-5">
          <h2 class="text-lg font-bold">Agenda comercial de hoy</h2>
          <p class="text-sm text-slate-500">{{ todayTasks.length }} tareas · {{ overdue.length }} atrasadas</p>
          <ul class="mt-4 space-y-2">
            <li v-for="t in [...overdue, ...todayTasks]" :key="t.id" class="flex items-center gap-3 rounded-lg bg-[#f8f7f6] p-3 dark:bg-slate-800">
              <button :aria-label="t.done ? 'Marcar pendiente' : 'Marcar hecha'" @click="t.done = !t.done">
                <CheckCircle2 v-if="t.done" class="size-5 text-brand-600" /><Circle v-else class="size-5 text-slate-400" />
              </button>
              <span class="grid size-9 place-items-center rounded-full bg-[#f3eefe] text-[#a178f2]"><component :is="ICON[t.type]" class="size-4" /></span>
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-ink-900 dark:text-white" :class="t.done && 'line-through opacity-50'">{{ t.title }}</p>
                <p class="truncate text-xs text-slate-500">{{ t.relatedTo }} · {{ seller(t.sellerId) }}</p>
              </div>
              <span v-if="t.date < today" class="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">Atrasada · {{ t.date }}</span>
              <span class="w-14 text-right font-semibold text-slate-700">{{ t.time }}</span>
              <button class="text-xs text-slate-400 hover:text-red-600" @click="remove('tasks', t.id)">Quitar</button>
            </li>
            <li v-if="!overdue.length && !todayTasks.length" class="py-8 text-center text-slate-500">No hay tareas para hoy.</li>
          </ul>
          <h3 class="mt-6 font-semibold">Próximas</h3>
          <ul class="mt-2 divide-y divide-line text-sm dark:divide-slate-800">
            <li v-for="t in upcoming" :key="t.id" class="flex gap-3 py-2"><span class="w-24 text-slate-500">{{ t.date }} {{ t.time }}</span><span class="flex-1">{{ t.title }}</span><span class="text-slate-500">{{ t.relatedTo }}</span></li>
            <li v-if="!upcoming.length" class="py-2 text-slate-500">Sin tareas próximas.</li>
          </ul>
        </div>

        <div class="space-y-5">
          <div class="card p-5">
            <h2 class="text-lg font-bold">Por cerrar pronto</h2>
            <ul class="mt-3 space-y-2">
              <li v-for="o in closingSoon" :key="o.id" class="rounded-lg border-l-4 bg-[#f8f7f6] p-3 dark:bg-slate-800" :style="{ borderColor: stage(o)?.color }">
                <NuxtLink to="/comercial/oportunidades" class="font-semibold text-ink-900 hover:underline dark:text-white">{{ o.title }}</NuxtLink>
                <p class="text-xs text-slate-500">{{ client(o.clientId)?.name }} · {{ stage(o)?.name }}</p>
                <p class="mt-1 flex justify-between text-xs"><span class="font-semibold">{{ money(o.amount) }}</span><span :class="o.closeDate < today ? 'text-red-600' : 'text-slate-500'">Cierre {{ o.closeDate }}</span></p>
              </li>
            </ul>
          </div>
          <div class="card p-5">
            <div class="flex items-center justify-between"><h2 class="text-lg font-bold">Leads nuevos</h2><NuxtLink to="/comercial/leads" class="text-sm text-brand-700 hover:underline">Ver todos</NuxtLink></div>
            <ul class="mt-3 space-y-2 text-sm">
              <li v-for="l in newLeads" :key="l.id" class="flex items-center gap-3">
                <span class="grid size-8 place-items-center rounded-full bg-[#eefbf8] text-xs font-bold text-[#2a9d8b]">{{ l.name.split(' ').map(w => w[0]).join('').slice(0, 2) }}</span>
                <div class="flex-1"><p class="font-medium">{{ l.name }}</p><p class="text-xs text-slate-500">{{ l.interest }} · {{ l.source }}</p></div>
                <a :href="`https://wa.me/51${l.phone}`" target="_blank" rel="noopener" class="text-brand-700" title="WhatsApp"><MessageCircle class="size-4" /></a>
              </li>
              <li v-if="!newLeads.length" class="text-slate-500">No hay leads nuevos.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <AppModal v-if="showNew" title="Nueva tarea comercial" @close="showNew = false">
      <form class="grid grid-cols-2 gap-4" @submit.prevent="saveTask">
        <div class="col-span-2"><label class="label">Tarea *</label><input v-model="nt.title" class="input" placeholder="Ej.: Llamar para confirmar evaluación" /></div>
        <div><label class="label">Tipo</label><select v-model="nt.type" class="input"><option v-for="k in Object.keys(ICON)" :key="k">{{ k }}</option></select></div>
        <div><label class="label">Relacionado con</label><input v-model="nt.relatedTo" class="input" placeholder="Cliente, lead o cotización" /></div>
        <div><label class="label">Fecha</label><input v-model="nt.date" type="date" class="input" /></div>
        <div><label class="label">Hora</label><input v-model="nt.time" type="time" class="input" /></div>
        <div class="col-span-2 flex justify-end gap-2"><button type="button" class="btn-outline" @click="showNew = false">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>
  </div>
</template>
