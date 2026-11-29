<script setup lang="ts">
import { Plus, Search, FileCheck2, AlarmClock, Archive } from 'lucide-vue-next'
import type { ContractStatus } from '~/composables/useCrm'
import { money, todayIso } from '~/utils/format'

const { crm, client, add, nextNumber } = useCrm()
const STATUSES: ContractStatus[] = ['Borrador', 'Vigente', 'Por vencer', 'Finalizado']
const q = ref('')
const status = ref('')
const rows = computed(() => crm.value.contracts.filter(k =>
  (!status.value || k.status === status.value) &&
  `${k.number} ${k.title} ${client(k.clientId)?.name}`.toLowerCase().includes(q.value.trim().toLowerCase())))
const daysLeft = (end: string) => Math.ceil((new Date(end).getTime() - new Date(todayIso()).getTime()) / 864e5)

const showNew = ref(false)
const f = reactive({ clientId: '', title: '', start: todayIso(), end: '', amount: 0, installments: 1 })
const error = ref('')
function save() {
  error.value = ''
  if (!f.clientId || !f.title.trim()) return (error.value = 'Cliente y título son obligatorios.')
  if (!f.end || f.end <= f.start) return (error.value = 'La fecha de fin debe ser posterior al inicio.')
  add('contracts', { ...f, amount: Number(f.amount) || 0, number: nextNumber('CTR', crm.value.contracts).replace(/-(\d{4})$/, (_, n) => '-' + n.slice(1)), status: 'Borrador' })
  Object.assign(f, { clientId: '', title: '', amount: 0, installments: 1, end: '' }); showNew.value = false
}
</script>

<template>
  <div>
    <PageHeader title="Contratos" />
    <div class="space-y-4 px-6 py-5">
      <div class="grid gap-4 sm:grid-cols-3">
        <KpiCard :icon="FileCheck2" label="Vigentes" :value="crm.contracts.filter(k => k.status === 'Vigente').length" :sub="money(crm.contracts.filter(k => k.status === 'Vigente').reduce((s, k) => s + k.amount, 0))" tone="teal" />
        <KpiCard :icon="AlarmClock" label="Por vencer" :value="crm.contracts.filter(k => k.status === 'Por vencer').length" sub="Renovar con el cliente" tone="orange" />
        <KpiCard :icon="Archive" label="Finalizados" :value="crm.contracts.filter(k => k.status === 'Finalizado').length" tone="purple" />
      </div>
      <div class="card p-5">
        <div class="flex flex-wrap items-start gap-3">
          <div class="mr-auto"><h2 class="text-base font-bold">Contratos</h2><p class="text-sm text-slate-600">Planes de tratamiento firmados y convenios con empresas.</p></div>
          <button class="btn-primary" @click="showNew = true"><Plus class="size-4" />Nuevo contrato</button>
        </div>
        <div class="mt-5 grid gap-3 sm:grid-cols-[1fr_220px]">
          <div class="relative"><Search class="absolute left-3 top-2.5 size-4 text-slate-400" /><input v-model="q" class="input pl-9" placeholder="Buscar por número, título o cliente…" /></div>
          <select v-model="status" class="input"><option value="">Todos los estados</option><option v-for="s in STATUSES" :key="s">{{ s }}</option></select>
        </div>
        <div class="mt-5 overflow-x-auto">
          <table class="table-theme w-full text-sm">
            <thead><tr><th>Número</th><th>Contrato</th><th>Cliente</th><th>Vigencia</th><th class="!text-right">Monto</th><th class="!text-right">Cuotas</th><th>Estado</th></tr></thead>
            <tbody>
              <tr v-for="k in rows" :key="k.id">
                <td class="font-semibold text-ink-900 dark:text-white">{{ k.number }}</td>
                <td>{{ k.title }}</td>
                <td>{{ client(k.clientId)?.name }}</td>
                <td>{{ k.start }} → {{ k.end }}
                  <p v-if="k.status !== 'Finalizado' && daysLeft(k.end) >= 0" class="text-xs" :class="daysLeft(k.end) <= 30 ? 'text-amber-600' : 'text-slate-400'">Quedan {{ daysLeft(k.end) }} días</p></td>
                <td class="text-right font-semibold">{{ money(k.amount) }}</td>
                <td class="text-right">{{ k.installments }} × {{ money(k.amount / k.installments) }}</td>
                <td><select v-model="k.status" class="input h-8 w-32 text-xs"><option v-for="s in STATUSES" :key="s">{{ s }}</option></select></td>
              </tr>
              <tr v-if="!rows.length"><td colspan="7" class="py-10 text-center text-slate-500">No hay contratos.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <AppModal v-if="showNew" title="Nuevo contrato" @close="showNew = false">
      <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
        <div class="col-span-2"><label class="label">Cliente *</label><select v-model="f.clientId" class="input"><option value="" disabled>Selecciona un cliente</option><option v-for="c in crm.clients" :key="c.id" :value="c.id">{{ c.name }}</option></select></div>
        <div class="col-span-2"><label class="label">Título *</label><input v-model="f.title" class="input" placeholder="Ej.: Ortodoncia 18 meses" /></div>
        <div><label class="label">Inicio</label><input v-model="f.start" type="date" class="input" /></div>
        <div><label class="label">Fin</label><input v-model="f.end" type="date" class="input" /></div>
        <div><label class="label">Monto total (S/)</label><input v-model.number="f.amount" type="number" min="0" class="input" /></div>
        <div><label class="label">Cuotas</label><input v-model.number="f.installments" type="number" min="1" class="input" /></div>
        <p v-if="error" class="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
        <div class="col-span-2 flex justify-end gap-2"><button type="button" class="btn-outline" @click="showNew = false">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>
  </div>
</template>
