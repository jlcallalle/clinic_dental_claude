<script setup lang="ts">
import { Plus, Send, MailOpen, UserCheck, Megaphone } from 'lucide-vue-next'
import type { Campaign, Channel } from '~/composables/useCrm'
import { money, todayIso } from '~/utils/format'

const { crm, add } = useCrm()
const CHANNELS: Channel[] = ['WhatsApp', 'Correo', 'SMS', 'Redes']
const segment = (id: string) => crm.value.segments.find(s => s.id === id)
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const totals = computed(() => crm.value.campaigns.reduce((t, c) => ({ sent: t.sent + c.sent, opened: t.opened + c.opened, converted: t.converted + c.converted }), { sent: 0, opened: 0, converted: 0 }))

const showNew = ref(false)
const f = reactive({ name: '', channel: 'WhatsApp' as Channel, segmentId: '', start: todayIso(), end: '', budget: 0, templateId: '' })
const error = ref('')
function save(status: Campaign['status']) {
  error.value = ''
  if (!f.name.trim() || !f.segmentId) return (error.value = 'Nombre y segmento son obligatorios.')
  add('campaigns', { name: f.name, channel: f.channel, segmentId: f.segmentId, start: f.start, end: f.end || f.start, budget: Number(f.budget) || 0, status, sent: 0, opened: 0, converted: 0 })
  Object.assign(f, { name: '', segmentId: '', end: '', budget: 0, templateId: '' }); showNew.value = false
}
</script>

<template>
  <div>
    <PageHeader section="Marketing" title="Campañas" subtitle="Mensajes masivos a segmentos de pacientes, leads y empresas.">
      <template #actions><button class="btn-accent" @click="showNew = true"><Plus class="size-4" />Nueva campaña</button></template>
    </PageHeader>
    <div class="space-y-4 px-6 py-5">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard :icon="Megaphone" label="Campañas activas" :value="crm.campaigns.filter(c => c.status === 'Activa').length" :sub="`${crm.campaigns.length} en total`" tone="teal" />
        <KpiCard :icon="Send" label="Mensajes enviados" :value="totals.sent.toLocaleString('es-PE')" tone="orange" />
        <KpiCard :icon="MailOpen" label="Tasa de apertura" :value="`${pct(totals.opened, totals.sent)}%`" tone="purple" />
        <KpiCard :icon="UserCheck" label="Conversiones" :value="totals.converted" :sub="`${pct(totals.converted, totals.sent)}% de los enviados`" tone="pink" />
      </div>
      <div class="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <div v-for="c in crm.campaigns" :key="c.id" class="card p-5">
          <div class="flex items-start gap-2">
            <div class="flex-1"><p class="font-bold text-ink-900 dark:text-white">{{ c.name }}</p><p class="text-xs text-slate-500">{{ c.channel }} · {{ segment(c.segmentId)?.name }}</p></div>
            <StatusBadge :status="c.status" />
          </div>
          <p class="mt-2 text-xs text-slate-500">{{ c.start }} → {{ c.end }}<span v-if="c.budget"> · Presupuesto {{ money(c.budget) }}</span></p>
          <div class="mt-4 grid grid-cols-3 gap-2 text-center">
            <div class="rounded-lg bg-slate-50 py-2 dark:bg-slate-800"><p class="text-lg font-bold text-ink-900 dark:text-white">{{ c.sent.toLocaleString('es-PE') }}</p><p class="text-xs text-slate-500">Enviados</p></div>
            <div class="rounded-lg bg-slate-50 py-2 dark:bg-slate-800"><p class="text-lg font-bold text-ink-900 dark:text-white">{{ pct(c.opened, c.sent) }}%</p><p class="text-xs text-slate-500">Apertura</p></div>
            <div class="rounded-lg bg-slate-50 py-2 dark:bg-slate-800"><p class="text-lg font-bold text-ink-900 dark:text-white">{{ c.converted }}</p><p class="text-xs text-slate-500">Conversiones</p></div>
          </div>
          <div class="mt-4 flex justify-end gap-2">
            <button v-if="c.status === 'Borrador' || c.status === 'Programada'" class="btn-accent h-8 text-xs" @click="c.status = 'Activa'">Activar</button>
            <button v-if="c.status === 'Activa'" class="btn-outline h-8 text-xs" @click="c.status = 'Finalizada'">Finalizar</button>
          </div>
        </div>
      </div>
      <p class="text-xs text-slate-400">El envío real por WhatsApp, correo o SMS se conectará más adelante; por ahora las campañas y sus métricas son de ejemplo.</p>
    </div>

    <AppModal v-if="showNew" title="Nueva campaña" @close="showNew = false">
      <form class="grid grid-cols-2 gap-4" @submit.prevent="save('Programada')">
        <div class="col-span-2"><label class="label">Nombre *</label><input v-model="f.name" class="input" placeholder="Ej.: Campaña de prevención escolar" /></div>
        <div><label class="label">Canal</label><select v-model="f.channel" class="input"><option v-for="c in CHANNELS" :key="c">{{ c }}</option></select></div>
        <div><label class="label">Segmento *</label><select v-model="f.segmentId" class="input"><option value="" disabled>Elige un segmento</option><option v-for="s in crm.segments" :key="s.id" :value="s.id">{{ s.name }} ({{ s.size }})</option></select></div>
        <div class="col-span-2"><label class="label">Plantilla</label><select v-model="f.templateId" class="input"><option value="">Sin plantilla</option><option v-for="t in crm.templates.filter(t => t.channel === f.channel)" :key="t.id" :value="t.id">{{ t.name }}</option></select>
          <p v-if="f.templateId" class="mt-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800">{{ crm.templates.find(t => t.id === f.templateId)?.body }}</p></div>
        <div><label class="label">Inicio</label><input v-model="f.start" type="date" class="input" /></div>
        <div><label class="label">Fin</label><input v-model="f.end" type="date" class="input" /></div>
        <div class="col-span-2"><label class="label">Presupuesto (S/)</label><input v-model.number="f.budget" type="number" min="0" class="input" /></div>
        <p v-if="error" class="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
        <div class="col-span-2 flex justify-end gap-2">
          <button type="button" class="btn-outline" @click="save('Borrador')">Guardar borrador</button>
          <button class="btn-primary">Programar</button>
        </div>
      </form>
    </AppModal>
  </div>
</template>
