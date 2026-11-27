<script setup lang="ts">
import { Menu, Moon, Sun, Maximize, Search } from 'lucide-vue-next'

const collapsed = ref(false)
const dark = ref(false)
const q = ref('')
const { db } = useClinic()

onMounted(() => {
  dark.value = localStorage.getItem('theme') === 'dark'
  document.documentElement.classList.toggle('dark', dark.value)
})
function toggleDark() {
  dark.value = !dark.value
  document.documentElement.classList.toggle('dark', dark.value)
  localStorage.setItem('theme', dark.value ? 'dark' : 'light')
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen()
}
const results = computed(() => {
  const t = q.value.trim().toLowerCase()
  if (t.length < 2) return []
  return db.value.patients.filter(p =>
    `${p.firstName} ${p.lastName} ${p.hc} ${p.docNumber}`.toLowerCase().includes(t)).slice(0, 6)
})
function go(id: string) { q.value = ''; navigateTo(`/pacientes/${id}`) }
</script>

<template>
  <div class="flex h-full">
    <AppSidebar :collapsed="collapsed" />
    <div class="flex min-w-0 flex-1 flex-col">
      <header class="flex h-16 shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-6 dark:border-slate-800 dark:bg-slate-900">
        <button class="text-slate-500 hover:text-slate-800" aria-label="Menú" @click="collapsed = !collapsed">
          <Menu class="size-6" />
        </button>
        <div class="relative ml-auto w-72">
          <Search class="absolute left-3 top-2.5 size-4 text-slate-400" />
          <input v-model="q" class="input pl-9" placeholder="Buscar paciente, HC o documento" />
          <div v-if="results.length" class="card absolute z-30 mt-1 w-full overflow-hidden">
            <button
              v-for="p in results" :key="p.id"
              class="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
              @click="go(p.id)"
            >
              {{ p.lastName }} {{ p.firstName }}
              <span class="text-xs text-slate-400">· {{ p.hc }} · {{ p.docNumber }}</span>
            </button>
          </div>
        </div>
        <button class="text-slate-500 hover:text-slate-800" aria-label="Tema" @click="toggleDark">
          <Sun v-if="dark" class="size-5" /><Moon v-else class="size-5" />
        </button>
        <button class="text-slate-500 hover:text-slate-800" aria-label="Pantalla completa" @click="fullscreen">
          <Maximize class="size-5" />
        </button>
      </header>
      <main class="min-h-0 flex-1 overflow-y-auto">
        <slot />
      </main>
    </div>
  </div>
</template>
