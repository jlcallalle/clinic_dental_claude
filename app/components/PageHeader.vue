<script setup lang="ts">
defineProps<{ title: string; subtitle?: string }>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-4 border-b border-slate-200 bg-white px-8 py-5 dark:border-slate-800 dark:bg-slate-900">
    <div class="mr-auto">
      <slot name="pre" />
      <h1 class="text-2xl font-semibold text-ink-900 dark:text-white">{{ title }}</h1>
      <p v-if="subtitle" class="mt-0.5 text-sm text-slate-500">{{ subtitle }}</p>
      <slot name="sub" />
    </div>
    <slot name="actions" />
  </div>
</template>
