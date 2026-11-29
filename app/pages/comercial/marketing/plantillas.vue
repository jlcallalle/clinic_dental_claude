<script setup lang="ts">
import { Plus, Trash2, MessageCircle, Mail, Smartphone, Share2 } from 'lucide-vue-next'
import type { Channel, Template } from '~/composables/useCrm'

const { crm, add, remove } = useCrm()
const CHANNELS: Channel[] = ['WhatsApp', 'Correo', 'SMS', 'Redes']
const ICON = { WhatsApp: MessageCircle, Correo: Mail, SMS: Smartphone, Redes: Share2 }
const VARS = ['{nombre}', '{fecha}', '{numero}', '{clinica}']
const sample = { '{nombre}': 'Mario', '{fecha}': '15/12/2026', '{numero}': 'COT-2026-0012', '{clinica}': 'Dental Callalle' } as Record<string, string>
const preview = (b: string) => b.replace(/\{\w+\}/g, m => sample[m] ?? m)

const editing = ref<Template | null>(null)
function openNew() { editing.value = { id: '', name: '', channel: 'WhatsApp', body: '' } }
function save() {
  const e = editing.value!; if (!e.name.trim() || !e.body.trim()) return
  if (e.id) Object.assign(crm.value.templates.find(t => t.id === e.id)!, e)
  else { const { id, ...rest } = e; add('templates', rest) }
  editing.value = null
}
</script>

<template>
  <div>
    <PageHeader section="Marketing" title="Plantillas de mensajes" subtitle="Textos reutilizables para campañas y seguimientos.">
      <template #actions><button class="btn-accent" @click="openNew"><Plus class="size-4" />Nueva plantilla</button></template>
    </PageHeader>
    <div class="grid gap-4 px-6 py-5 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="t in crm.templates" :key="t.id" class="card flex flex-col p-5">
        <div class="flex items-center gap-2">
          <component :is="ICON[t.channel]" class="size-4 text-brand-700" />
          <p class="flex-1 font-bold text-ink-900 dark:text-white">{{ t.name }}</p>
          <span class="text-xs text-slate-500">{{ t.channel }}</span>
        </div>
        <p class="mt-3 flex-1 whitespace-pre-line rounded-lg bg-[#e7f7f3] p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">{{ preview(t.body) }}</p>
        <div class="mt-3 flex justify-end gap-2">
          <button class="btn-outline h-8 text-xs" @click="editing = { ...t }">Editar</button>
          <button class="btn-outline h-8 px-2.5 text-red-600" title="Eliminar" @click="remove('templates', t.id)"><Trash2 class="size-4" /></button>
        </div>
      </div>
    </div>

    <AppModal v-if="editing" :title="editing.id ? 'Editar plantilla' : 'Nueva plantilla'" @close="editing = null">
      <form class="space-y-4" @submit.prevent="save">
        <div class="grid grid-cols-2 gap-4">
          <div><label class="label">Nombre *</label><input v-model="editing.name" class="input" /></div>
          <div><label class="label">Canal</label><select v-model="editing.channel" class="input"><option v-for="c in CHANNELS" :key="c">{{ c }}</option></select></div>
        </div>
        <div>
          <label class="label">Mensaje *</label>
          <textarea v-model="editing.body" rows="4" class="input" />
          <div class="mt-2 flex flex-wrap gap-1.5">
            <button v-for="v in VARS" :key="v" type="button" class="rounded-full border border-line px-2 py-0.5 font-mono text-xs hover:bg-slate-50" @click="editing.body += ' ' + v">{{ v }}</button>
          </div>
        </div>
        <div><p class="label">Vista previa</p><p class="whitespace-pre-line rounded-lg bg-[#e7f7f3] p-3 text-sm dark:bg-slate-800">{{ preview(editing.body) || '—' }}</p></div>
        <div class="flex justify-end gap-2"><button type="button" class="btn-outline" @click="editing = null">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>
  </div>
</template>
