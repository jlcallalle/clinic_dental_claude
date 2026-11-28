<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
const router = useRouter()
const back = () => (window.history.state?.back ? router.back() : navigateTo('/pacientes'))
</script>

<template>
  <div>
    <PageHeader title="Nuevo paciente" />
    <div class="px-6 py-5">
      <div class="card max-w-3xl p-5">
        <div class="mb-5 flex items-start gap-3">
          <button class="mt-0.5 text-slate-500 hover:text-ink-900" aria-label="Volver" @click="back"><ArrowLeft class="size-5" /></button>
          <div>
            <h2 class="text-[15px] font-semibold">Datos del paciente</h2>
            <p class="text-sm text-slate-500">La ficha clínica es independiente de la ficha comercial de facturación.</p>
          </div>
        </div>
        <PatientForm @cancel="back" @saved="id => navigateTo(`/pacientes/${id}`, { replace: true })" />
      </div>
    </div>
  </div>
</template>
