<script setup lang="ts">
import {
  Plus, Kanban, Check, Trash2, UserX, Pencil, GripVertical, BookOpen, Star, Send, BadgeCheck, Trophy, MinusCircle, X,
} from 'lucide-vue-next'
import type { Pipeline, Stage } from '~/composables/useCrm'

const { crm, seller, uid } = useCrm()
const COLORS = ['#3b82f6', '#f59e0b', '#8b5cf6', '#06b6d4', '#ef4444', '#10b981', '#a6b0cf', '#ff9351', '#a178f2']
const ORDERS = { nuevas: 'Más nuevas primero', antiguas: 'Más antiguas primero', monto: 'Mayor monto primero', cierre: 'Cierre más próximo' }
const DISTRIBUTION = {
  fija: 'Fija: todo al responsable por defecto.',
  rotativa: 'Rotativa: se reparte por turnos entre el equipo.',
  manual: 'Manual: queda sin responsable hasta que alguien la tome.',
}
const inUse = (stageId: string) => crm.value.opportunities.filter(o => o.stageId === stageId).length

// Crear pipeline
const newName = ref('')
function createPipeline() {
  if (!newName.value.trim()) return
  crm.value.pipelines.push({
    id: uid(), name: newName.value.trim(), active: true, escalateDays: 3, boardOrder: 'nuevas', distribution: 'fija', firstContactHours: null,
    stages: [
      { id: uid(), name: 'Nuevo', probability: 10, color: COLORS[0]!, isDefault: true },
      { id: uid(), name: 'Ganado', probability: 100, color: COLORS[5]!, isWon: true },
    ],
  })
  newName.value = ''
}
function removePipeline(p: Pipeline) {
  if (crm.value.opportunities.some(o => o.pipelineId === p.id)) return alert('Este pipeline tiene oportunidades. Muévelas o ciérralas antes de eliminarlo.')
  if (crm.value.pipelines.length === 1) return alert('Debe quedar al menos un pipeline.')
  if (confirm(`¿Eliminar el pipeline "${p.name}"?`)) crm.value.pipelines = crm.value.pipelines.filter(x => x.id !== p.id)
}

// Etapas
const newStage = reactive<Record<string, string>>({})
function addStage(p: Pipeline) {
  const name = (newStage[p.id] ?? '').trim(); if (!name) return
  const wonIdx = p.stages.findIndex(s => s.isWon || s.isLost)
  const st: Stage = { id: uid(), name, probability: 50, color: COLORS[p.stages.length % COLORS.length]! }
  if (wonIdx >= 0) p.stages.splice(wonIdx, 0, st); else p.stages.push(st)
  newStage[p.id] = ''
}
function removeStage(p: Pipeline, s: Stage) {
  if (inUse(s.id)) return alert(`La etapa "${s.name}" tiene ${inUse(s.id)} oportunidad(es). Muévelas antes de eliminarla.`)
  if (p.stages.length === 1) return
  p.stages = p.stages.filter(x => x.id !== s.id)
  if (s.isDefault && p.stages[0]) p.stages[0].isDefault = true
}
// Marcas exclusivas: solo una etapa por pipeline puede ser "por defecto", "ganado" o "perdido"
function setUnique(p: Pipeline, s: Stage, key: 'isDefault' | 'isWon' | 'isLost') {
  const on = !s[key]
  for (const x of p.stages) x[key] = false
  s[key] = on
  if (on && key === 'isWon') s.isLost = false
  if (on && key === 'isLost') s.isWon = false
  if (key === 'isDefault' && !on && p.stages[0]) p.stages[0].isDefault = true
}

// Arrastrar para reordenar
const drag = ref<{ p: string; i: number } | null>(null)
function onDrop(p: Pipeline, i: number) {
  if (!drag.value || drag.value.p !== p.id || drag.value.i === i) return (drag.value = null)
  const [m] = p.stages.splice(drag.value.i, 1); p.stages.splice(i, 0, m!); drag.value = null
}

// Paneles de edición
const editingDist = ref<string | null>(null)
const colorFor = ref<string | null>(null)
const guideFor = ref<Stage | null>(null)
</script>

<template>
  <div>
    <div class="flex flex-wrap items-start gap-3 px-6 pt-6">
      <div class="mr-auto">
        <h1 class="text-[26px] font-bold leading-tight">Embudos (pipelines)</h1>
        <p class="mt-1 text-sm text-slate-600">Crea y ordena los pipelines y sus etapas. Arrastra las etapas para reordenarlas.</p>
      </div>
      <NuxtLink to="/comercial/oportunidades" class="btn-outline"><Kanban class="size-4" />Volver al tablero</NuxtLink>
    </div>

    <div class="space-y-5 px-6 py-5">
      <!-- Crear pipeline -->
      <form class="card flex gap-3 p-4" @submit.prevent="createPipeline">
        <input v-model="newName" class="input h-11 flex-1" placeholder="Nombre del nuevo pipeline" />
        <button class="btn text-slate-600 disabled:text-slate-400" :disabled="!newName.trim()"><Plus class="size-4" />Crear pipeline</button>
      </form>

      <!-- Un bloque por pipeline -->
      <div v-for="p in crm.pipelines" :key="p.id" class="card space-y-5 p-5" :class="p.active === false && 'opacity-70'">
        <div class="flex items-center gap-4">
          <div class="relative flex-1">
            <span class="absolute -top-2 left-2.5 bg-white px-1 text-[11px] text-slate-600 dark:bg-slate-900">Nombre del pipeline</span>
            <input v-model="p.name" class="input h-11" />
          </div>
          <button class="flex items-center gap-1.5 text-sm" :class="p.active !== false ? 'text-ink-900 dark:text-white' : 'text-slate-400'" @click="p.active = p.active === false">
            <Check class="size-4" :class="p.active === false && 'opacity-0'" />{{ p.active !== false ? 'Activo' : 'Inactivo' }}
          </button>
          <button class="text-red-600 hover:text-red-700" title="Eliminar pipeline" aria-label="Eliminar pipeline" @click="removePipeline(p)"><Trash2 class="size-5" /></button>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span class="text-slate-600">Responsable por defecto:</span>
          <div class="flex items-center gap-1.5">
            <UserX v-if="!p.defaultOwnerId" class="size-4 text-slate-400" />
            <select v-model="p.defaultOwnerId" class="border-0 bg-transparent p-0 text-sm text-slate-600 outline-none dark:bg-slate-900">
              <option :value="undefined">Sin responsable por defecto</option>
              <option v-for="s in crm.sellers" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </div>
          <span class="text-xs text-slate-400">Recibe las oportunidades nuevas sin responsable y sus avisos.</span>
          <span class="text-slate-600">Escalar al equipo tras:</span>
          <select v-model.number="p.escalateDays" class="input w-32"><option v-for="d in [1, 2, 3, 5, 7, 15]" :key="d" :value="d">{{ d }} {{ d === 1 ? 'día' : 'días' }}</option></select>
          <span class="text-xs text-slate-400">Lo vencido o sin próximo paso desde entonces llega a los dueños y administradores.</span>
        </div>

        <div class="flex flex-wrap items-center gap-3 text-sm">
          <span class="text-slate-600">Orden del tablero:</span>
          <select v-model="p.boardOrder" class="input w-52"><option v-for="(l, k) in ORDERS" :key="k" :value="k">{{ l }}</option></select>
          <span class="text-xs text-slate-400">Cómo se ordenan las tarjetas al abrir el tablero. Cada persona puede cambiarlo en el tablero solo para ella.</span>
        </div>

        <div class="flex flex-wrap items-center gap-2 text-sm">
          <span class="text-slate-600">Reparto de leads nuevos:</span>
          <template v-if="editingDist === p.id">
            <select v-model="p.distribution" class="input w-80"><option v-for="(l, k) in DISTRIBUTION" :key="k" :value="k">{{ l }}</option></select>
            <button class="btn-outline h-8" @click="editingDist = null">Listo</button>
          </template>
          <template v-else>
            <span class="text-ink-900 dark:text-white">{{ DISTRIBUTION[p.distribution ?? 'fija'] }}</span>
            <button class="text-slate-500 hover:text-ink-900" aria-label="Editar reparto" @click="editingDist = p.id"><Pencil class="size-4" /></button>
          </template>
        </div>

        <div class="flex items-center gap-4 rounded-xl border border-line p-3 dark:border-slate-800">
          <div class="flex-1">
            <p class="text-sm font-semibold text-ink-900 dark:text-white">Plazo de primer contacto</p>
            <p class="text-xs text-slate-500">Cuánto puede quedarse un cliente en la etapa inicial antes de que el sistema actúe.</p>
          </div>
          <select v-if="p.firstContactHours" v-model.number="p.firstContactHours" class="input w-32">
            <option v-for="h in [1, 2, 4, 8, 24, 48]" :key="h" :value="h">{{ h }} {{ h === 1 ? 'hora' : 'horas' }}</option>
          </select>
          <button role="switch" :aria-checked="!!p.firstContactHours" class="flex items-center gap-2 text-sm" @click="p.firstContactHours = p.firstContactHours ? null : 24">
            <span class="relative h-5 w-9 rounded-full transition" :class="p.firstContactHours ? 'bg-brand-500' : 'bg-slate-300'">
              <span class="absolute top-0.5 size-4 rounded-full bg-white shadow transition-all" :class="p.firstContactHours ? 'left-[18px]' : 'left-0.5'" />
            </span>
            {{ p.firstContactHours ? 'Encendido' : 'Apagado' }}
          </button>
        </div>

        <!-- Etapas -->
        <div>
          <div class="mb-2 flex items-center gap-3 text-xs">
            <span class="font-semibold uppercase text-slate-600">Etapas</span>
            <span class="flex items-center gap-1 text-slate-500"><Star class="size-3.5 fill-amber-400 text-amber-400" />Por defecto</span>
            <span class="flex items-center gap-1 text-slate-500"><Trophy class="size-3.5 text-emerald-600" />Ganado</span>
            <span class="flex items-center gap-1 text-slate-500"><MinusCircle class="size-3.5 text-red-500" />Perdido</span>
          </div>
          <ul class="space-y-2">
            <li v-for="(s, i) in p.stages" :key="s.id" draggable="true"
              class="flex items-center gap-3 rounded-lg border border-line bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
              :class="drag?.p === p.id && drag.i === i && 'opacity-40'"
              @dragstart="drag = { p: p.id, i }" @dragover.prevent @drop="onDrop(p, i)">
              <GripVertical class="size-4 cursor-grab text-slate-400" />
              <div class="relative">
                <button class="block h-5 w-7 rounded" :style="{ background: s.color }" :aria-label="`Color de ${s.name}`" @click="colorFor = colorFor === s.id ? null : s.id" />
                <div v-if="colorFor === s.id" class="card absolute left-0 top-7 z-20 grid w-40 grid-cols-5 gap-1.5 p-2 shadow-lg">
                  <button v-for="c in COLORS" :key="c" class="size-6 rounded" :class="s.color === c && 'ring-2 ring-ink-900 ring-offset-1'" :style="{ background: c }" @click="s.color = c; colorFor = null" />
                </div>
              </div>
              <input v-model="s.name" class="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink-900 outline-none dark:text-white" />
              <span v-if="inUse(s.id)" class="text-xs text-slate-400">{{ inUse(s.id) }} oport.</span>
              <div class="flex items-center gap-3">
                <button :title="s.guide ? 'Guía de la etapa (definida)' : 'Agregar guía de la etapa'" @click="guideFor = s"><BookOpen class="size-[18px]" :class="s.guide ? 'text-indigo-600' : 'text-slate-400'" /></button>
                <button title="Etapa por defecto para oportunidades nuevas" @click="setUnique(p, s, 'isDefault')"><Star class="size-[18px]" :class="s.isDefault ? 'fill-amber-400 text-amber-400' : 'text-slate-400'" /></button>
                <button title="Enviar mensaje automático al entrar a la etapa" @click="s.autoMessage = !s.autoMessage"><Send class="size-[18px]" :class="s.autoMessage ? 'text-brand-600' : 'text-slate-400'" /></button>
                <button title="Requiere aprobación para avanzar" @click="s.requiresApproval = !s.requiresApproval"><BadgeCheck class="size-[18px]" :class="s.requiresApproval ? 'text-brand-600' : 'text-slate-400'" /></button>
                <button title="Etapa de cierre ganado" @click="setUnique(p, s, 'isWon')"><Trophy class="size-[18px]" :class="s.isWon ? 'text-emerald-600' : 'text-slate-400'" /></button>
                <button title="Etapa de cierre perdido" @click="setUnique(p, s, 'isLost')"><MinusCircle class="size-[18px]" :class="s.isLost ? 'text-red-500' : 'text-slate-400'" /></button>
                <button title="No exigir responsable en esta etapa" @click="s.noOwner = !s.noOwner"><UserX class="size-[18px]" :class="s.noOwner ? 'text-amber-600' : 'text-slate-400'" /></button>
                <button title="Eliminar etapa" class="text-red-500 hover:text-red-700" @click="removeStage(p, s)"><X class="size-[18px]" /></button>
              </div>
            </li>
          </ul>
          <form class="mt-3 flex gap-3" @submit.prevent="addStage(p)">
            <input v-model="newStage[p.id]" class="input flex-1" placeholder="Nueva etapa (ej. Contactado)" />
            <button class="btn-outline font-medium" :disabled="!(newStage[p.id] ?? '').trim()"><Plus class="size-4" />Agregar etapa</button>
          </form>
        </div>
      </div>
    </div>

    <AppModal v-if="guideFor" :title="`Guía de la etapa: ${guideFor.name}`" @close="guideFor = null">
      <p class="text-sm text-slate-500">Indicaciones para el equipo cuando una oportunidad está en esta etapa.</p>
      <textarea v-model="guideFor.guide" rows="4" class="input mt-3" placeholder="Ej.: Llamar en menos de 1 hora y ofrecer evaluación gratuita." />
      <div class="mt-3 flex items-center gap-3">
        <label class="text-sm text-slate-600">Probabilidad</label>
        <input v-model.number="guideFor.probability" type="number" min="0" max="100" class="input w-24" />%
        <button class="btn-primary ml-auto" @click="guideFor = null">Listo</button>
      </div>
    </AppModal>
  </div>
</template>
