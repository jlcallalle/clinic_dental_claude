<script setup lang="ts">
import { Plus, IdCard, Search, ChevronDown, Save, Pencil, Trash2, Users, Database } from 'lucide-vue-next'

interface Grupo { id: string; nombre: string; capacidades: { id: string; nombre: string }[] }
interface Rol { id: string; nombre: string; descripcion: string; alcance: string; capacidades: string[] }
interface Miembro { id: string; rol_id?: string | null }

const { data, refresh } = await useFetch<{ roles: Rol[]; catalogo: Grupo[]; perfiles: Record<string, { nombre: string; capacidades: string[] }>; alcances: Record<string, string> }>('/api/equipo/roles')
const { data: miembros } = await useFetch<Miembro[]>('/api/equipo/miembros', { default: () => [] })
const { data: cfg } = await useFetch<{ backend: string }>('/api/equipo/config')
const roles = computed(() => data.value?.roles ?? [])
const catalogo = computed(() => data.value?.catalogo ?? [])
const total = computed(() => catalogo.value.reduce((s, g) => s + g.capacidades.length, 0))
const usos = (id: string) => miembros.value.filter(m => m.rol_id === id).length
const apiError = (e: any) => e?.data?.statusMessage || e?.statusMessage || 'No se pudo guardar. Intenta de nuevo.'
const aviso = ref<{ tipo: 'ok' | 'error'; texto: string } | null>(null)

// ---------- Formulario ----------
const form = ref<null | { id?: string; nombre: string; descripcion: string; alcance: string; capacidades: Set<string> }>(null)
const perfil = ref('')
const filtro = ref('')
const abiertos = ref(new Set<string>())
const guardando = ref(false)
const errorForm = ref('')
const formRef = ref<HTMLElement | null>(null)
function abrir(r?: Rol) {
  form.value = r
    ? { id: r.id, nombre: r.nombre, descripcion: r.descripcion, alcance: r.alcance, capacidades: new Set(r.capacidades) }
    : { nombre: '', descripcion: '', alcance: 'compania', capacidades: new Set() }
  perfil.value = ''; filtro.value = ''; errorForm.value = ''; abiertos.value = new Set()
  nextTick(() => formRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
const route = useRoute()
watch(roles, (list) => {
  const id = route.query.rol as string | undefined
  const r = id && list.find(x => x.id === id)
  if (r && !form.value) abrir(r)
}, { immediate: true })

function aplicarPerfil(key: string) {
  if (!form.value) return
  perfil.value = key
  form.value.capacidades = new Set(data.value!.perfiles[key]!.capacidades)
  abiertos.value = new Set(catalogo.value.filter(g => g.capacidades.some(c => form.value!.capacidades.has(c.id))).map(g => g.id))
}
const q = computed(() => filtro.value.trim().toLowerCase())
const visibles = computed(() => catalogo.value
  .map(g => ({ ...g, capacidades: !q.value || g.nombre.toLowerCase().includes(q.value) ? g.capacidades : g.capacidades.filter(c => c.nombre.toLowerCase().includes(q.value)) }))
  .filter(g => g.capacidades.length))
const contar = (id: string) => totalGrupo(id).filter(c => form.value?.capacidades.has(c.id)).length
const totalGrupo = (id: string) => catalogo.value.find(g => g.id === id)!.capacidades
function toggleGrupo(id: string) {
  const caps = totalGrupo(id); const set = form.value!.capacidades
  const todos = caps.every(c => set.has(c.id))
  for (const c of caps) todos ? set.delete(c.id) : set.add(c.id)
  perfil.value = ''
}
function toggleCap(id: string) { const s = form.value!.capacidades; s.has(id) ? s.delete(id) : s.add(id); perfil.value = '' }
function toggleAbierto(id: string) { const s = new Set(abiertos.value); s.has(id) ? s.delete(id) : s.add(id); abiertos.value = s }
const estaAbierto = (id: string) => !!q.value || abiertos.value.has(id)

async function guardar() {
  const f = form.value!; errorForm.value = ''
  if (!f.nombre.trim()) return (errorForm.value = 'Ponle un nombre al rol.')
  if (!f.capacidades.size) return (errorForm.value = 'Marca al menos una capacidad.')
  guardando.value = true
  const body = { nombre: f.nombre, descripcion: f.descripcion, alcance: f.alcance, capacidades: [...f.capacidades] }
  try {
    if (f.id) await $fetch(`/api/equipo/roles/${f.id}`, { method: 'PUT', body })
    else await $fetch('/api/equipo/roles', { method: 'POST', body })
    aviso.value = { tipo: 'ok', texto: `Rol «${f.nombre}» guardado. Ya puedes asignarlo en Miembros.` }
    form.value = null
    await refresh()
  } catch (e) { errorForm.value = apiError(e) } finally { guardando.value = false }
}
async function eliminar(r: Rol) {
  if (!confirm(`¿Eliminar el rol «${r.nombre}»?`)) return
  try { await $fetch(`/api/equipo/roles/${r.id}`, { method: 'DELETE' }); aviso.value = { tipo: 'ok', texto: 'Rol eliminado.' }; await refresh() }
  catch (e) { aviso.value = { tipo: 'error', texto: apiError(e) } }
}
</script>

<template>
  <div>
    <div class="mt-2 flex items-start gap-4">
      <p class="flex-1 text-sm text-slate-600">Un rol asignado a un miembro reemplaza lo que le daría su membresía: pasa a poder exactamente lo que marques aquí, y nada más.</p>
      <span class="mt-1 flex shrink-0 items-center gap-1 text-xs text-slate-500"><Database class="size-3.5" />{{ cfg?.backend === 'supabase' ? 'Supabase' : 'Guardado local' }}</span>
      <button v-if="!form" class="btn-primary h-10 shrink-0 rounded-full px-5" @click="abrir()"><Plus class="size-4" />Nuevo rol</button>
    </div>
    <p v-if="aviso" class="mt-4 rounded-lg px-3 py-2 text-sm" :class="aviso.tipo === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">{{ aviso.texto }}</p>

    <!-- Listado -->
    <p v-if="!roles.length && !form" class="mt-8 flex items-center gap-2 text-slate-600"><IdCard class="size-5 text-slate-400" />Todavía no hay roles. Los miembros usan los permisos por defecto.</p>
    <ul v-if="roles.length" class="mt-6 space-y-3">
      <li v-for="r in roles" :key="r.id" class="flex flex-wrap items-center gap-3 rounded-xl border border-line px-5 py-4 dark:border-slate-800" :class="form?.id === r.id && 'ring-2 ring-indigo-300'">
        <span class="grid size-10 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30"><IdCard class="size-5" /></span>
        <div class="min-w-0 flex-1">
          <p class="font-semibold text-ink-900 dark:text-white">{{ r.nombre }}</p>
          <p class="truncate text-xs text-slate-500">{{ data?.alcances[r.alcance] }} · {{ r.capacidades.length }} de {{ total }} capacidades<span v-if="r.descripcion"> · {{ r.descripcion }}</span></p>
        </div>
        <span class="flex items-center gap-1 text-xs text-slate-500"><Users class="size-3.5" />{{ usos(r.id) }} {{ usos(r.id) === 1 ? 'miembro' : 'miembros' }}</span>
        <button class="btn-outline h-9 rounded-full" @click="abrir(r)"><Pencil class="size-4" />Editar</button>
        <button class="p-2 text-red-600 hover:text-red-700 disabled:opacity-30" :disabled="usos(r.id) > 0" :title="usos(r.id) ? 'Está asignado a miembros' : 'Eliminar rol'" :aria-label="`Eliminar rol ${r.nombre}`" @click="eliminar(r)"><Trash2 class="size-4" /></button>
      </li>
    </ul>

    <!-- Formulario -->
    <form v-if="form" ref="formRef" class="mt-6 rounded-2xl border border-line p-6 dark:border-slate-800" @submit.prevent="guardar">
      <h3 class="font-semibold">{{ form.id ? 'Editar rol' : 'Nuevo rol' }}</h3>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <div><label class="mb-1.5 block text-sm" for="rn">Nombre</label><input id="rn" v-model="form.nombre" class="input h-11" maxlength="60" placeholder="Ej.: Asistente dental" /></div>
        <div><label class="mb-1.5 block text-sm" for="ra">Alcance de datos</label>
          <select id="ra" v-model="form.alcance" class="input h-11"><option v-for="(l, k) in data?.alcances" :key="k" :value="k">{{ l }}</option></select></div>
        <div class="sm:col-span-2"><label class="mb-1.5 block text-sm" for="rd">Descripción</label><input id="rd" v-model="form.descripcion" class="input h-11" maxlength="200" /></div>
      </div>

      <div class="mt-6 rounded-xl border border-line bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <p class="text-sm font-semibold">Partir de un perfil clínico</p>
        <p class="text-xs text-slate-500">Marca de una vez las capacidades clínicas típicas del perfil. Es un punto de partida: revisa las casillas antes de guardar. Los permisos comerciales (clientes, facturación) no vienen incluidos.</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button v-for="(p, k) in data?.perfiles" :key="k" type="button" class="rounded-full border px-3.5 py-1.5 text-sm transition"
            :class="perfil === k ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-line bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900'"
            @click="aplicarPerfil(k as string)">{{ p.nombre }}</button>
        </div>
      </div>

      <p class="mt-6 text-sm font-semibold">Capacidades</p>
      <div class="mt-2 flex flex-wrap items-center gap-4">
        <div class="relative w-72"><Search class="absolute left-3 top-3 size-4 text-slate-400" /><input v-model="filtro" class="input h-10 pl-9" placeholder="Buscar permiso o módulo" aria-label="Buscar permiso o módulo" /></div>
        <span class="text-xs text-slate-500">{{ form.capacidades.size }} de {{ total }} marcados</span>
        <button type="button" class="ml-auto text-sm text-slate-700 hover:underline dark:text-slate-300" @click="abiertos = new Set(catalogo.map(g => g.id))">Abrir todo</button>
        <button type="button" class="text-sm text-slate-700 hover:underline dark:text-slate-300" @click="abiertos = new Set()">Cerrar todo</button>
      </div>

      <div class="mt-4 space-y-2.5">
        <div v-for="g in visibles" :key="g.id" class="rounded-lg border border-line dark:border-slate-800">
          <div class="flex items-center gap-3 px-4 py-3">
            <input type="checkbox" class="size-4 accent-ink-900" :aria-label="`Marcar todo ${g.nombre}`"
              :checked="contar(g.id) === totalGrupo(g.id).length"
              :indeterminate.prop="contar(g.id) > 0 && contar(g.id) < totalGrupo(g.id).length"
              @change="toggleGrupo(g.id)" />
            <button type="button" class="flex flex-1 items-center gap-2 text-left" :aria-expanded="estaAbierto(g.id)" @click="toggleAbierto(g.id)">
              <span class="text-sm font-semibold">{{ g.nombre }}</span>
              <span class="rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-600 dark:bg-slate-800">{{ contar(g.id) }}/{{ totalGrupo(g.id).length }}</span>
              <ChevronDown class="ml-auto size-4 text-slate-500 transition" :class="estaAbierto(g.id) && 'rotate-180'" />
            </button>
          </div>
          <div v-if="estaAbierto(g.id)" class="grid gap-x-6 gap-y-2 border-t border-line px-4 py-3 sm:grid-cols-2 dark:border-slate-800">
            <label v-for="c in g.capacidades" :key="c.id" class="flex cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" class="size-4 accent-ink-900" :checked="form.capacidades.has(c.id)" @change="toggleCap(c.id)" />{{ c.nombre }}
            </label>
          </div>
        </div>
        <p v-if="!visibles.length" class="py-4 text-center text-sm text-slate-500">Ningún permiso coincide con la búsqueda.</p>
      </div>

      <p v-if="errorForm" class="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorForm }}</p>
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="btn-outline rounded-full" @click="form = null">Cancelar</button>
        <button class="btn h-10 text-ink-900 disabled:text-slate-400 dark:text-white" :disabled="guardando || !form.nombre.trim() || !form.capacidades.size"><Save class="size-4" />{{ guardando ? 'Guardando…' : 'Guardar rol' }}</button>
      </div>
    </form>
  </div>
</template>
