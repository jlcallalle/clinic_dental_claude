<script setup lang="ts">
import { Plus, Users, Trash2 } from 'lucide-vue-next'
const { crm, add, remove } = useCrm()
const used = (id: string) => crm.value.campaigns.filter(c => c.segmentId === id).length
const showNew = ref(false)
const f = reactive({ name: '', description: '', rule: '', size: 0 })
function save() {
  if (!f.name.trim()) return
  add('segments', { ...f, size: Number(f.size) || 0 }); Object.assign(f, { name: '', description: '', rule: '', size: 0 }); showNew.value = false
}
</script>

<template>
  <div>
    <PageHeader section="Marketing" title="Segmentos" subtitle="Grupos de personas a los que se dirigen las campañas.">
      <template #actions><button class="btn-accent" @click="showNew = true"><Plus class="size-4" />Nuevo segmento</button></template>
    </PageHeader>
    <div class="grid gap-4 px-6 py-5 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="s in crm.segments" :key="s.id" class="card p-5">
        <div class="flex items-start gap-3">
          <span class="grid size-10 place-items-center rounded-lg bg-[#eefbf8] text-[#2a9d8b]"><Users class="size-5" /></span>
          <div class="flex-1"><p class="font-bold text-ink-900 dark:text-white">{{ s.name }}</p><p class="text-sm text-slate-500">{{ s.description }}</p></div>
          <button class="text-slate-400 hover:text-red-600 disabled:opacity-30" :disabled="used(s.id) > 0" :title="used(s.id) ? 'Usado en campañas' : 'Eliminar'" @click="remove('segments', s.id)"><Trash2 class="size-4" /></button>
        </div>
        <p class="mt-3 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600 dark:bg-slate-800">{{ s.rule }}</p>
        <div class="mt-3 flex justify-between text-sm"><span><b class="text-ink-900 dark:text-white">{{ s.size }}</b> personas</span><span class="text-slate-500">{{ used(s.id) }} campaña(s)</span></div>
      </div>
    </div>

    <AppModal v-if="showNew" title="Nuevo segmento" @close="showNew = false">
      <form class="space-y-4" @submit.prevent="save">
        <div><label class="label">Nombre *</label><input v-model="f.name" class="input" /></div>
        <div><label class="label">Descripción</label><input v-model="f.description" class="input" /></div>
        <div><label class="label">Regla</label><input v-model="f.rule" class="input font-mono" placeholder='Ej.: interés contiene "implantes"' /></div>
        <div><label class="label">Tamaño estimado</label><input v-model.number="f.size" type="number" min="0" class="input" /></div>
        <div class="flex justify-end gap-2"><button type="button" class="btn-outline" @click="showNew = false">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>
  </div>
</template>
