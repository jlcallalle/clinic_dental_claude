<script setup lang="ts">
import { Hammer } from 'lucide-vue-next'
const route = useRoute()
const title = computed(() => {
  const last = String((route.params.slug as string[])?.at(-1) ?? '')
  return last.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
})
</script>

<template>
  <div>
    <PageHeader :title="title" />
    <div class="grid place-items-center px-8 py-24 text-center">
      <Hammer class="size-10 text-slate-400" />
      <p class="mt-4 font-medium">Módulo en construcción</p>
      <p class="mt-1 text-sm text-slate-500">Esta sección llegará en una próxima etapa.</p>
      <NuxtLink to="/" class="btn-outline mt-6">Volver al inicio</NuxtLink>
    </div>
  </div>
</template>
