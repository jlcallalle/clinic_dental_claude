<script setup lang="ts">
import type { Patient } from '~/composables/useClinic'

const props = defineProps<{ patient?: Patient }>()
const emit = defineEmits<{ saved: [id: string]; cancel: [] }>()
const { db, addPatient, updatePatient } = useClinic()

const blank = {
  firstName: '', lastName: '', docType: 'DNI' as const, docNumber: '', birthDate: '', phone: '',
  email: '', address: '', sex: '' as const, status: 'Activo' as const, inCharge: '', allergies: '', notes: '',
}
const f = reactive<any>(props.patient ? { ...props.patient } : { ...blank })
const error = ref('')

function save() {
  error.value = ''
  if (!f.firstName.trim() || !f.lastName.trim()) return (error.value = 'Nombres y apellidos son obligatorios.')
  if (!f.docNumber.trim()) return (error.value = 'El número de documento es obligatorio.')
  if (f.docType === 'DNI' && !/^\d{8}$/.test(f.docNumber)) return (error.value = 'El DNI debe tener 8 dígitos.')
  const dup = db.value.patients.find(p => p.docNumber === f.docNumber && p.id !== props.patient?.id)
  if (dup) return (error.value = `Ya existe un paciente con ese documento (${dup.hc}).`)
  if (props.patient) { updatePatient(props.patient.id, { ...f }); emit('saved', props.patient.id) }
  else emit('saved', addPatient({ ...f }).id)
}
</script>

<template>
  <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
    <div><label class="label">Nombres *</label><input v-model="f.firstName" class="input" autofocus /></div>
    <div><label class="label">Apellidos *</label><input v-model="f.lastName" class="input" /></div>
    <div>
      <label class="label">Tipo de documento</label>
      <select v-model="f.docType" class="input"><option>DNI</option><option>CE</option><option>Pasaporte</option></select>
    </div>
    <div><label class="label">Número de documento *</label><input v-model="f.docNumber" class="input" /></div>
    <div><label class="label">Fecha de nacimiento</label><input v-model="f.birthDate" type="date" class="input" /></div>
    <div>
      <label class="label">Sexo</label>
      <select v-model="f.sex" class="input"><option value="">—</option><option value="F">Femenino</option><option value="M">Masculino</option></select>
    </div>
    <div><label class="label">Teléfono</label><input v-model="f.phone" class="input" /></div>
    <div><label class="label">Correo</label><input v-model="f.email" type="email" class="input" /></div>
    <div class="col-span-2"><label class="label">Dirección</label><input v-model="f.address" class="input" /></div>
    <div>
      <label class="label">Profesional a cargo</label>
      <select v-model="f.inCharge" class="input">
        <option value="">Sin asignar</option>
        <option v-for="p in db.professionals" :key="p.id" :value="p.name">{{ p.name }}</option>
      </select>
    </div>
    <div>
      <label class="label">Estado</label>
      <select v-model="f.status" class="input"><option>Activo</option><option>Inactivo</option></select>
    </div>
    <div class="col-span-2"><label class="label">Alergias</label><input v-model="f.allergies" class="input" placeholder="Ninguna conocida" /></div>
    <div class="col-span-2"><label class="label">Observaciones</label><textarea v-model="f.notes" rows="2" class="input" /></div>
    <p v-if="error" class="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
    <div class="col-span-2 flex justify-end gap-2">
      <button type="button" class="btn-outline" @click="emit('cancel')">Cancelar</button>
      <button class="btn-primary">Guardar paciente</button>
    </div>
  </form>
</template>
