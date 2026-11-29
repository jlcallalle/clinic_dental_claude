<script setup lang="ts">
import { Plus, Search, MoreVertical, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, Inbox } from 'lucide-vue-next'
import type { Product } from '~/composables/useCatalog'
import { UNITS, CATEGORIES } from '~/composables/useCatalog'

const { products, save, remove } = useCatalog()
const f = reactive({ name: '', sku: '' })
const rows = computed(() => products.value
  .filter(p => p.name.toLowerCase().includes(f.name.trim().toLowerCase()) && p.sku.toLowerCase().includes(f.sku.trim().toLowerCase()))
  .sort((a, b) => a.name.localeCompare(b.name, 'es')))

const perPage = ref(10)
const page = ref(0)
watch(f, () => (page.value = 0))
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / perPage.value)))
const visible = computed(() => rows.value.slice(page.value * perPage.value, (page.value + 1) * perPage.value))
const range = computed(() => {
  if (!rows.value.length) return '0 of 0'
  const s = page.value * perPage.value + 1
  return `${s} – ${Math.min(s + perPage.value - 1, rows.value.length)} of ${rows.value.length}`
})
const price = (p: Product) => (p.currency === 'USD' ? 'US$ ' : 'S/ ') + p.price.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Menú de acciones y formulario
const menu = ref<string | null>(null)
const editing = ref<Product | null>(null)
const error = ref('')
function openNew() {
  editing.value = { id: '', name: '', sku: '', type: 'Servicio', unit: UNITS[0]!, price: 0, tax: 18, currency: 'PEN', category: CATEGORIES[0]!, active: true, description: '' }
  error.value = ''
}
function edit(p: Product) { editing.value = { ...p }; menu.value = null; error.value = '' }
function duplicate(p: Product) { editing.value = { ...p, id: '', name: `${p.name} (copia)`, sku: `${p.sku}-2` }; menu.value = null }
function submit() {
  const e = editing.value!; error.value = ''
  if (!e.name.trim()) return (error.value = 'El nombre es obligatorio.')
  if (!/^[A-Z0-9-]{2,20}$/.test(e.sku)) return (error.value = 'El SKU debe tener de 2 a 20 caracteres: letras mayúsculas, números o guiones.')
  if (products.value.some(p => p.sku === e.sku && p.id !== e.id)) return (error.value = `Ya existe un producto con el SKU ${e.sku}.`)
  if (e.price < 0) return (error.value = 'El precio no puede ser negativo.')
  save({ ...e, price: Number(e.price) || 0, tax: Number(e.tax) || 0 }); editing.value = null
}
function del(p: Product) { menu.value = null; if (confirm(`¿Eliminar "${p.name}" del catálogo?`)) remove(p.id) }
</script>

<template>
  <div @click="menu = null">
    <PageHeader section="Datos maestros" title="Productos y servicios" subtitle="Catálogo con precios e impuestos que usan las cotizaciones y el plan de tratamiento del odontograma.">
      <template #actions><button class="btn-primary" @click.stop="openNew"><Plus class="size-4" />Nuevo producto o servicio</button></template>
    </PageHeader>

    <div class="px-6 py-5">
      <div class="card overflow-x-auto">
        <table class="w-full min-w-[900px] text-sm">
          <thead class="text-left text-xs font-semibold uppercase text-[#253047] dark:text-slate-200">
            <tr class="bg-slate-200 dark:bg-slate-800">
              <th class="px-4 py-3.5">Nombre</th><th class="px-4 py-3.5">SKU</th><th class="px-4 py-3.5">Tipo</th><th class="px-4 py-3.5">Unidad</th>
              <th class="px-4 py-3.5">Precio</th><th class="px-4 py-3.5">Impuesto</th><th class="px-4 py-3.5">Moneda</th><th class="px-4 py-3.5 text-right">Acciones</th>
            </tr>
            <tr class="border-b border-line normal-case dark:border-slate-800">
              <th class="px-2 py-2.5 font-normal"><div class="relative"><input v-model="f.name" class="input h-10 pr-9" placeholder="Buscar por Nombre" /><Search class="absolute right-3 top-3 size-4 text-slate-500" /></div></th>
              <th class="px-2 py-2.5 font-normal"><div class="relative w-36"><input v-model="f.sku" class="input h-10 pr-9" placeholder="Buscar por SKU" /><Search class="absolute right-3 top-3 size-4 text-slate-500" /></div></th>
              <th colspan="6" />
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in visible" :key="p.id" class="border-b border-[#edf1f5] even:bg-slate-50/60 hover:bg-slate-50 dark:border-slate-800 dark:even:bg-slate-800/30" :class="!p.active && 'opacity-50'">
              <td class="max-w-64 truncate px-4 py-3"><button class="truncate text-left text-brand-700 hover:underline" :title="p.name" @click.stop="edit(p)">{{ p.name }}</button></td>
              <td class="px-4 py-3">{{ p.sku }}</td>
              <td class="px-4 py-3">{{ p.type }}</td>
              <td class="px-4 py-3">{{ p.unit }}</td>
              <td class="px-4 py-3">{{ price(p) }}</td>
              <td class="px-4 py-3">{{ p.tax.toFixed(2) }}%</td>
              <td class="px-4 py-3">{{ p.currency }}</td>
              <td class="relative px-4 py-3 text-right">
                <button class="rounded p-1 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Acciones" @click.stop="menu = menu === p.id ? null : p.id"><MoreVertical class="size-4" /></button>
                <div v-if="menu === p.id" class="card absolute right-4 z-20 mt-1 w-44 py-1 text-left shadow-lg" @click.stop>
                  <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="edit(p)">Editar</button>
                  <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="duplicate(p)">Duplicar</button>
                  <button class="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="p.active = !p.active; menu = null">{{ p.active ? 'Desactivar' : 'Activar' }}</button>
                  <button class="block w-full px-3 py-2 text-left text-red-600 hover:bg-slate-50 dark:hover:bg-slate-800" @click="del(p)">Eliminar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!visible.length" class="flex flex-col items-center py-12 text-center">
          <Inbox class="size-7 text-slate-500" />
          <p class="mt-2 font-semibold text-ink-900 dark:text-white">No hay datos para mostrar</p>
          <p class="text-sm text-slate-500">Ajusta los filtros o intenta con otra búsqueda.</p>
        </div>
      </div>

      <div class="mt-4 flex items-center gap-4 px-4 text-sm text-slate-700 dark:text-slate-300">
        <span>Items per page:</span>
        <select v-model.number="perPage" class="input w-20" @change="page = 0"><option>10</option><option>25</option><option>50</option></select>
        <span>{{ range }}</span>
        <button :disabled="page === 0" class="disabled:opacity-30" aria-label="Primera página" @click="page = 0"><ChevronsLeft class="size-5" /></button>
        <button :disabled="page === 0" class="disabled:opacity-30" aria-label="Página anterior" @click="page--"><ChevronLeft class="size-5" /></button>
        <button :disabled="page >= pages - 1" class="disabled:opacity-30" aria-label="Página siguiente" @click="page++"><ChevronRight class="size-5" /></button>
        <button :disabled="page >= pages - 1" class="disabled:opacity-30" aria-label="Última página" @click="page = pages - 1"><ChevronsRight class="size-5" /></button>
      </div>
    </div>

    <AppModal v-if="editing" :title="editing.id ? 'Editar producto o servicio' : 'Nuevo producto o servicio'" wide @close="editing = null">
      <form class="grid gap-4 sm:grid-cols-3" @submit.prevent="submit">
        <div class="sm:col-span-2"><label class="label">Nombre *</label><input v-model="editing.name" class="input" /></div>
        <div><label class="label">SKU *</label><input v-model="editing.sku" class="input uppercase" @input="editing.sku = editing.sku.toUpperCase()" placeholder="DD-XXXX" /></div>
        <div><label class="label">Tipo</label><select v-model="editing.type" class="input"><option>Servicio</option><option>Producto</option></select></div>
        <div><label class="label">Unidad</label><select v-model="editing.unit" class="input"><option v-for="u in UNITS" :key="u">{{ u }}</option></select></div>
        <div><label class="label">Categoría</label><select v-model="editing.category" class="input"><option v-for="c in CATEGORIES" :key="c">{{ c }}</option></select></div>
        <div><label class="label">Precio *</label><input v-model.number="editing.price" type="number" min="0" step="0.01" class="input" /></div>
        <div><label class="label">Impuesto (%)</label><select v-model.number="editing.tax" class="input"><option :value="18">18% IGV</option><option :value="0">0% Exonerado</option></select></div>
        <div><label class="label">Moneda</label><select v-model="editing.currency" class="input"><option>PEN</option><option>USD</option></select></div>
        <div class="sm:col-span-3"><label class="label">Descripción</label><textarea v-model="editing.description" rows="2" class="input" /></div>
        <label class="flex items-center gap-2 text-sm sm:col-span-3"><input v-model="editing.active" type="checkbox" class="accent-ink-900" />Activo (disponible en cotizaciones y en el odontograma)</label>
        <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-3">{{ error }}</p>
        <div class="flex justify-end gap-2 sm:col-span-3"><button type="button" class="btn-outline" @click="editing = null">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>
  </div>
</template>
