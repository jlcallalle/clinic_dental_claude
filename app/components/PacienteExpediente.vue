<script setup lang="ts">
// Ficha del paciente: Documentos (desde plantillas) y Adjuntos (se retiran con motivo; nunca se borran).
import { Plus, FileUp, FileText, Printer, Paperclip, Eye, Archive, ChevronDown } from 'lucide-vue-next'
import type { Patient } from '~/composables/useClinic'

const props = defineProps<{ patient: Patient }>()
interface Campo { id: string; label: string; requerido: boolean; multilinea?: boolean }
interface Plantilla { id: string; nombre: string; campos: Campo[] }
interface Documento { id: string; plantilla: string; titulo: string; contenido: string; creado_en: string }
interface Adjunto { id: string; nombre: string; tipo: string; tamano: number; descripcion: string; creado_en: string; retirado_en: string | null; motivo_retiro: string | null }

const base = computed(() => `/api/pacientes/${props.patient.id}`)
const { data: plantillas } = await useFetch<Plantilla[]>('/api/expediente/plantillas', { default: () => [] })
const { data: documentos, refresh: refreshDocs } = await useFetch<Documento[]>(() => `${base.value}/documentos`, { default: () => [] })
const { data: adjuntos, refresh: refreshAdj } = await useFetch<Adjunto[]>(() => `${base.value}/adjuntos`, { default: () => [] })
const apiError = (e: any) => e?.data?.statusMessage || e?.statusMessage || 'No se pudo completar. Intenta de nuevo.'
const fecha = (iso: string) => new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const peso = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

// ---------- Generar documento ----------
const gen = ref<{ plantilla: string; campos: Record<string, string> } | null>(null)
const generando = ref(false)
const errorGen = ref('')
const plantillaSel = computed(() => plantillas.value.find(p => p.id === gen.value?.plantilla))
function abrirGenerar() { gen.value = { plantilla: plantillas.value[0]?.id ?? '', campos: {} }; errorGen.value = '' }
async function generar() {
  if (!gen.value) return
  generando.value = true; errorGen.value = ''
  try {
    const doc = await $fetch<Documento>(`${base.value}/documentos`, { method: 'POST', body: { plantilla: gen.value.plantilla, campos: gen.value.campos, paciente: props.patient } })
    gen.value = null; await refreshDocs(); verDoc.value = doc
  } catch (e) { errorGen.value = apiError(e) } finally { generando.value = false }
}
const verDoc = ref<Documento | null>(null)
function imprimir(d: Documento) {
  const w = window.open('', '_blank', 'noopener=no,width=800,height=900')
  if (!w) return
  const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  w.document.write(`<!doctype html><title>${esc(d.titulo)}</title><pre style="font:14px/1.6 Georgia,serif;white-space:pre-wrap;max-width:680px;margin:48px auto">${esc(d.contenido)}</pre>`)
  w.document.close(); w.focus(); w.print()
}

// ---------- Adjuntos ----------
const fileInput = ref<HTMLInputElement | null>(null)
const subir = ref<{ archivo: File; descripcion: string } | null>(null)
const subiendo = ref(false)
const errorAdj = ref('')
const verRetirados = ref(false)
const vigentes = computed(() => adjuntos.value.filter(a => !a.retirado_en))
const retirados = computed(() => adjuntos.value.filter(a => a.retirado_en))
function elegir(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ''
  if (!f) return
  errorAdj.value = ''
  if (f.size > 15 * 1024 * 1024) { errorAdj.value = 'El archivo supera los 15 MB.'; return }
  subir.value = { archivo: f, descripcion: '' }
}
async function confirmarSubida() {
  if (!subir.value) return
  subiendo.value = true; errorAdj.value = ''
  const fd = new FormData(); fd.append('archivo', subir.value.archivo); fd.append('descripcion', subir.value.descripcion)
  try { await $fetch(`${base.value}/adjuntos`, { method: 'POST', body: fd }); subir.value = null; await refreshAdj() }
  catch (e) { errorAdj.value = apiError(e) } finally { subiendo.value = false }
}
const retirar = ref<{ adj: Adjunto; motivo: string } | null>(null)
const errorRet = ref('')
async function confirmarRetiro() {
  if (!retirar.value) return
  errorRet.value = ''
  try {
    await $fetch(`${base.value}/adjuntos/${retirar.value.adj.id}/retirar`, { method: 'POST', body: { motivo: retirar.value.motivo } })
    retirar.value = null; await refreshAdj()
  } catch (e) { errorRet.value = apiError(e) }
}
</script>

<template>
  <div class="space-y-5">
    <!-- Documentos -->
    <div class="card p-6">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-lg font-semibold">Documentos</h2>
        <button class="btn-outline h-10 rounded-full font-medium" @click="abrirGenerar"><Plus class="size-4" />Generar documento</button>
      </div>
      <p v-if="!documentos.length" class="mt-4 text-sm text-slate-500">Sin documentos. «Generar documento» rellena una plantilla con los datos del paciente y la deja en su historia.</p>
      <ul v-else class="mt-4 divide-y divide-line dark:divide-slate-800">
        <li v-for="d in documentos" :key="d.id" class="flex items-center gap-3 py-3">
          <span class="grid size-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30"><FileText class="size-4" /></span>
          <div class="min-w-0 flex-1"><p class="font-medium text-ink-900 dark:text-white">{{ d.titulo }}</p><p class="text-xs text-slate-500">{{ fecha(d.creado_en) }}</p></div>
          <button class="btn-outline h-8 px-3 text-xs" @click="verDoc = d"><Eye class="size-3.5" />Ver</button>
          <button class="btn-outline h-8 px-3 text-xs" @click="imprimir(d)"><Printer class="size-3.5" />Imprimir</button>
        </li>
      </ul>
    </div>

    <!-- Adjuntos -->
    <div class="card p-6">
      <div class="flex items-start justify-between gap-3">
        <div><h2 class="text-lg font-semibold">Adjuntos</h2><p class="text-sm text-slate-500">Informes, resultados e imágenes del expediente. Se retiran con motivo; nunca se borran.</p></div>
        <button class="btn-outline h-10 shrink-0 rounded-full font-medium" @click="fileInput?.click()"><FileUp class="size-4" />Subir adjunto</button>
        <input ref="fileInput" type="file" class="hidden" accept="application/pdf,image/jpeg,image/png,image/webp,.dcm" @change="elegir" />
      </div>
      <p v-if="errorAdj && !subir" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorAdj }}</p>
      <p v-if="!vigentes.length" class="mt-4 text-sm text-slate-500">Sin adjuntos.</p>
      <ul v-else class="mt-4 divide-y divide-line dark:divide-slate-800">
        <li v-for="a in vigentes" :key="a.id" class="flex items-center gap-3 py-3">
          <span class="grid size-9 place-items-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800"><Paperclip class="size-4" /></span>
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium text-ink-900 dark:text-white">{{ a.descripcion || a.nombre }}</p>
            <p class="truncate text-xs text-slate-500">{{ a.nombre }} · {{ peso(a.tamano) }} · {{ fecha(a.creado_en) }}</p>
          </div>
          <a :href="`${base}/adjuntos/${a.id}`" target="_blank" rel="noopener" class="btn-outline h-8 px-3 text-xs"><Eye class="size-3.5" />Ver</a>
          <button class="btn-outline h-8 px-3 text-xs" @click="retirar = { adj: a, motivo: '' }; errorRet = ''"><Archive class="size-3.5" />Retirar</button>
        </li>
      </ul>
      <div v-if="retirados.length" class="mt-4 border-t border-line pt-3 dark:border-slate-800">
        <button class="flex items-center gap-1 text-sm text-slate-500 hover:text-ink-900" @click="verRetirados = !verRetirados">
          <ChevronDown class="size-4 transition" :class="verRetirados && 'rotate-180'" />{{ retirados.length }} retirado(s)
        </button>
        <ul v-if="verRetirados" class="mt-2 space-y-2">
          <li v-for="a in retirados" :key="a.id" class="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/50">
            <p class="text-slate-500 line-through">{{ a.descripcion || a.nombre }}</p>
            <p class="text-xs text-slate-500">Retirado el {{ fecha(a.retirado_en!) }} · Motivo: {{ a.motivo_retiro }} · <a :href="`${base}/adjuntos/${a.id}`" target="_blank" rel="noopener" class="underline">ver archivo</a></p>
          </li>
        </ul>
      </div>
    </div>

    <!-- Modal: generar documento -->
    <AppModal v-if="gen" title="Generar documento" @close="gen = null">
      <form class="space-y-4" @submit.prevent="generar">
        <div>
          <label class="label" for="pl">Plantilla</label>
          <select id="pl" v-model="gen.plantilla" class="input" @change="gen!.campos = {}"><option v-for="p in plantillas" :key="p.id" :value="p.id">{{ p.nombre }}</option></select>
          <p class="mt-1 text-xs text-slate-500">Se completa con los datos de {{ patient.firstName }} {{ patient.lastName }} y de la compañía.</p>
        </div>
        <div v-for="c in plantillaSel?.campos" :key="c.id">
          <label class="label" :for="`c-${c.id}`">{{ c.label }}{{ c.requerido ? ' *' : '' }}</label>
          <textarea v-if="c.multilinea" :id="`c-${c.id}`" v-model="gen.campos[c.id]" rows="4" class="input" :required="c.requerido" maxlength="2000" />
          <input v-else :id="`c-${c.id}`" v-model="gen.campos[c.id]" class="input" :required="c.requerido" maxlength="2000" />
        </div>
        <p v-if="errorGen" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorGen }}</p>
        <div class="flex justify-end gap-2"><button type="button" class="btn-outline" @click="gen = null">Cancelar</button><button class="btn-primary" :disabled="generando">{{ generando ? 'Generando…' : 'Generar' }}</button></div>
      </form>
    </AppModal>

    <!-- Modal: ver documento -->
    <AppModal v-if="verDoc" :title="verDoc.titulo" wide @close="verDoc = null">
      <pre class="max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-5 font-serif text-sm leading-relaxed text-slate-800 dark:bg-slate-800 dark:text-slate-200">{{ verDoc.contenido }}</pre>
      <div class="mt-4 flex justify-end gap-2"><button class="btn-outline" @click="verDoc = null">Cerrar</button><button class="btn-primary" @click="imprimir(verDoc)"><Printer class="size-4" />Imprimir</button></div>
    </AppModal>

    <!-- Modal: subir adjunto -->
    <AppModal v-if="subir" title="Subir adjunto" @close="subir = null">
      <form class="space-y-4" @submit.prevent="confirmarSubida">
        <p class="text-sm"><Paperclip class="mr-1 inline size-4" />{{ subir.archivo.name }} <span class="text-slate-500">· {{ peso(subir.archivo.size) }}</span></p>
        <div><label class="label" for="ds">Descripción</label><input id="ds" v-model="subir.descripcion" class="input" maxlength="200" placeholder="Ej.: Radiografía panorámica, informe de laboratorio" /></div>
        <p v-if="errorAdj" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorAdj }}</p>
        <div class="flex justify-end gap-2"><button type="button" class="btn-outline" @click="subir = null">Cancelar</button><button class="btn-primary" :disabled="subiendo">{{ subiendo ? 'Subiendo…' : 'Subir' }}</button></div>
      </form>
    </AppModal>

    <!-- Modal: retirar adjunto -->
    <AppModal v-if="retirar" title="Retirar adjunto" @close="retirar = null">
      <form class="space-y-4" @submit.prevent="confirmarRetiro">
        <p class="text-sm text-slate-600">«{{ retirar.adj.descripcion || retirar.adj.nombre }}» dejará de mostrarse como vigente. El archivo no se borra y el retiro queda en Auditoría.</p>
        <div><label class="label" for="mt">Motivo del retiro *</label><textarea id="mt" v-model="retirar.motivo" rows="3" class="input" minlength="5" maxlength="300" required placeholder="Ej.: Se subió al paciente equivocado" /></div>
        <p v-if="errorRet" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorRet }}</p>
        <div class="flex justify-end gap-2"><button type="button" class="btn-outline" @click="retirar = null">Cancelar</button><button class="btn-primary" :disabled="retirar.motivo.trim().length < 5">Retirar</button></div>
      </form>
    </AppModal>
  </div>
</template>
