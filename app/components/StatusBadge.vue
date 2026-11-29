<script setup lang="ts">
const props = defineProps<{ status: string }>()
const cls = computed(() => ({
  Activo: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Inactivo: 'bg-slate-100 text-slate-600 ring-slate-200',
  Programada: 'bg-sky-50 text-sky-700 ring-sky-200',
  Confirmada: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Atendida: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'No asistió': 'bg-amber-50 text-amber-700 ring-amber-200',
  Cancelada: 'bg-red-50 text-red-700 ring-red-200',
  // CRM
  Nuevo: 'bg-sky-50 text-sky-700 ring-sky-200',
  Contactado: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Calificado: 'bg-violet-50 text-violet-700 ring-violet-200',
  Descartado: 'bg-slate-100 text-slate-600 ring-slate-200',
  Convertido: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Abierta: 'bg-sky-50 text-sky-700 ring-sky-200',
  Ganada: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Perdida: 'bg-red-50 text-red-700 ring-red-200',
  Borrador: 'bg-slate-100 text-slate-600 ring-slate-200',
  Enviada: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Aceptada: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rechazada: 'bg-red-50 text-red-700 ring-red-200',
  Vigente: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Por vencer': 'bg-amber-50 text-amber-700 ring-amber-200',
  Finalizado: 'bg-slate-100 text-slate-600 ring-slate-200',
  Finalizada: 'bg-slate-100 text-slate-600 ring-slate-200',
  Activa: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}[props.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'))
</script>

<template>
  <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1" :class="cls">
    <span class="size-1.5 rounded-full bg-current" />{{ status }}
  </span>
</template>
