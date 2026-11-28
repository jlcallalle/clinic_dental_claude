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
    <div class="border-b border-slate-200 bg-white px-8 pt-5 dark:border-slate-800 dark:bg-slate-900">
      <div class="flex flex-wrap items-center gap-4">
        <NuxtLink to="/pacientes" class="text-slate-500 hover:text-slate-800" aria-label="Volver"><ArrowLeft class="size-5" /></NuxtLink>
        <div class="mr-auto">
          <p class="text-xs text-slate-500">{{ tabs.find(t => t.k === tab)?.l }}</p>
          <h1 class="text-2xl font-semibold text-ink-900 dark:text-white">{{ patient.lastName }} {{ patient.firstName }}</h1>
          <p class="text-sm text-slate-500">HC {{ patient.hc }} · {{ patient.docType.toLowerCase() }} {{ patient.docNumber }}<span v-if="age !== null"> · {{ age }} años</span>
            <span v-if="patient.allergies" class="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700">Alergia: {{ patient.allergies }}</span>
          </p>
        </div>
        <button class="btn-primary" @click="tab = 'historia'"><Play class="size-4" />Iniciar consulta</button>
        <button class="btn-outline" @click="tab = 'odontologia'"><FileText class="size-4" />Plan ({{ pendingCount }})</button>
        <NuxtLink :to="`/agenda?nueva=1&paciente=${patient.id}`" class="btn-outline"><CalendarPlus class="size-4" />Agendar</NuxtLink>
        <button v-if="tab === 'odontologia'" class="btn-outline" @click="printPage"><Printer class="size-4" />Imprimir</button>
      </div>
      <div class="mt-5 flex gap-2">
        <button v-for="t in tabs" :key="t.k" class="-mb-px flex items-center gap-2 border-b-2 px-4 pb-3 text-sm"
          :class="tab === t.k ? 'border-ink-900 font-semibold text-ink-900 dark:border-brand-500 dark:text-white' : 'border-transparent text-slate-500'"
          @click="tab = t.k">
          <component :is="t.i" class="size-4" />{{ t.l }}
        </button>
      </div>
    </div>

    <div class="px-8 py-6">
      <!-- Ficha -->
      <div v-if="tab === 'ficha'" class="card max-w-4xl p-6">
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

      <!-- Historia clínica -->
      <div v-else-if="tab === 'historia'" class="max-w-4xl space-y-4">
        <div class="card p-6">
          <h2 class="font-semibold">Nueva evolución</h2>
          <textarea v-model="note" rows="4" class="input mt-3" placeholder="Motivo de consulta, examen, diagnóstico, procedimiento realizado, indicaciones…" />
          <div class="mt-3 flex justify-end"><button class="btn-primary" :disabled="!note.trim()" @click="saveNote">Guardar evolución</button></div>
        </div>
        <div v-for="n in notes" :key="n.id" class="card p-5">
          <p class="text-xs text-slate-500">{{ n.date }} · {{ n.author }}</p>
          <p class="mt-2 whitespace-pre-line text-sm">{{ n.text }}</p>
        </div>
        <p v-if="!notes.length" class="text-sm text-slate-500">Sin evoluciones registradas.</p>
      </div>

      <!-- Cuenta -->
      <div v-else-if="tab === 'cuenta'" class="max-w-4xl space-y-4">
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="card p-5"><p class="text-xs uppercase text-slate-500">Presupuesto total</p><p class="mt-1 text-2xl font-semibold">{{ money(total) }}</p></div>
          <div class="card p-5"><p class="text-xs uppercase text-slate-500">Realizado</p><p class="mt-1 text-2xl font-semibold text-emerald-700">{{ money(done) }}</p></div>
          <div class="card p-5"><p class="text-xs uppercase text-slate-500">Por realizar</p><p class="mt-1 text-2xl font-semibold text-blue-700">{{ money(total - done) }}</p></div>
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
