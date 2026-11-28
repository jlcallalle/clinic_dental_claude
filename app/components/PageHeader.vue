<script setup lang="ts">
// Encabezado de página al estilo del theme: etiqueta en mayúsculas + título grande + acciones.
defineProps<{ title: string; subtitle?: string; section?: string }>()
</script>

<template>
  <div class="px-6 pt-6">
    <p class="text-base font-semibold uppercase text-slate-700 dark:text-slate-300">{{ section ?? title }}</p>
    <div class="mt-4 flex flex-wrap items-end gap-4">
      <div class="mr-auto">
        <slot name="pre" />
        <h1 v-if="section" class="text-[26px] font-bold leading-tight">{{ title }}</h1>
        <p v-if="subtitle" class="mt-1 text-sm text-slate-600">{{ subtitle }}</p>
        <slot name="sub" />
      </div>
      <slot name="actions" />
    </div>
  </div>
</template>
