<script setup lang="ts">
import { Menu, Moon, Sun, Maximize, Search, CircleUserRound, ChevronDown, LogOut, User } from 'lucide-vue-next'

const collapsed = ref(false)
const dark = ref(false)
const q = ref('')
const userMenu = ref(false)
const { db } = useClinic()

onMounted(() => {
  dark.value = localStorage.getItem('theme') === 'dark'
  document.documentElement.classList.toggle('dark', dark.value)
  const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('[data-user-menu]')) userMenu.value = false }
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') userMenu.value = false }
  document.addEventListener('click', close)
  document.addEventListener('keydown', esc)
  onBeforeUnmount(() => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc) })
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
      <header class="z-20 flex h-[70px] shrink-0 items-center gap-4 bg-white px-6 shadow-[0_12px_24px_rgba(18,38,63,0.03)] dark:bg-slate-900">
        <button class="text-slate-600 hover:text-ink-900" aria-label="Menú" @click="collapsed = !collapsed">
          <Menu class="size-5" />
        </button>
        <div class="relative ml-auto w-72">
          <Search class="absolute left-3 top-2.5 size-4 text-slate-400" />
          <input v-model="q" class="input border-transparent bg-slate-100 pl-9 dark:bg-slate-800" placeholder="Buscar paciente, HC o documento" />
          <div v-if="results.length" class="card absolute z-30 mt-1 w-full overflow-hidden shadow-lg">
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
        <button class="text-slate-600 hover:text-ink-900" aria-label="Tema" @click="toggleDark">
          <Sun v-if="dark" class="size-5" /><Moon v-else class="size-5" />
        </button>
        <button class="text-slate-600 hover:text-ink-900" aria-label="Pantalla completa" @click="fullscreen">
          <Maximize class="size-5" />
        </button>
        <div class="relative" data-user-menu>
          <button class="flex items-center gap-2 text-sm text-[#555b6d] dark:text-slate-300" :aria-expanded="userMenu" @click="userMenu = !userMenu">
            <CircleUserRound class="size-7 text-slate-700 dark:text-slate-300" />
            <span class="hidden sm:inline">Jorge Callalle</span><ChevronDown class="size-3.5" />
          </button>
          <div v-if="userMenu" class="card absolute right-0 top-full z-30 mt-3 w-44 py-1 shadow-lg">
            <span class="flex items-center gap-2 px-4 py-2 text-slate-500"><User class="size-4" />Administrador</span>
            <button class="flex w-full items-center gap-2 px-4 py-2 text-left text-[#f46a6a] hover:bg-slate-50 dark:hover:bg-slate-800"><LogOut class="size-4" />Salir</button>
          </div>
        </div>
      </header>
      <main class="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div class="flex-1"><slot /></div>
        <footer class="flex h-[60px] shrink-0 items-center justify-between bg-[#f2f2f5] px-6 text-sm text-[#74788d] dark:bg-slate-900">
          <span>{{ new Date().getFullYear() }} © Dental Callalle</span>
          <span>Panel administrativo</span>
        </footer>
      </main>
    </div>
  </div>
</template>
