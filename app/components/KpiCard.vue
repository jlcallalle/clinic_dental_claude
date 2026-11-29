<script setup lang="ts">
// Tarjeta de indicador al estilo del theme: icono con color, valor y etiqueta.
defineProps<{ label: string; value: string | number; sub?: string; icon?: any; tone?: 'teal' | 'orange' | 'pink' | 'purple' }>()
const TONES = {
  teal: 'bg-[#eefbf8] text-[#2a9d8b]', orange: 'bg-[#fff1e8] text-[#ff9351]',
  pink: 'bg-[#fdeef0] text-[#ff704d]', purple: 'bg-[#f3eefe] text-[#a178f2]',
}
</script>

<template>
  <div class="card flex items-center gap-4 p-4">
    <span v-if="icon" class="grid size-11 shrink-0 place-items-center rounded-lg" :class="TONES[tone ?? 'teal']">
      <component :is="icon" class="size-5" />
    </span>
    <div class="min-w-0">
      <p class="truncate text-[22px] font-bold leading-tight text-ink-900 dark:text-white">{{ value }}</p>
      <p class="truncate text-sm text-slate-600">{{ label }}</p>
      <p v-if="sub" class="truncate text-xs text-slate-400">{{ sub }}</p>
    </div>
  </div>
</template>
