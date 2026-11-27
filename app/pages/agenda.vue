<script setup lang="ts">
import { ChevronLeft, ChevronRight, Plus, CalendarDays } from 'lucide-vue-next'
import type { Appointment, AppointmentStatus } from '~/composables/useClinic'
import { capitalize, isoDate, longDate, todayIso } from '~/utils/format'

const route = useRoute()
const { db, patientName, professional, addAppointment, updateAppointment, removeAppointment } = useClinic()

const START = 7, END = 21, PX = 56 // px por hora
const hours = Array.from({ length: END - START }, (_, i) => START + i)
const ROOMS = ['Consultorio 1', 'Consultorio 2']
const STATUSES: AppointmentStatus[] = ['Programada', 'Confirmada', 'Atendida', 'No asistió', 'Cancelada']

const date = ref(todayIso())
const view = ref<'dia' | 'semana'>('dia')
const groupBy = ref<'profesional' | 'consultorio'>('profesional')
const weekPro = ref(db.value.professionals[0]?.id ?? '')

const shift = (days: number) => { const d = new Date(date.value + 'T12:00:00'); d.setDate(d.getDate() + days); date.value = isoDate(d) }
const weekDays = computed(() => {
  const d = new Date(date.value + 'T12:00:00'); const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return isoDate(x) })
})

type Col = { key: string; title: string; sub: string; match: (a: Appointment) => boolean; date: string; pro?: string; room?: string }
const columns = computed<Col[]>(() => {
  if (view.value === 'semana') {
    return weekDays.value.map(d => ({
      key: d, date: d, pro: weekPro.value,
      title: capitalize(new Date(d + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' })),
      sub: d === todayIso() ? 'Hoy' : '', match: a => a.date === d && a.professionalId === weekPro.value,
    }))
  }
  if (groupBy.value === 'consultorio') {
    return ROOMS.map(r => ({ key: r, title: r, sub: '', date: date.value, room: r, match: a => a.date === date.value && a.room === r }))
  }
  return db.value.professionals.map(p => ({
    key: p.id, title: p.name, sub: p.specialty, date: date.value, pro: p.id,
    match: a => a.date === date.value && a.professionalId === p.id,
  }))
})
const dayAppts = computed(() => db.value.appointments.filter(a => a.date === date.value && a.status !== 'Cancelada'))
const busyHours = computed(() => Math.round(dayAppts.value.reduce((s, a) => s + a.minutes, 0) / 6) / 10)

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h! * 60 + m! }
const top = (a: Appointment) => ((toMin(a.start) - START * 60) / 60) * PX
const height = (a: Appointment) => Math.max(22, (a.minutes / 60) * PX - 2)
const endTime = (a: Appointment) => { const m = toMin(a.start) + a.minutes; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }

// Línea de hora actual
const now = ref(new Date())
onMounted(() => { const t = setInterval(() => (now.value = new Date()), 60000); onBeforeUnmount(() => clearInterval(t)) })
const nowTop = computed(() => ((now.value.getHours() * 60 + now.value.getMinutes() - START * 60) / 60) * PX)

// Formulario
const editing = ref<Partial<Appointment> & { id?: string } | null>(null)
const error = ref('')
function openNew(prefill: Partial<Appointment> = {}) {
  error.value = ''
  editing.value = {
    patientId: '', professionalId: db.value.professionals[0]?.id, date: date.value, start: '09:00',
    minutes: 30, reason: 'Consulta', status: 'Programada', room: ROOMS[0], ...prefill,
  }
}
function slotClick(col: Col, e: MouseEvent) {
  const y = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const mins = Math.floor((((e.clientY - y.top) / PX) * 60) / 30) * 30 + START * 60
  const start = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
  openNew({ date: col.date, start, ...(col.pro ? { professionalId: col.pro } : {}), ...(col.room ? { room: col.room } : {}) })
}
function save() {
  const a = editing.value!; error.value = ''
  if (!a.patientId) return (error.value = 'Elige un paciente.')
  const s = toMin(a.start!), e = s + Number(a.minutes)
  const clash = db.value.appointments.find(x => x.id !== a.id && x.date === a.date && x.status !== 'Cancelada'
    && (x.professionalId === a.professionalId || x.room === a.room) && s < toMin(x.start) + x.minutes && toMin(x.start) < e)
  if (clash) return (error.value = `Se cruza con la cita de ${patientName(clash.patientId)} a las ${clash.start} (${clash.professionalId === a.professionalId ? 'mismo profesional' : clash.room}).`)
  const data = { ...a, minutes: Number(a.minutes) } as Appointment
  if (a.id) updateAppointment(a.id, data); else addAppointment(data)
  date.value = a.date!; editing.value = null
}
function remove() { if (editing.value?.id && confirm('¿Eliminar esta cita?')) { removeAppointment(editing.value.id); editing.value = null } }

onMounted(() => {
  if (route.query.nueva) openNew({ patientId: (route.query.paciente as string) || '' })
})
const colorOf = (a: Appointment) => professional(a.professionalId)?.color ?? '#14a38b'
</script>

<template>
  <div>
    <PageHeader title="Agenda">
      <template #sub>
        <p class="text-sm text-slate-600">{{ capitalize(longDate(date)) }}</p>
        <p class="text-xs text-slate-500">{{ dayAppts.length }} cita(s) · {{ busyHours }} h ocupadas</p>
      </template>
      <template #actions>
        <button class="btn-primary" @click="openNew()"><Plus class="size-4" />Agendar</button>
      </template>
    </PageHeader>

    <div class="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-8 pb-4 dark:border-slate-800 dark:bg-slate-900">
      <button class="text-slate-500 hover:text-slate-800" aria-label="Anterior" @click="shift(view === 'dia' ? -1 : -7)"><ChevronLeft class="size-5" /></button>
      <button class="btn-outline !py-1.5" @click="date = todayIso()">Hoy</button>
      <button class="text-slate-500 hover:text-slate-800" aria-label="Siguiente" @click="shift(view === 'dia' ? 1 : 7)"><ChevronRight class="size-5" /></button>
      <input v-model="date" type="date" class="input w-44" />
      <div class="seg"><button :class="view === 'dia' && 'on'" @click="view = 'dia'">Día</button><button :class="view === 'semana' && 'on'" @click="view = 'semana'">Semana</button></div>
      <div v-if="view === 'dia'" class="seg">
        <button :class="groupBy === 'profesional' && 'on'" @click="groupBy = 'profesional'">Por profesional</button>
        <button :class="groupBy === 'consultorio' && 'on'" @click="groupBy = 'consultorio'">Por consultorio</button>
      </div>
      <select v-else v-model="weekPro" class="input w-56">
        <option v-for="p in db.professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
    </div>

    <div class="p-6">
      <div class="card overflow-x-auto">
        <div class="flex min-w-[720px]">
          <div class="w-16 shrink-0 border-r border-slate-200 dark:border-slate-800">
            <div class="h-14 border-b border-slate-200 dark:border-slate-800" />
            <div v-for="h in hours" :key="h" class="relative text-right" :style="{ height: PX + 'px' }">
              <span class="absolute -top-2 right-2 text-[11px] text-slate-500">{{ String(h).padStart(2, '0') }}:00</span>
            </div>
          </div>
          <div v-for="col in columns" :key="col.key" class="min-w-[160px] flex-1 border-r border-slate-100 last:border-r-0 dark:border-slate-800">
            <div class="h-14 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
              <p class="truncate text-sm font-semibold uppercase">{{ col.title }}</p>
              <p class="truncate text-xs text-brand-600">{{ col.sub }}</p>
            </div>
            <div class="relative cursor-copy" :style="{ height: hours.length * PX + 'px' }" @click="slotClick(col, $event)">
              <div v-for="h in hours" :key="h" class="border-b border-dashed border-slate-100 dark:border-slate-800" :style="{ height: PX + 'px' }" />
              <div v-if="col.date === todayIso() && nowTop > 0 && nowTop < hours.length * PX" class="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-red-500" :style="{ top: nowTop + 'px' }" />
              <button
                v-for="a in db.appointments.filter(col.match)" :key="a.id"
                class="absolute inset-x-1 overflow-hidden rounded-md border-l-4 px-2 py-1 text-left text-xs shadow-sm"
                :class="a.status === 'Cancelada' && 'opacity-40 line-through'"
                :style="{ top: top(a) + 'px', height: height(a) + 'px', borderColor: colorOf(a), background: colorOf(a) + '1f' }"
                @click.stop="editing = { ...a }; error = ''"
              >
                <p class="font-semibold">{{ a.start }} {{ patientName(a.patientId) }}</p>
                <p class="truncate text-slate-600 dark:text-slate-300">{{ a.reason }} · {{ a.status }}</p>
              </button>
            </div>
          </div>
        </div>
      </div>
      <p class="mt-3 flex items-center gap-2 text-xs text-slate-500"><CalendarDays class="size-4" />Haz clic en un espacio libre para agendar en esa hora.</p>
    </div>

    <AppModal v-if="editing" :title="editing.id ? 'Editar cita' : 'Nueva cita'" @close="editing = null">
      <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
        <div class="col-span-2">
          <label class="label">Paciente *</label>
          <select v-model="editing.patientId" class="input">
            <option value="" disabled>Selecciona un paciente</option>
            <option v-for="p in db.patients.filter(p => p.status === 'Activo' || p.id === editing!.patientId)" :key="p.id" :value="p.id">{{ p.lastName }} {{ p.firstName }} · {{ p.hc }}</option>
          </select>
        </div>
        <div class="col-span-2">
          <label class="label">Profesional</label>
          <select v-model="editing.professionalId" class="input"><option v-for="p in db.professionals" :key="p.id" :value="p.id">{{ p.name }} · {{ p.specialty }}</option></select>
        </div>
        <div><label class="label">Fecha</label><input v-model="editing.date" type="date" class="input" /></div>
        <div><label class="label">Hora</label><input v-model="editing.start" type="time" step="900" class="input" /></div>
        <div>
          <label class="label">Duración</label>
          <select v-model.number="editing.minutes" class="input"><option v-for="m in [15, 30, 45, 60, 90, 120]" :key="m" :value="m">{{ m }} min</option></select>
        </div>
        <div><label class="label">Consultorio</label><select v-model="editing.room" class="input"><option v-for="r in ROOMS" :key="r">{{ r }}</option></select></div>
        <div class="col-span-2"><label class="label">Motivo</label><input v-model="editing.reason" class="input" /></div>
        <div class="col-span-2">
          <label class="label">Estado</label>
          <div class="flex flex-wrap gap-2">
            <button v-for="s in STATUSES" :key="s" type="button" @click="editing.status = s"
              :class="editing.status === s ? 'ring-2 ring-brand-500 rounded-full' : 'opacity-60'"><StatusBadge :status="s" /></button>
          </div>
        </div>
        <p v-if="error" class="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
        <div class="col-span-2 flex items-center gap-2">
          <button v-if="editing.id" type="button" class="text-sm text-red-600 hover:underline" @click="remove">Eliminar</button>
          <NuxtLink v-if="editing.patientId" :to="`/pacientes/${editing.patientId}`" class="text-sm text-brand-600 hover:underline">Ver paciente</NuxtLink>
          <button type="button" class="btn-outline ml-auto" @click="editing = null">Cancelar</button>
          <button class="btn-primary">Guardar cita</button>
        </div>
      </form>
    </AppModal>
  </div>
</template>
