<script setup lang="ts">
import {
  Home, HeartPulse, BarChart3, Wallet, Users, Settings, ChevronRight,
  CalendarDays, TriangleAlert, ClipboardList, LineChart, Stethoscope,
} from 'lucide-vue-next'

defineProps<{ collapsed: boolean }>()
const route = useRoute()

type Item = { to: string; label: string; icon?: any; children?: { to: string; label: string }[] }
const groups: { key: string; label: string; icon: any; items: Item[] }[] = [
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
    { to: '/comercial/mi-dia', label: 'Mi día comercial', icon: CalendarDays },
    { to: '/comercial/consola', label: 'Consola de ventas', icon: LineChart },
    { to: '/comercial/clientes', label: 'Clientes', icon: Users },
    { to: '/comercial/leads', label: 'Leads', icon: Users },
    { to: '/comercial/oportunidades', label: 'Oportunidades', icon: LineChart },
    { to: '/comercial/embudos', label: 'Embudos y etapas', icon: Settings },
    { to: '/comercial/cotizaciones', label: 'Cotizaciones', icon: ClipboardList },
    { to: '/comercial/contratos', label: 'Contratos', icon: ClipboardList },
    { to: '/comercial/marketing', label: 'Marketing', icon: LineChart, children: [
      { to: '/comercial/marketing/campanas', label: 'Campañas' },
      { to: '/comercial/marketing/segmentos', label: 'Segmentos' },
      { to: '/comercial/marketing/plantillas', label: 'Plantillas de mensajes' },
    ] },
  ] },
  { key: 'finanzas', label: 'Finanzas', icon: Wallet, items: [
    { to: '/finanzas/mis-gastos', label: 'Mis gastos' },
    { to: '/finanzas/facturacion', label: 'Facturación' },
    { to: '/finanzas/sunat', label: 'SUNAT' },
    { to: '/finanzas/cobranza', label: 'Cobranza' },
    { to: '/finanzas/tesoreria', label: 'Tesorería' },
    { to: '/finanzas/impuestos', label: 'Impuestos' },
    { to: '/finanzas/contabilidad', label: 'Contabilidad' },
  ] },
  { key: 'rrhh', label: 'Recursos humanos', icon: Users, items: [
    { to: '/rrhh/profesionales', label: 'Profesionales', icon: Stethoscope },
  ] },
  { key: 'admin', label: 'Administración', icon: Settings, items: [
    { to: '/admin/configuracion', label: 'Configuración de compañía' },
    { to: '/admin/auditoria', label: 'Auditoría' },
    { to: '/maestros', label: 'Datos maestros', children: [
      { to: '/maestros/bancos', label: 'Bancos' },
      { to: '/maestros/paises', label: 'Países' },
      { to: '/maestros/ciudades', label: 'Ciudades' },
      { to: '/maestros/tipos-de-cambio', label: 'Tipos de cambio' },
      { to: '/maestros/unidades-de-medida', label: 'Unidades de medida' },
      { to: '/maestros/productos', label: 'Productos y servicios' },
      { to: '/maestros/categorias-de-producto', label: 'Categorías de producto' },
      { to: '/maestros/catalogo-cie-11', label: 'Catálogo CIE-11' },
    ] },
    { to: '/admin/plantillas-documentos', label: 'Plantillas de documentos' },
  ] },
]

const open = ref<Record<string, boolean>>({})
watch(() => route.path, (p) => {
  for (const g of groups) for (const i of g.items) if (p.startsWith(i.to)) { open.value[g.key] = true; if (i.children) open.value[i.to] = true }
}, { immediate: true })
</script>

<template>
  <aside
    class="flex h-full shrink-0 flex-col bg-side-900 text-side-text shadow-[0_12px_24px_rgba(18,38,63,0.03)] transition-all duration-200"
    :class="collapsed ? 'w-[70px]' : 'w-[250px]'"
  >
    <!-- Logo -->
    <div class="flex h-[70px] shrink-0 items-center justify-center border-b border-white/5 px-4">
      <NuxtLink to="/" class="flex items-center gap-2.5" title="Inicio">
        <span class="grid size-10 place-items-center rounded-lg bg-brand-500 text-white"><Stethoscope class="size-5" /></span>
        <span v-if="!collapsed" class="text-[15px] font-semibold leading-tight text-white">Dental<br><span class="font-normal text-side-text">Callalle</span></span>
      </NuxtLink>
    </div>

    <nav class="flex-1 overflow-y-auto pb-6 pt-5 text-sm">
      <p v-if="!collapsed" class="px-6 pb-2 text-[11px] font-medium uppercase tracking-[0.05em] text-side-title">Menú</p>
      <NuxtLink
        to="/"
        class="flex items-center gap-3 px-6 py-2.5 transition hover:text-white"
        :class="[route.path === '/' && 'text-white', collapsed && 'justify-center px-0']"
        title="Inicio"
      >
        <Home class="size-[18px] shrink-0" /><span v-if="!collapsed">Inicio</span>
      </NuxtLink>

      <div v-for="g in groups" :key="g.key">
        <button
          class="flex w-full items-center gap-3 px-6 py-2.5 transition hover:text-white"
          :class="[(open[g.key] || g.items.some(i => route.path.startsWith(i.to))) && 'font-semibold text-white', collapsed && 'justify-center px-0']"
          :title="g.label"
          @click="open[g.key] = !open[g.key]"
        >
          <component :is="g.icon" class="size-[18px] shrink-0" />
          <template v-if="!collapsed">
            <span class="flex-1 text-left">{{ g.label }}</span>
            <ChevronRight class="size-4 transition" :class="open[g.key] && 'rotate-90'" />
          </template>
        </button>
        <ul v-if="open[g.key] && !collapsed" class="pb-2 pl-11">
          <li v-for="i in g.items" :key="i.to">
            <template v-if="i.children">
              <button class="flex w-full items-center px-3 py-1.5 pr-6 text-left text-side-muted transition hover:text-white"
                :class="route.path.startsWith(i.to) && '!text-white'" @click="open[i.to] = !open[i.to]">
                <span class="flex-1">{{ i.label }}</span><ChevronRight class="size-3.5 transition" :class="open[i.to] && 'rotate-90'" />
              </button>
              <ul v-if="open[i.to]" class="pl-4">
                <li v-for="c in i.children" :key="c.to">
                  <NuxtLink :to="c.to" class="block px-3 py-1.5 text-side-muted transition hover:text-white" :class="route.path.startsWith(c.to) && '!text-white'">{{ c.label }}</NuxtLink>
                </li>
              </ul>
            </template>
            <NuxtLink
              v-else
              :to="i.to"
              class="block px-3 py-1.5 text-side-muted transition hover:text-white"
              :class="route.path.startsWith(i.to) && '!text-white'"
            >{{ i.label }}</NuxtLink>
          </li>
        </ul>
      </div>
    </nav>
  </aside>
</template>
