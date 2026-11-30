<script setup lang="ts">
import { ArrowLeft, Play, FileText, Printer, Contact, NotebookPen, Receipt, Smile, Pencil, CalendarPlus } from 'lucide-vue-next'
import { money } from '~/utils/format'

const route = useRoute()
const { db, addNote, professional } = useClinic()
const patient = computed(() => db.value.patients.find(p => p.id === route.params.id))
const tab = ref<string>((route.query.tab as string) || 'ficha')
const editing = ref(false)
const note = ref('')

const age = computed(() => {
  if (!patient.value?.birthDate) return null
  const b = new Date(patient.value.birthDate), n = new Date()
  return n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0)
})
const notes = computed(() => db.value.notes.filter(n => n.patientId === patient.value?.id))
const appts = computed(() => db.value.appointments.filter(a => a.patientId === patient.value?.id).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start)))
const plan = computed(() => db.value.records.filter(r => r.patientId === patient.value?.id && r.mode === 'tratamiento'))
const total = computed(() => plan.value.reduce((s, r) => s + (r.price ?? 0), 0))
const done = computed(() => plan.value.filter(r => r.done).reduce((s, r) => s + (r.price ?? 0), 0))
const pendingCount = computed(() => plan.value.filter(r => !r.done).length)
const cargos = computed(() => plan.value.filter(r => r.chargedAt))

const printPage = () => window.print()
function saveNote() {
  if (!note.value.trim() || !patient.value) return
  addNote(patient.value.id, note.value.trim(), 'Jorge Callalle'); note.value = ''
}
const tabs = [
  { k: 'ficha', l: 'Ficha', i: Contact }, { k: 'historia', l: 'Historia clínica', i: NotebookPen },
  { k: 'cuenta', l: 'Cuenta', i: Receipt }, { k: 'odontologia', l: 'Odontología', i: Smile },
]
</script>

<template>
  <div v-if="!patient" class="p-10 text-center text-slate-500">
    Paciente no encontrado. <NuxtLink to="/pacientes" class="text-brand-600 underline">Volver a pacientes</NuxtLink>
  </div>
  <div v-else>
    <PageHeader title="Ficha del paciente" />
    <div class="card mx-6 mt-5 px-5 pt-5">
      <div class="flex flex-wrap items-center gap-4">
        <NuxtLink to="/pacientes" class="text-slate-500 hover:text-slate-800" aria-label="Volver"><ArrowLeft class="size-5" /></NuxtLink>
        <div class="mr-auto">
          <p class="text-xs text-slate-500">{{ tabs.find(t => t.k === tab)?.l }}</p>
          <h2 class="text-[22px] font-bold">{{ patient.lastName }} {{ patient.firstName }}</h2>
          <p class="text-sm text-slate-500">HC {{ patient.hc }} · {{ patient.docType.toLowerCase() }} {{ patient.docNumber }}<span v-if="patient.birthDate"> · nacimiento {{ patient.birthDate.split('-').reverse().join('/') }}</span><span v-if="age !== null"> · {{ age }} años</span>
            <span v-if="patient.allergies" class="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700">Alergia: {{ patient.allergies }}</span>
          </p>
        </div>
        <button class="btn-accent" @click="tab = 'historia'"><Play class="size-4" />Iniciar consulta</button>
        <button class="btn-outline" @click="tab = 'odontologia'"><FileText class="size-4" />Plan ({{ pendingCount }})</button>
        <NuxtLink :to="`/agenda?nueva=1&paciente=${patient.id}`" class="btn-outline"><CalendarPlus class="size-4" />Agendar</NuxtLink>
        <button v-if="tab === 'odontologia'" class="btn-outline" @click="printPage"><Printer class="size-4" />Imprimir</button>
      </div>
      <div class="mt-5 flex gap-2">
        <button v-for="t in tabs" :key="t.k" class="-mb-px flex items-center gap-2 border-b-2 px-4 pb-3 text-sm"
          :class="tab === t.k ? 'border-brand-500 font-semibold text-ink-900 dark:text-white' : 'border-transparent text-slate-500 hover:text-ink-900'"
          @click="tab = t.k">
          <component :is="t.i" class="size-4" />{{ t.l }}
        </button>
      </div>
    </div>

    <div class="px-6 py-5">
      <!-- Ficha -->
      <div v-if="tab === 'ficha'" class="max-w-4xl space-y-5">
      <div class="card p-6">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-lg font-semibold">Datos del paciente</h2>
          <button v-if="!editing" class="btn-outline" @click="editing = true"><Pencil class="size-4" />Editar</button>
        </div>
        <PatientForm v-if="editing" :patient="patient" @cancel="editing = false" @saved="editing = false" />
        <dl v-else class="grid grid-cols-2 gap-x-8 gap-y-4 text-sm md:grid-cols-3">
          <div v-for="[k, v] in [
            ['Nombres', patient.firstName], ['Apellidos', patient.lastName], ['Documento', `${patient.docType} ${patient.docNumber}`],
            ['Nacimiento', patient.birthDate], ['Sexo', patient.sex === 'F' ? 'Femenino' : patient.sex === 'M' ? 'Masculino' : ''],
            ['Teléfono', patient.phone], ['Correo', patient.email], ['Dirección', patient.address],
            ['Profesional a cargo', patient.inCharge], ['Estado', patient.status], ['Estado de alergias', patient.allergyStatus ?? (patient.allergies ? 'Con alergias' : 'Por verificar')], ['Alergias', patient.allergies],
            ['Paga la atención', patient.payer === 'otro' ? `${patient.payerName} (${patient.payerDocType} ${patient.payerDoc})` : patient.payer === 'despues' ? 'Por definir' : 'El propio paciente'], ['Observaciones', patient.notes],
          ]" :key="k">
            <dt class="text-xs text-slate-500">{{ k }}</dt><dd class="mt-0.5 font-medium">{{ v || '—' }}</dd>
          </div>
        </dl>
      </div>
      <PacienteExpediente :patient="patient" />
      </div>

      <!-- Historia clínica -->
      <HistoriaClinica v-else-if="tab === 'historia'" :patient="patient" class="max-w-5xl" />

      <!-- Cuenta -->
      <div v-else-if="tab === 'cuenta'" class="max-w-4xl space-y-4">
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="card p-5"><p class="text-xs uppercase text-slate-500">Presupuesto total</p><p class="mt-1 text-2xl font-semibold">{{ money(total) }}</p></div>
          <div class="card p-5"><p class="text-xs uppercase text-slate-500">Realizado</p><p class="mt-1 text-2xl font-semibold text-emerald-700">{{ money(done) }}</p></div>
          <div class="card p-5"><p class="text-xs uppercase text-slate-500">Por realizar</p><p class="mt-1 text-2xl font-semibold text-blue-700">{{ money(total - done) }}</p></div>
        </div>
        <div class="card p-6">
          <h2 class="font-semibold">Cargos a la cuenta</h2>
          <p v-if="!cargos.length" class="mt-2 text-sm text-slate-500">Sin cargos. Usa «Cargar a la cuenta» en Historia clínica › Tratamientos.</p>
          <ul v-else class="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            <li v-for="r in cargos" :key="r.id" class="flex items-center gap-4 py-2.5 text-sm">
              <span class="w-24">{{ r.chargedAt!.slice(0, 10) }}</span><span class="flex-1">{{ r.procedure || r.kind }} · pieza {{ r.tooth }}</span>
              <span class="font-semibold">{{ money(r.price ?? 0) }}</span>
            </li>
          </ul>
          <p v-if="cargos.length" class="mt-2 text-right text-sm font-semibold">Total cargado: {{ money(cargos.reduce((s, r) => s + (r.price ?? 0), 0)) }}</p>
        </div>
        <div class="card p-6">
          <h2 class="font-semibold">Citas</h2>
          <p v-if="!appts.length" class="mt-2 text-sm text-slate-500">Sin citas.</p>
          <ul class="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            <li v-for="a in appts" :key="a.id" class="flex items-center gap-4 py-2.5 text-sm">
              <span class="w-24">{{ a.date }}</span><span class="w-14 font-semibold">{{ a.start }}</span>
              <span class="flex-1">{{ a.reason }}</span><span class="text-slate-500">{{ professional(a.professionalId)?.name }}</span>
              <StatusBadge :status="a.status" />
            </li>
          </ul>
        </div>
      </div>

      <!-- Odontología -->
      <Odontogram v-else :patient-id="patient.id" />
    </div>
  </div>
</template>
