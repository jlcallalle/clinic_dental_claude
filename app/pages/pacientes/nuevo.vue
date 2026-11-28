<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
const router = useRouter()
const back = () => (window.history.state?.back ? router.back() : navigateTo('/pacientes'))
</script>

<template>
  <div>
    <div class="flex items-center gap-4 border-b border-slate-200 bg-white px-8 py-5 dark:border-slate-800 dark:bg-slate-900">
      <button class="text-slate-500 hover:text-slate-800" aria-label="Volver" @click="back"><ArrowLeft class="size-5" /></button>
      <div>
        <h1 class="text-2xl font-semibold text-ink-900 dark:text-white">Nuevo paciente</h1>
        <p class="mt-0.5 text-sm text-slate-500">La ficha clínica es independiente de la ficha comercial de facturación.</p>
      </div>
    </div>
    <div class="px-8 py-8">
      <div class="card max-w-3xl p-6">
        <PatientForm @cancel="back" @saved="id => navigateTo(`/pacientes/${id}`, { replace: true })" />
      </div>
    </div>
  </div>
</template>
