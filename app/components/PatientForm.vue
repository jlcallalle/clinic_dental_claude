<script setup lang="ts">
import type { Patient } from '~/composables/useClinic'

const props = defineProps<{ patient?: Patient }>()
const emit = defineEmits<{ saved: [id: string]; cancel: [] }>()
const { db, addPatient, updatePatient } = useClinic()

const DOC_TYPES = [
  { value: 'DNI', label: 'Documento Nacional de Identidad' },
  { value: 'CE', label: 'Carné de extranjería' },
  { value: 'Pasaporte', label: 'Pasaporte' },
]
const blank = {
  firstName: '', lastName: '', docType: 'DNI', docNumber: '', birthDate: '', phone: '', email: '', address: '',
  sex: '', status: 'Activo', inCharge: '', allergies: '', notes: '', allergyStatus: 'Por verificar',
  payer: 'paciente', payerName: '', payerDocType: 'DNI', payerDoc: '',
}
const f = reactive<any>({ ...blank, ...(props.patient ?? {}) })
if (props.patient && !props.patient.allergyStatus) f.allergyStatus = props.patient.allergies ? 'Con alergias' : 'Por verificar'
const error = ref('')

function save() {
  error.value = ''
  if (!f.docNumber.trim()) return (error.value = 'El número de documento es obligatorio.')
  if (f.docType === 'DNI' && !/^\d{8}$/.test(f.docNumber)) return (error.value = 'El DNI debe tener 8 dígitos.')
  if (!f.lastName.trim() || !f.firstName.trim()) return (error.value = 'Apellidos y nombres son obligatorios.')
  if (f.allergyStatus === 'Con alergias' && !f.allergies.trim()) return (error.value = 'Indica cuáles son las alergias.')
  if (f.payer === 'otro' && (!f.payerName.trim() || !f.payerDoc.trim())) return (error.value = 'Completa el nombre y documento de quien paga.')
  const dup = db.value.patients.find(p => p.docNumber === f.docNumber && p.id !== props.patient?.id)
  if (dup) return (error.value = `Ya existe un paciente con ese documento (${dup.hc}).`)
  if (f.allergyStatus !== 'Con alergias') f.allergies = ''
  if (props.patient) { updatePatient(props.patient.id, { ...f }); emit('saved', props.patient.id) }
  else emit('saved', addPatient({ ...f }).id)
}
</script>

<template>
  <form class="grid gap-x-4 gap-y-5 sm:grid-cols-2" @submit.prevent="save">
    <div>
      <label class="field-label">Tipo de documento<span class="text-red-500">*</span></label>
      <select v-model="f.docType" class="input h-11"><option v-for="d in DOC_TYPES" :key="d.value" :value="d.value">{{ d.label }}</option></select>
    </div>
    <div>
      <label class="field-label">Número de documento<span class="text-red-500">*</span></label>
      <input v-model="f.docNumber" class="input h-11" :inputmode="f.docType === 'DNI' ? 'numeric' : 'text'" autofocus />
    </div>
    <div><label class="field-label">Apellidos<span class="text-red-500">*</span></label><input v-model="f.lastName" class="input h-11" /></div>
    <div><label class="field-label">Nombres<span class="text-red-500">*</span></label><input v-model="f.firstName" class="input h-11" /></div>
    <div>
      <label class="field-label">Fecha de nacimiento</label>
      <input v-model="f.birthDate" type="date" class="input h-11" />
      <p class="hint">De ella sale la edad que se usa al prescribir. Si no se conoce, déjala vacía: no la calcules a partir de la edad.</p>
    </div>
    <div>
      <label class="field-label">Sexo</label>
      <select v-model="f.sex" class="input h-11"><option value="">No registrado</option><option value="F">Femenino</option><option value="M">Masculino</option></select>
      <p class="hint">Opcional. Sale en el informe de alta y en la epicrisis.</p>
    </div>
    <div>
      <label class="field-label">Estado<span class="text-red-500">*</span></label>
      <select v-model="f.status" class="input h-11"><option>Activo</option><option>Inactivo</option></select>
    </div>
    <div>
      <label class="field-label">Estado de alergias<span class="text-red-500">*</span></label>
      <select v-model="f.allergyStatus" class="input h-11"><option>Por verificar</option><option>Sin alergias conocidas</option><option>Con alergias</option></select>
      <p class="hint">Verificación, no el listado: las alergias concretas se registran aparte. Sale en la cabecera de la ficha del paciente.</p>
      <input v-if="f.allergyStatus === 'Con alergias'" v-model="f.allergies" class="input mt-2 h-11" placeholder="¿Cuáles? Ej.: penicilina, látex" />
    </div>
    <div><label class="field-label">Teléfono</label><input v-model="f.phone" type="tel" class="input h-11" /></div>
    <div><label class="field-label">Correo</label><input v-model="f.email" type="email" class="input h-11" /></div>
    <div class="sm:col-span-2"><label class="field-label">Domicilio de atención</label><input v-model="f.address" class="input h-11" /></div>

    <template v-if="patient">
      <div>
        <label class="field-label">Profesional a cargo</label>
        <select v-model="f.inCharge" class="input h-11">
          <option value="">Sin asignar</option>
          <option v-for="p in db.professionals" :key="p.id" :value="p.name">{{ p.name }}</option>
        </select>
      </div>
      <div><label class="field-label">Observaciones</label><input v-model="f.notes" class="input h-11" /></div>
    </template>

    <fieldset class="rounded-xl border border-slate-200 p-4 sm:col-span-2 dark:border-slate-700">
      <legend class="sr-only">¿Quién paga la atención?</legend>
      <p class="text-sm font-semibold">¿Quién paga la atención?</p>
      <p class="text-xs text-slate-500">A esa persona se le emiten las boletas o facturas. Se puede cambiar después desde la ficha.</p>
      <div class="mt-3 space-y-3 text-sm">
        <label class="flex cursor-pointer items-center gap-3"><input v-model="f.payer" type="radio" value="paciente" class="size-4 accent-ink-900" />El propio paciente</label>
        <label class="flex cursor-pointer items-center gap-3"><input v-model="f.payer" type="radio" value="otro" class="size-4 accent-ink-900" />Otra persona (padre, madre, familiar, empresa…)</label>
        <div v-if="f.payer === 'otro'" class="grid gap-3 pl-7 sm:grid-cols-3">
          <input v-model="f.payerName" class="input sm:col-span-3" placeholder="Nombre o razón social" />
          <select v-model="f.payerDocType" class="input"><option value="DNI">DNI</option><option value="RUC">RUC</option><option value="CE">CE</option></select>
          <input v-model="f.payerDoc" class="input sm:col-span-2" placeholder="Número de documento" />
        </div>
        <label class="flex cursor-pointer items-center gap-3"><input v-model="f.payer" type="radio" value="despues" class="size-4 accent-ink-900" />Lo defino después</label>
      </div>
      <p class="mt-3 text-[11px] text-slate-400">
        {{ f.payer === 'paciente' ? 'Los comprobantes saldrán a su nombre y con su documento. No hace falta registrarlo aparte como cliente.'
          : f.payer === 'otro' ? 'Los comprobantes saldrán a nombre de esta persona o empresa.'
          : 'Podrás indicarlo al emitir el primer comprobante.' }}
      </p>
    </fieldset>

    <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{{ error }}</p>
    <div class="flex justify-end gap-2 sm:col-span-2">
      <button type="button" class="btn-outline" @click="emit('cancel')">Cancelar</button>
      <button class="btn-primary">{{ patient ? 'Guardar cambios' : 'Registrar' }}</button>
    </div>
  </form>
</template>

<style scoped>
.field-label { display: block; margin-bottom: 0.375rem; font-size: 0.875rem; font-weight: 500; }
.hint { margin-top: 0.25rem; font-size: 11px; line-height: 1.35; color: #94a3b8; }
</style>
