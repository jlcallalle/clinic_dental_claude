<script setup lang="ts">
import { X } from 'lucide-vue-next'
defineProps<{ title: string; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
onMounted(() => {
  const h = (e: KeyboardEvent) => e.key === 'Escape' && emit('close')
  window.addEventListener('keydown', h)
  onBeforeUnmount(() => window.removeEventListener('keydown', h))
})
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" @mousedown.self="emit('close')">
      <div class="card max-h-[90vh] w-full overflow-y-auto p-6" :class="wide ? 'max-w-3xl' : 'max-w-lg'">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-lg font-semibold">{{ title }}</h2>
          <button class="text-slate-400 hover:text-slate-700" aria-label="Cerrar" @click="emit('close')"><X class="size-5" /></button>
        </div>
        <slot />
      </div>
    </div>
  </Teleport>
</template>
