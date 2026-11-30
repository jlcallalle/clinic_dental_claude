<script setup lang="ts">
import {
  Users, UserPlus, CalendarDays, ArrowLeftRight, RefreshCw, Stethoscope, LogIn, LogOut,
  CalendarCheck, CircleCheck, CalendarX, UserSearch, TriangleAlert, BellRing, Landmark, Store, Wallet, ClipboardList,
} from 'lucide-vue-next'
import { capitalize, longDate, money, todayIso } from '~/utils/format'

const { db, patientName, professional } = useClinic()
const tab = ref<'clinica' | 'finanzas' | 'comercial'>('clinica')
const updated = ref(new Date())

const hour = new Date().getHours()
const greeting = hour < 12 ? 'Buenos días Claudio ' : hour < 19 ? 'Buenas tardes Claudio' : 'Buenas noches Claudio'

const today = computed(() => db.value.appointments.filter(a => a.date === todayIso()))
const clinical = computed(() => [
  { label: 'Pacientes activos', value: db.value.patients.filter(p => p.status === 'Activo').length, sub: 'Total registrados', icon: Stethoscope },
  { label: 'Nuevos pacientes hoy', value: db.value.patients.filter(p => p.createdAt === todayIso()).length, sub: 'Jornada de hoy', icon: LogIn },
  { label: 'Citas de hoy', value: today.value.length, sub: 'Jornada de hoy', icon: CalendarDays },
  { label: 'Citas confirmadas', value: today.value.filter(a => a.status === 'Confirmada').length, sub: 'Jornada de hoy', icon: CalendarCheck },
  { label: 'Citas atendidas', value: today.value.filter(a => a.status === 'Atendida').length, sub: 'Jornada de hoy', icon: CircleCheck },
  { label: 'No asistieron', value: today.value.filter(a => a.status === 'No asistió').length, sub: 'Jornada de hoy', icon: CalendarX },
  { label: 'Pendientes por atender', value: today.value.filter(a => ['Programada', 'Confirmada'].includes(a.status)).length, sub: 'Jornada de hoy', icon: UserSearch },
  { label: 'Pacientes con alergias', value: db.value.patients.filter(p => p.allergies).length, sub: 'Revisar antes de tratar', icon: TriangleAlert },
  { label: 'Tratamientos pendientes', value: db.value.records.filter(r => r.mode === 'tratamiento' && !r.done).length, sub: 'Acumulado', icon: BellRing },
  { label: 'Pacientes inactivos', value: db.value.patients.filter(p => p.status === 'Inactivo').length, sub: 'Para reactivar', icon: LogOut },
])
const planned = computed(() => db.value.records.filter(r => r.mode === 'tratamiento'))
const finance = computed(() => [
  { label: 'Presupuestado', value: money(planned.value.reduce((s, r) => s + (r.price ?? 0), 0)), sub: 'Planes de tratamiento', icon: ClipboardList },
  { label: 'Realizado', value: money(planned.value.filter(r => r.done).reduce((s, r) => s + (r.price ?? 0), 0)), sub: 'Tratamientos terminados', icon: Wallet },
  { label: 'Por realizar', value: money(planned.value.filter(r => !r.done).reduce((s, r) => s + (r.price ?? 0), 0)), sub: 'Pendiente de ejecutar', icon: Landmark },
])
const commercial = computed(() => [
  { label: 'Pacientes con plan', value: new Set(planned.value.map(r => r.patientId)).size, sub: 'Con presupuesto', icon: Users },
  { label: 'Citas próximas 7 días', value: db.value.appointments.filter(a => a.date > todayIso() && a.date <= new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)).length, sub: 'Agenda', icon: CalendarDays },
  { label: 'Pacientes sin teléfono', value: db.value.patients.filter(p => !p.phone).length, sub: 'Completar ficha', icon: Store },
])
const cards = computed(() => tab.value === 'clinica' ? clinical.value : tab.value === 'finanzas' ? finance.value : commercial.value)
</script>

<template>
  <div>
    <PageHeader section="Inicio" :title="greeting" :subtitle="capitalize(longDate(new Date()))">
      <template #actions>
        <NuxtLink to="/pacientes" class="btn-outline"><Users class="size-4" />Pacientes</NuxtLink>
        <NuxtLink to="/pacientes/nuevo" class="btn-outline"><UserPlus class="size-4" />Nuevo paciente</NuxtLink>
        <NuxtLink to="/agenda" class="btn-outline"><CalendarDays class="size-4" />Agenda clínica</NuxtLink>
        <NuxtLink to="/agenda?nueva=1" class="btn-accent"><ArrowLeftRight class="size-4" />Agendar cita</NuxtLink>
      </template>
    </PageHeader>

    <div class="px-6 py-5">
      <div class="flex gap-6 border-b border-slate-200 dark:border-slate-800">
        <button
          v-for="t in [{ k: 'clinica', l: 'Clínica', i: Stethoscope }, { k: 'finanzas', l: 'Finanzas', i: Landmark }, { k: 'comercial', l: 'Comercial', i: Store }]"
          :key="t.k"
          class="-mb-px flex items-center gap-2 border-b-2 px-3 pb-3 text-sm"
          :class="tab === t.k ? 'border-brand-600 font-semibold text-ink-900 dark:text-white' : 'border-transparent text-slate-500'"
          @click="tab = t.k as any"
        >
          <component :is="t.i" class="size-4" />{{ t.l }}
        </button>
      </div>

      <HomeFinanzas v-if="tab === 'finanzas'" class="mt-6" />
      <HomeComercial v-else-if="tab === 'comercial'" class="mt-6" />

      <template v-else>
      <div class="mt-6 flex items-start justify-between">
        <div>
          <h2 class="text-lg font-semibold text-ink-900 dark:text-white">Actividad de hoy</h2>
          <p class="text-sm text-slate-500">Jornada del {{ new Date().toLocaleDateString('es-PE') }} · Actualizado {{ updated.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) }}</p>
        </div>
        <button class="btn-outline" @click="updated = new Date()"><RefreshCw class="size-4" />Actualizar</button>
      </div>

      <div class="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="(c, ci) in cards" :key="c.label" class="card p-5">
          <span class="grid size-10 place-items-center rounded-lg" :class="['bg-[#eefbf8] text-[#2a9d8b]', 'bg-[#fff1e8] text-[#ff9351]', 'bg-[#fdeef0] text-[#ff704d]', 'bg-[#f3eefe] text-[#a178f2]'][ci % 4]">
            <component :is="c.icon" class="size-5" />
          </span>
          <p class="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">{{ c.label }}</p>
          <p class="mt-1 text-2xl font-semibold text-ink-900 dark:text-white">{{ c.value }}</p>
          <p class="mt-1 text-xs text-slate-400">{{ c.sub }}</p>
        </div>
      </div>

      <div v-if="tab === 'clinica'" class="card mt-6 p-5">
        <h3 class="font-semibold">Citas de hoy</h3>
        <p v-if="!today.length" class="mt-2 text-sm text-slate-500">No hay citas para hoy.</p>
        <ul class="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          <li v-for="a in [...today].sort((x, y) => x.start.localeCompare(y.start))" :key="a.id" class="flex items-center gap-4 py-2.5 text-sm">
            <span class="w-14 font-semibold">{{ a.start }}</span>
            <NuxtLink :to="`/pacientes/${a.patientId}`" class="flex-1 text-brand-700 hover:underline">{{ patientName(a.patientId) }}</NuxtLink>
            <span class="text-slate-500">{{ a.reason }}</span>
            <span class="w-40 text-slate-500">{{ professional(a.professionalId)?.name }}</span>
            <StatusBadge :status="a.status" />
          </li>
        </ul>
      </div>
      </template>
    </div>
  </div>
</template>
