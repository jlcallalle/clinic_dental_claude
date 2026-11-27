<script setup lang="ts">
import {
  Home, HeartPulse, BarChart3, Wallet, Users, Settings, ChevronRight,
  CalendarDays, TriangleAlert, ClipboardList, LineChart, Stethoscope, Bell, CircleUserRound,
} from 'lucide-vue-next'

defineProps<{ collapsed: boolean }>()
const route = useRoute()

const groups = [
  {
    key: 'clinica', label: 'Clínica', icon: HeartPulse,
    items: [
      { to: '/pacientes', label: 'Pacientes', icon: HeartPulse },
      { to: '/agenda', label: 'Agenda', icon: CalendarDays },
      { to: '/clinica/resultados-criticos', label: 'Resultados críticos', icon: TriangleAlert },
      { to: '/clinica/pendientes-codificar', label: 'Pendientes de codificar', icon: ClipboardList },
      { to: '/clinica/reportes', label: 'Reportes clínicos', icon: LineChart },
    ],
  },
  { key: 'comercial', label: 'Comercial y CRM', icon: BarChart3, items: [
    { to: '/comercial/presupuestos', label: 'Presupuestos', icon: ClipboardList },
    { to: '/comercial/campanas', label: 'Campañas', icon: LineChart },
  ] },
  { key: 'finanzas', label: 'Finanzas', icon: Wallet, items: [
    { to: '/finanzas/caja', label: 'Caja', icon: Wallet },
    { to: '/finanzas/comprobantes', label: 'Comprobantes', icon: ClipboardList },
  ] },
  { key: 'rrhh', label: 'Recursos humanos', icon: Users, items: [
    { to: '/rrhh/profesionales', label: 'Profesionales', icon: Stethoscope },
  ] },
  { key: 'admin', label: 'Administración', icon: Settings, items: [
    { to: '/admin/usuarios', label: 'Usuarios', icon: Users },
    { to: '/admin/consultorios', label: 'Consultorios', icon: Settings },
  ] },
]

const open = ref<Record<string, boolean>>({})
watch(() => route.path, (p) => {
  for (const g of groups) if (g.items.some(i => p.startsWith(i.to))) open.value[g.key] = true
}, { immediate: true })
</script>

<template>
  <aside
    class="flex h-full shrink-0 flex-col bg-ink-900 text-slate-300 transition-all duration-200"
    :class="collapsed ? 'w-[72px]' : 'w-64'"
  >
    <div class="flex h-16 items-center justify-between px-4">
      <NuxtLink to="/" class="flex items-center gap-2">
        <span class="grid size-9 place-items-center rounded-xl bg-brand-500 text-white">
          <Stethoscope class="size-5" />
        </span>
        <span v-if="!collapsed" class="text-[15px] font-semibold text-white">Dental Callalle</span>
      </NuxtLink>
      <div v-if="!collapsed" class="flex gap-2 text-slate-400">
        <Bell class="size-5" /><CircleUserRound class="size-5" />
      </div>
    </div>

    <div v-if="!collapsed" class="flex flex-col items-center px-4 pb-5 pt-3">
      <div class="grid size-16 place-items-center rounded-full bg-slate-600 text-xl font-semibold text-white">JC</div>
      <p class="mt-3 text-sm font-semibold uppercase tracking-wide text-white">Jorge Callalle</p>
      <p class="text-xs text-slate-400">Administrador</p>
    </div>

    <nav class="flex-1 space-y-1 overflow-y-auto px-2 pb-6 text-sm">
      <NuxtLink
        to="/"
        class="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-ink-700"
        :class="route.path === '/' && 'bg-ink-700 font-semibold text-white'"
      >
        <Home class="size-5 shrink-0" /><span v-if="!collapsed">Inicio</span>
      </NuxtLink>

      <div v-for="g in groups" :key="g.key">
        <button
          class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-ink-700"
          :title="g.label"
          @click="open[g.key] = !open[g.key]"
        >
          <component :is="g.icon" class="size-5 shrink-0" />
          <template v-if="!collapsed">
            <span class="flex-1 text-left">{{ g.label }}</span>
            <ChevronRight class="size-4 transition" :class="open[g.key] && 'rotate-90'" />
          </template>
        </button>
        <div v-if="open[g.key] && !collapsed" class="mt-1 space-y-1">
          <NuxtLink
            v-for="i in g.items" :key="i.to" :to="i.to"
            class="flex items-center gap-3 rounded-lg py-2 pl-10 pr-3 hover:bg-ink-700"
            :class="route.path.startsWith(i.to) && 'bg-ink-700 font-semibold text-white'"
          >
            <component :is="i.icon" class="size-4 shrink-0" />{{ i.label }}
          </NuxtLink>
        </div>
      </div>
    </nav>
  </aside>
</template>
