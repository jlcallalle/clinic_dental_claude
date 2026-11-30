<script setup lang="ts">
// Interruptor accesible (role="switch").
defineProps<{ label?: string }>()
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <button type="button" role="switch" :aria-checked="model" :aria-label="label"
    class="relative h-5 w-9 shrink-0 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    :class="model ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'" @click="model = !model">
    <span class="absolute top-0.5 size-4 rounded-full bg-white shadow transition-all" :class="model ? 'left-[18px]' : 'left-0.5'" />
  </button>
</template>
