<script setup lang="ts">
import { Plus, Search, Trash2, Printer, Eye } from 'lucide-vue-next'
import type { Quote, QuoteStatus } from '~/composables/useCrm'
import { quoteTotal } from '~/composables/useCrm'
import { money, todayIso } from '~/utils/format'

const { crm, seller, client, add, nextNumber } = useCrm()
const { products } = useCatalog()
function fromCatalog(it: { description: string; price: number }) {
  const p = products.value.find(x => x.active && x.name === it.description)
  if (p) it.price = p.price
}
const STATUSES: QuoteStatus[] = ['Borrador', 'Enviada', 'Aceptada', 'Rechazada']
const q = ref('')
const status = ref('')
const rows = computed(() => crm.value.quotes.filter(x =>
  (!status.value || x.status === status.value) &&
  `${x.number} ${client(x.clientId)?.name}`.toLowerCase().includes(q.value.trim().toLowerCase())))
const sum = (s: QuoteStatus) => crm.value.quotes.filter(x => x.status === s).reduce((a, x) => a + quoteTotal(x), 0)

// Crear / ver
const editing = ref<Quote | null>(null)
const viewing = ref<Quote | null>(null)
const error = ref('')
function openNew() {
  const in30 = new Date(); in30.setDate(in30.getDate() + 30)
  editing.value = { id: '', number: nextNumber('COT', crm.value.quotes), clientId: '', date: todayIso(), validUntil: in30.toISOString().slice(0, 10),
    items: [{ description: '', qty: 1, price: 0 }], discount: 0, status: 'Borrador', sellerId: 's1' }
  error.value = ''
}
function save() {
  const e = editing.value!; error.value = ''
  if (!e.clientId) return (error.value = 'Elige un cliente.')
  e.items = e.items.filter(i => i.description.trim())
  if (!e.items.length) return (error.value = 'Agrega al menos un ítem.')
  const { id, ...rest } = e
  add('quotes', { ...rest, discount: Number(e.discount) || 0 }); editing.value = null
}
</script>

<template>
  <div>
    <PageHeader title="Cotizaciones" />
    <div class="space-y-4 px-6 py-5">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button v-for="s in STATUSES" :key="s" class="card p-4 text-left transition hover:border-brand-500" :class="status === s && '!border-brand-500'" @click="status = status === s ? '' : s">
          <p class="text-lg font-bold text-ink-900 dark:text-white">{{ money(sum(s)) }}</p>
          <p class="text-sm text-slate-600">{{ s }} · {{ crm.quotes.filter(x => x.status === s).length }}</p>
        </button>
      </div>

      <div class="card p-5">
        <div class="flex flex-wrap items-start gap-3">
          <div class="mr-auto"><h2 class="text-base font-bold">Cotizaciones</h2><p class="text-sm text-slate-600">Presupuestos comerciales enviados a clientes.</p></div>
          <button class="btn-primary" @click="openNew"><Plus class="size-4" />Nueva cotización</button>
        </div>
        <div class="mt-5 grid gap-3 sm:grid-cols-[1fr_220px]">
          <div class="relative"><Search class="absolute left-3 top-2.5 size-4 text-slate-400" /><input v-model="q" class="input pl-9" placeholder="Buscar por número o cliente…" /></div>
          <select v-model="status" class="input"><option value="">Todos los estados</option><option v-for="s in STATUSES" :key="s">{{ s }}</option></select>
        </div>
        <div class="mt-5 overflow-x-auto">
          <table class="table-theme w-full text-sm">
            <thead><tr><th>Número</th><th>Cliente</th><th>Fecha</th><th>Válida hasta</th><th>Vendedor</th><th class="!text-right">Total</th><th>Estado</th><th class="!text-right">Acciones</th></tr></thead>
            <tbody>
              <tr v-for="x in rows" :key="x.id">
                <td class="font-semibold text-ink-900 dark:text-white">{{ x.number }}</td>
                <td>{{ client(x.clientId)?.name }}</td>
                <td>{{ x.date }}</td>
                <td :class="x.validUntil < todayIso() && x.status === 'Enviada' && 'text-red-600'">{{ x.validUntil }}</td>
                <td>{{ seller(x.sellerId) }}</td>
                <td class="text-right font-semibold">{{ money(quoteTotal(x)) }}</td>
                <td><select v-model="x.status" class="input h-8 w-32 text-xs"><option v-for="s in STATUSES" :key="s">{{ s }}</option></select></td>
                <td class="text-right"><button class="btn-outline h-8 px-2.5" title="Ver" @click="viewing = x"><Eye class="size-4" /></button></td>
              </tr>
              <tr v-if="!rows.length"><td colspan="8" class="py-10 text-center text-slate-500">No hay cotizaciones.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <AppModal v-if="editing" title="Nueva cotización" wide @close="editing = null">
      <form class="space-y-4" @submit.prevent="save">
        <div class="grid gap-4 sm:grid-cols-4">
          <div><label class="label">Número</label><input :value="editing.number" class="input bg-slate-100" readonly /></div>
          <div class="sm:col-span-3"><label class="label">Cliente *</label><select v-model="editing.clientId" class="input"><option value="" disabled>Selecciona un cliente</option><option v-for="c in crm.clients" :key="c.id" :value="c.id">{{ c.name }}</option></select></div>
          <div><label class="label">Fecha</label><input v-model="editing.date" type="date" class="input" /></div>
          <div><label class="label">Válida hasta</label><input v-model="editing.validUntil" type="date" class="input" /></div>
          <div class="sm:col-span-2"><label class="label">Vendedor</label><select v-model="editing.sellerId" class="input"><option v-for="s in crm.sellers" :key="s.id" :value="s.id">{{ s.name }}</option></select></div>
        </div>
        <table class="table-theme w-full text-sm">
          <thead><tr><th>Descripción</th><th class="w-24">Cant.</th><th class="w-32">Precio (S/)</th><th class="w-32 !text-right">Subtotal</th><th class="w-10" /></tr></thead>
          <tbody>
            <tr v-for="(it, i) in editing.items" :key="i">
              <td><input v-model="it.description" class="input" list="catalogo" placeholder="Escribe o elige del catálogo" @change="fromCatalog(it)" /></td>
              <td><input v-model.number="it.qty" type="number" min="1" class="input" /></td>
              <td><input v-model.number="it.price" type="number" min="0" class="input" /></td>
              <td class="text-right">{{ money(it.qty * it.price) }}</td>
              <td><button type="button" class="text-slate-400 hover:text-red-600" @click="editing.items.splice(i, 1)"><Trash2 class="size-4" /></button></td>
            </tr>
          </tbody>
        </table>
        <datalist id="catalogo"><option v-for="p in products.filter(x => x.active)" :key="p.id" :value="p.name">{{ p.sku }} · S/ {{ p.price }}</option></datalist>
        <div class="flex flex-wrap items-end justify-between gap-4">
          <button type="button" class="btn-outline" @click="editing.items.push({ description: '', qty: 1, price: 0 })"><Plus class="size-4" />Agregar ítem</button>
          <div class="w-64 space-y-2 text-sm">
            <div class="flex items-center justify-between gap-2"><span>Descuento (S/)</span><input v-model.number="editing.discount" type="number" min="0" class="input w-28 text-right" /></div>
            <div class="flex justify-between text-base font-bold text-ink-900 dark:text-white"><span>Total</span><span>{{ money(quoteTotal(editing)) }}</span></div>
          </div>
        </div>
        <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
        <div class="flex justify-end gap-2"><button type="button" class="btn-outline" @click="editing = null">Cancelar</button><button class="btn-primary">Guardar cotización</button></div>
      </form>
    </AppModal>

    <AppModal v-if="viewing" :title="viewing.number" wide @close="viewing = null">
      <div class="text-sm">
        <div class="flex justify-between">
          <div><p class="font-semibold text-ink-900 dark:text-white">{{ client(viewing.clientId)?.name }}</p><p class="text-slate-500">{{ client(viewing.clientId)?.docType }} {{ client(viewing.clientId)?.docNumber }}</p></div>
          <div class="text-right"><p>Fecha: {{ viewing.date }}</p><p>Válida hasta: {{ viewing.validUntil }}</p><StatusBadge :status="viewing.status" /></div>
        </div>
        <table class="table-theme mt-4 w-full">
          <thead><tr><th>Descripción</th><th class="!text-right">Cant.</th><th class="!text-right">Precio</th><th class="!text-right">Subtotal</th></tr></thead>
          <tbody><tr v-for="(it, i) in viewing.items" :key="i"><td>{{ it.description }}</td><td class="text-right">{{ it.qty }}</td><td class="text-right">{{ money(it.price) }}</td><td class="text-right">{{ money(it.qty * it.price) }}</td></tr></tbody>
        </table>
        <div class="mt-3 ml-auto w-60 space-y-1">
          <p class="flex justify-between"><span>Descuento</span><span>− {{ money(viewing.discount) }}</span></p>
          <p class="flex justify-between text-base font-bold text-ink-900 dark:text-white"><span>Total</span><span>{{ money(quoteTotal(viewing)) }}</span></p>
        </div>
        <div class="mt-5 flex justify-end"><button class="btn-outline" onclick="window.print()"><Printer class="size-4" />Imprimir</button></div>
      </div>
    </AppModal>
  </div>
</template>
