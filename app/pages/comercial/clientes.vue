<script setup lang="ts">
import { Plus, Search, Building2, User } from 'lucide-vue-next'
import { money, todayIso } from '~/utils/format'
import { quoteTotal } from '~/composables/useCrm'

const { crm, seller, add } = useCrm()
const q = ref('')
const type = ref('')
const rows = computed(() => crm.value.clients.filter(c =>
  (!type.value || c.type === type.value) &&
  `${c.name} ${c.docNumber} ${c.phone} ${c.email}`.toLowerCase().includes(q.value.trim().toLowerCase())))
const stats = (id: string) => ({
  opps: crm.value.opportunities.filter(o => o.clientId === id && o.status === 'Abierta').length,
  quoted: crm.value.quotes.filter(x => x.clientId === id).reduce((s, x) => s + quoteTotal(x), 0),
  contracts: crm.value.contracts.filter(k => k.clientId === id && k.status !== 'Finalizado').length,
})

const showNew = ref(false)
const f = reactive({ name: '', type: 'Persona', docType: 'DNI', docNumber: '', phone: '', email: '', sellerId: 's1' })
const error = ref('')
function save() {
  error.value = ''
  if (!f.name.trim()) return (error.value = 'El nombre es obligatorio.')
  if (f.type === 'Empresa' && !/^\d{11}$/.test(f.docNumber)) return (error.value = 'El RUC debe tener 11 dígitos.')
  add('clients', { ...f, createdAt: todayIso(), tags: [] })
  Object.assign(f, { name: '', docNumber: '', phone: '', email: '' }); showNew.value = false
}
watch(() => f.type, t => (f.docType = t === 'Empresa' ? 'RUC' : 'DNI'))
</script>

<template>
  <div>
    <PageHeader title="Clientes" />
    <div class="px-6 py-5">
      <div class="card p-5">
        <div class="flex flex-wrap items-start gap-3">
          <div class="mr-auto">
            <h2 class="flex items-center gap-2 text-base font-bold">Clientes <span class="rounded-md border border-line px-1.5 text-[11px] font-semibold">{{ crm.clients.length }}</span></h2>
            <p class="text-sm text-slate-600">Personas y empresas a las que se emiten cotizaciones, contratos y comprobantes.</p>
          </div>
          <button class="btn-primary" @click="showNew = true"><Plus class="size-4" />Nuevo cliente</button>
        </div>
        <div class="mt-5 grid gap-3 sm:grid-cols-[1fr_220px]">
          <div class="relative"><Search class="absolute left-3 top-2.5 size-4 text-slate-400" /><input v-model="q" class="input pl-9" placeholder="Buscar por nombre, documento, teléfono o correo…" /></div>
          <select v-model="type" class="input"><option value="">Personas y empresas</option><option>Persona</option><option>Empresa</option></select>
        </div>
        <div class="mt-5 overflow-x-auto">
          <table class="table-theme w-full text-sm">
            <thead><tr><th>Cliente</th><th>Documento</th><th>Contacto</th><th>Vendedor</th><th class="!text-center">Oport.</th><th class="!text-right">Cotizado</th><th class="!text-center">Contratos</th><th>Etiquetas</th></tr></thead>
            <tbody>
              <tr v-for="c in rows" :key="c.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td>
                  <div class="flex items-center gap-2.5">
                    <span class="grid size-8 place-items-center rounded-full" :class="c.type === 'Empresa' ? 'bg-[#f3eefe] text-[#a178f2]' : 'bg-[#eefbf8] text-[#2a9d8b]'"><Building2 v-if="c.type === 'Empresa'" class="size-4" /><User v-else class="size-4" /></span>
                    <div><p class="font-medium text-ink-900 dark:text-white">{{ c.name }}</p>
                      <NuxtLink v-if="c.patientId" :to="`/pacientes/${c.patientId}`" class="text-xs text-brand-700 hover:underline">Ver ficha clínica</NuxtLink>
                      <p v-else class="text-xs text-slate-400">{{ c.type }}</p></div>
                  </div>
                </td>
                <td>{{ c.docType }} {{ c.docNumber || '—' }}</td>
                <td><p>{{ c.phone || '—' }}</p><p class="text-xs text-slate-400">{{ c.email }}</p></td>
                <td>{{ seller(c.sellerId) }}</td>
                <td class="text-center">{{ stats(c.id).opps }}</td>
                <td class="text-right">{{ money(stats(c.id).quoted) }}</td>
                <td class="text-center">{{ stats(c.id).contracts }}</td>
                <td><span v-for="t in c.tags" :key="t" class="mr-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">{{ t }}</span></td>
              </tr>
              <tr v-if="!rows.length"><td colspan="8" class="py-10 text-center text-slate-500">No se encontraron clientes.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <AppModal v-if="showNew" title="Nuevo cliente" @close="showNew = false">
      <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
        <div><label class="label">Tipo</label><select v-model="f.type" class="input"><option>Persona</option><option>Empresa</option></select></div>
        <div><label class="label">{{ f.docType }}</label><input v-model="f.docNumber" class="input" /></div>
        <div class="col-span-2"><label class="label">{{ f.type === 'Empresa' ? 'Razón social' : 'Nombre completo' }} *</label><input v-model="f.name" class="input" /></div>
        <div><label class="label">Teléfono</label><input v-model="f.phone" class="input" /></div>
        <div><label class="label">Correo</label><input v-model="f.email" type="email" class="input" /></div>
        <div class="col-span-2"><label class="label">Vendedor</label><select v-model="f.sellerId" class="input"><option v-for="s in crm.sellers" :key="s.id" :value="s.id">{{ s.name }}</option></select></div>
        <p v-if="error" class="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
        <div class="col-span-2 flex justify-end gap-2"><button type="button" class="btn-outline" @click="showNew = false">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>
  </div>
</template>
