<script setup lang="ts">
import { UserPlus, UserRoundPlus, SlidersHorizontal, Trash2, Database, Check, Mail, KeyRound, Eye, EyeOff, RefreshCw, Copy, IdCard } from 'lucide-vue-next'

type Rol = 'propietario' | 'administrador' | 'odontologo' | 'recepcion' | 'contabilidad' | 'miembro'
interface Usuario { id: string; nombre: string; apellido?: string; correo: string; telefono?: string }
interface Miembro { id: string; usuario_id: string; rol: Rol; rol_id?: string | null; predeterminada: boolean; vendedor: boolean; permisos: string[] | null; usuario: Usuario }
interface RolPersonalizado { id: string; nombre: string; capacidades: string[] }
const nombreCompleto = (u: Usuario) => [u.nombre, u.apellido].filter(Boolean).join(' ')

const ROL_LABEL: Record<Rol, string> = {
  propietario: 'Propietario', administrador: 'Administrador', odontologo: 'Odontólogo', recepcion: 'Recepción', contabilidad: 'Contabilidad', miembro: 'Miembro',
}
const MOD_LABEL: Record<string, string> = {
  inicio: 'Inicio', clinica: 'Clínica (pacientes y odontograma)', agenda: 'Agenda', comercial: 'Comercial y CRM',
  finanzas: 'Finanzas', maestros: 'Datos maestros', configuracion: 'Configuración de compañía',
}

const { data: config } = await useFetch<{ roles: Rol[]; modulos: string[]; permisosPorRol: Record<Rol, string[]>; backend: string }>('/api/equipo/config')
const { data: miembros, refresh } = await useFetch<Miembro[]>('/api/equipo/miembros', { default: () => [] })
const { data: rolesData } = await useFetch<{ roles: RolPersonalizado[] }>('/api/equipo/roles')
const { data: empresa } = await useFetch<{ nombre_legal: string; nombre_comercial: string }>('/api/empresa')
const personalizados = computed(() => rolesData.value?.roles ?? [])
// Valor del selector de rol: "base:<rol>" o "rol:<id personalizado>"
const valorRol = (m: { rol: Rol; rol_id?: string | null }) => (m.rol_id ? `rol:${m.rol_id}` : `base:${m.rol}`)
const parsearRol = (v: string) => (v.startsWith('rol:') ? { rol_id: v.slice(4) } : { rol: v.slice(5) as Rol, rol_id: null })
const nombreRol = (m: Miembro) => (m.rol_id ? personalizados.value.find(r => r.id === m.rol_id)?.nombre ?? 'Rol eliminado' : ROL_LABEL[m.rol])
const apiError = (e: any) => e?.data?.statusMessage || e?.statusMessage || 'No se pudo completar. Intenta de nuevo.'
const aviso = ref<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
const avisar = (tipo: 'ok' | 'error', texto: string) => { aviso.value = { tipo, texto }; if (tipo === 'ok') setTimeout(() => (aviso.value = null), 3000) }

// ---------- Agregar miembro ----------
const correo = ref('')
const resultados = ref<Usuario[]>([])
const elegido = ref<Usuario | null>(null)
const buscando = ref(false)
const rol = ref('base:miembro')
const predeterminada = ref(false)
const agregando = ref(false)
let t: ReturnType<typeof setTimeout> | undefined
watch(correo, (v) => {
  if (elegido.value && v !== elegido.value.correo) elegido.value = null
  clearTimeout(t)
  if (v.trim().length < 2 || elegido.value) { resultados.value = []; return }
  t = setTimeout(async () => {
    buscando.value = true
    try { resultados.value = await $fetch<Usuario[]>('/api/equipo/usuarios', { query: { correo: v } }) } finally { buscando.value = false }
  }, 250)
})
function elegir(u: Usuario) { elegido.value = u; correo.value = u.correo; resultados.value = [] }
const primerMiembro = computed(() => !miembros.value.length)
async function agregar() {
  if (!elegido.value) return
  agregando.value = true
  try {
    await $fetch('/api/equipo/miembros', { method: 'POST', body: { usuario_id: elegido.value.id, ...parsearRol(rol.value), predeterminada: predeterminada.value } })
    avisar('ok', `${nombreCompleto(elegido.value)} ahora tiene acceso a la compañía.`)
    correo.value = ''; elegido.value = null; rol.value = 'base:miembro'; predeterminada.value = false
    await refresh()
  } catch (e) { avisar('error', apiError(e)) } finally { agregando.value = false }
}

// ---------- Nueva cuenta de personal ----------
const PAISES = [
  { codigo: '+51', bandera: 'PE', nombre: 'Perú', ejemplo: '999 999 999' }, { codigo: '+56', bandera: 'CL', nombre: 'Chile', ejemplo: '9 1234 5678' },
  { codigo: '+57', bandera: 'CO', nombre: 'Colombia', ejemplo: '300 123 4567' }, { codigo: '+593', bandera: 'EC', nombre: 'Ecuador', ejemplo: '99 123 4567' },
  { codigo: '+591', bandera: 'BO', nombre: 'Bolivia', ejemplo: '7123 4567' }, { codigo: '+54', bandera: 'AR', nombre: 'Argentina', ejemplo: '11 1234 5678' },
  { codigo: '+52', bandera: 'MX', nombre: 'México', ejemplo: '55 1234 5678' }, { codigo: '+1', bandera: 'US', nombre: 'Estados Unidos', ejemplo: '201 555 0123' },
  { codigo: '+34', bandera: 'ES', nombre: 'España', ejemplo: '612 34 56 78' },
]
function generarPassword(largo = 14) {
  const grupos = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '*#@!%&?+']
  const todos = grupos.join('')
  const rnd = (n: number) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]! % n }
  const chars = grupos.map(g => g[rnd(g.length)]!) // al menos uno de cada tipo
  while (chars.length < largo) chars.push(todos[rnd(todos.length)]!)
  for (let i = chars.length - 1; i > 0; i--) { const j = rnd(i + 1); [chars[i], chars[j]] = [chars[j]!, chars[i]!] }
  return chars.join('')
}
const nueva = ref<{ nombre: string; apellido: string; correo: string; codigo_pais: string; telefono: string; password: string; rol: string } | null>(null)
const verPassword = ref(true)
const copiado = ref(false)
const creando = ref(false)
const errorNueva = ref('')
const pais = computed(() => PAISES.find(p => p.codigo === nueva.value?.codigo_pais) ?? PAISES[0]!)
function abrirNueva() {
  nueva.value = { nombre: '', apellido: '', correo: correo.value.includes('@') ? correo.value : '', codigo_pais: '+51', telefono: '', password: generarPassword(), rol: 'base:miembro' }
  verPassword.value = true; errorNueva.value = ''; copiado.value = false
}
async function copiarPassword() {
  try { await navigator.clipboard.writeText(nueva.value!.password); copiado.value = true; setTimeout(() => (copiado.value = false), 2000) } catch { errorNueva.value = 'No se pudo copiar; cópiala manualmente.' }
}
const puedeCrear = computed(() => !!nueva.value && nueva.value.nombre.trim() && nueva.value.correo.trim() && nueva.value.password.length >= 8 && !creando.value)
async function crearCuenta() {
  if (!nueva.value || !puedeCrear.value) return
  errorNueva.value = ''; creando.value = true
  const { rol: r, ...datos } = nueva.value
  try {
    const m = await $fetch<Miembro>('/api/equipo/cuentas', { method: 'POST', body: { ...datos, ...parsearRol(r) } })
    nueva.value = null
    avisar('ok', `Cuenta creada para ${m.usuario.correo} y agregada como ${nombreRol(m)}. Comparte la contraseña inicial por un canal seguro.`)
    await refresh()
  } catch (e) { errorNueva.value = apiError(e) } finally { creando.value = false }
}

// ---------- Miembros activos ----------
async function cambiar(m: Miembro, cambios: Partial<Miembro>) {
  const antes = { ...m }
  Object.assign(m, cambios)
  try { await $fetch(`/api/equipo/miembros/${m.id}`, { method: 'PATCH', body: cambios }) }
  catch (e) { Object.assign(m, antes); avisar('error', apiError(e)) }
}
async function quitar(m: Miembro) {
  if (!confirm(`¿Quitar el acceso de ${nombreCompleto(m.usuario)} (${m.usuario.correo}) a la compañía? Su cuenta no se elimina.`)) return
  try { await $fetch(`/api/equipo/miembros/${m.id}`, { method: 'DELETE' }); avisar('ok', 'Miembro quitado.'); await refresh() }
  catch (e) { avisar('error', apiError(e)) }
}

// ---------- Permisos ----------
const permisosDe = ref<Miembro | null>(null)
const seleccion = ref<string[]>([])
function abrirPermisos(m: Miembro) {
  if (m.rol_id) return navigateTo({ query: { seccion: 'roles', rol: m.rol_id } })
  permisosDe.value = m; seleccion.value = [...(m.permisos ?? config.value?.permisosPorRol[m.rol] ?? [])]
}
const efectivos = (m: Miembro) => m.permisos ?? config.value?.permisosPorRol[m.rol] ?? []
async function guardarPermisos(usarRol = false) {
  const m = permisosDe.value!; permisosDe.value = null
  await cambiar(m, { permisos: usarRol ? null : seleccion.value })
}
</script>

<template>
  <div>
    <div class="flex items-start justify-between gap-4">
      <p class="mt-2 text-sm text-slate-600">Gestiona los usuarios que tienen acceso a esta compañía, sus roles y quiénes venden: a un vendedor se le puede fijar una meta mensual desde el tablero comercial.</p>
      <span class="mt-2 flex shrink-0 items-center gap-1 text-xs text-slate-500"><Database class="size-3.5" />{{ config?.backend === 'supabase' ? 'Supabase' : 'Guardado local' }}</span>
    </div>
    <p v-if="aviso" class="mt-4 rounded-lg px-3 py-2 text-sm" :class="aviso.tipo === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">{{ aviso.texto }}</p>

    <!-- Agregar miembro -->
    <form class="mt-6 rounded-2xl border border-line p-7 dark:border-slate-800" @submit.prevent="agregar">
      <div class="flex flex-wrap items-start gap-4">
        <span class="grid size-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30"><UserPlus class="size-5" /></span>
        <div class="min-w-0 flex-1">
          <h3 class="text-lg font-semibold">Agregar miembro</h3>
          <p class="text-sm text-slate-500">Busca un usuario existente y asigna el rol con el que trabajará dentro de la compañía. Si todavía no tiene cuenta, créasela.</p>
        </div>
        <button type="button" class="btn-outline h-10 rounded-full font-medium text-indigo-700" @click="abrirNueva">
          <UserRoundPlus class="size-4" />Crear cuenta nueva
        </button>
      </div>

      <div class="relative mt-6">
        <input v-model.trim="correo" type="email" class="input h-12" placeholder="Busca por correo electrónico" aria-label="Buscar usuario por correo" autocomplete="off" />
        <ul v-if="resultados.length" class="card absolute z-20 mt-1 w-full overflow-hidden py-1 shadow-lg" role="listbox">
          <li v-for="u in resultados" :key="u.id">
            <button type="button" class="block w-full px-4 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800" @click="elegir(u)">
              <span class="font-medium">{{ nombreCompleto(u) }}</span> <span class="text-sm text-slate-500">· {{ u.correo }}</span>
            </button>
          </li>
        </ul>
        <p class="mt-1.5 text-xs text-slate-500">
          <template v-if="elegido"><Check class="mr-1 inline size-3.5 text-emerald-600" />{{ nombreCompleto(elegido) }} seleccionado.</template>
          <template v-else-if="correo.length >= 2 && !buscando && !resultados.length">No hay usuarios con ese correo fuera de la compañía. Puedes crear la cuenta.</template>
          <template v-else>Escribe el correo del usuario para buscarlo.</template>
        </p>
      </div>

      <label class="mt-5 block text-sm font-medium" for="rol-nuevo">Rol</label>
      <select id="rol-nuevo" v-model="rol" class="input mt-2 h-12" :disabled="primerMiembro">
        <optgroup label="Roles base"><option v-for="r in config?.roles" :key="r" :value="`base:${r}`">{{ ROL_LABEL[r] }}</option></optgroup>
        <optgroup v-if="personalizados.length" label="Roles personalizados"><option v-for="r in personalizados" :key="r.id" :value="`rol:${r.id}`">{{ r.nombre }}</option></optgroup>
      </select>
      <p v-if="primerMiembro" class="mt-1.5 text-xs text-amber-700">Es el primer miembro: quedará como Propietario de la compañía.</p>

      <div class="mt-5 flex items-center gap-4 rounded-xl border border-line px-4 py-3 dark:border-slate-800">
        <Toggle v-model="predeterminada" label="Compañía predeterminada del usuario" />
        <div><p class="text-sm font-medium">Compañía predeterminada del usuario</p><p class="text-xs text-slate-500">Al iniciar sesión, esta será la compañía que se cargue por defecto para el usuario.</p></div>
      </div>

      <div class="mt-5 flex justify-end">
        <button class="btn h-10 text-indigo-700 disabled:text-slate-400" :disabled="!elegido || agregando"><UserPlus class="size-4" />{{ agregando ? 'Agregando…' : 'Agregar' }}</button>
      </div>
    </form>

    <!-- Miembros activos -->
    <div class="mt-6 rounded-2xl border border-line dark:border-slate-800">
      <div class="border-b border-line px-7 py-6 dark:border-slate-800">
        <h3 class="text-lg font-semibold">Miembros activos</h3>
        <p class="text-sm text-slate-500">{{ miembros.length }} {{ miembros.length === 1 ? 'usuario' : 'usuarios' }} con acceso a la compañía.</p>
      </div>
      <p v-if="!miembros.length" class="px-7 py-8 text-center text-sm text-slate-500">Aún no hay miembros. Crea tu cuenta y agrégate: serás el propietario.</p>
      <div v-for="m in miembros" :key="m.id" class="border-b border-line px-7 py-5 last:border-b-0 dark:border-slate-800">
        <div class="flex items-start gap-3">
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-ink-900 dark:text-white" :class="m.rol === 'propietario' && 'uppercase'">{{ nombreCompleto(m.usuario) }}</p>
            <p class="truncate text-sm text-slate-500">{{ m.usuario.correo }}</p>
          </div>
          <button class="btn-outline h-10 rounded-full font-medium" :title="m.rol_id ? `Usa el rol ${nombreRol(m)}` : `Módulos: ${efectivos(m).map(x => MOD_LABEL[x]).join(', ')}`" @click="abrirPermisos(m)">
            <SlidersHorizontal class="size-4" />Permisos
          </button>
          <button v-if="m.rol !== 'propietario'" class="p-2 text-red-600 hover:text-red-700" :aria-label="`Quitar a ${nombreCompleto(m.usuario)}`" @click="quitar(m)"><Trash2 class="size-5" /></button>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-x-8 gap-y-3">
          <span v-if="m.rol === 'propietario'" class="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">Propietario</span>
          <div v-else class="relative">
            <label class="absolute -top-2 left-2.5 bg-white px-1 text-[11px] text-slate-600 dark:bg-slate-900" :for="`rol-${m.id}`">Rol</label>
            <select :id="`rol-${m.id}`" :value="valorRol(m)" class="input h-11 w-52" @change="cambiar(m, { ...parsearRol(($event.target as HTMLSelectElement).value), permisos: null })">
              <optgroup label="Roles base"><option v-for="r in config?.roles" :key="r" :value="`base:${r}`">{{ ROL_LABEL[r] }}</option></optgroup>
              <optgroup v-if="personalizados.length" label="Roles personalizados"><option v-for="r in personalizados" :key="r.id" :value="`rol:${r.id}`">{{ r.nombre }}</option></optgroup>
            </select>
          </div>
          <div class="ml-auto flex items-center gap-8">
            <label class="flex items-center gap-2 text-sm text-slate-600"><Toggle :model-value="m.predeterminada" label="Predeterminada" @update:model-value="v => cambiar(m, { predeterminada: v })" />Predeterminada</label>
            <label class="flex items-center gap-2 text-sm text-slate-600"><Toggle :model-value="m.vendedor" label="Vendedor" @update:model-value="v => cambiar(m, { vendedor: v })" />Vendedor</label>
          </div>
        </div>
      </div>
    </div>

    <!-- Crear cuenta nueva -->
    <AppModal v-if="nueva" title="Nueva cuenta de personal" @close="nueva = null">
      <form class="space-y-5" autocomplete="off" @submit.prevent="crearCuenta">
        <p class="-mt-2 text-sm text-slate-500">
          Crea la cuenta y la deja como miembro de {{ empresa?.nombre_legal || empresa?.nombre_comercial || 'la compañía' }}.
          Si la persona ya tiene cuenta, búscala por su correo en «Agregar miembro».
        </p>
        <div class="grid grid-cols-2 gap-3">
          <div class="relative"><label class="float-label" for="nn">Nombre*</label><input id="nn" v-model="nueva.nombre" class="input h-12" maxlength="80" required autofocus /></div>
          <div class="relative"><label class="float-label" for="na">Apellido</label><input id="na" v-model="nueva.apellido" class="input h-12" maxlength="80" /></div>
        </div>
        <label class="relative block"><Mail class="absolute left-3.5 top-4 size-4 text-slate-500" /><span class="sr-only">Correo</span>
          <input v-model.trim="nueva.correo" type="email" class="input h-12 pl-10" placeholder="Correo*" maxlength="120" required /></label>
        <div>
          <label class="mb-1.5 block text-sm font-medium" for="tel">Teléfono (opcional)</label>
          <div class="flex h-12 items-stretch rounded-lg border border-[#ece7e2] bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 dark:border-slate-700 dark:bg-slate-900">
            <select v-model="nueva.codigo_pais" class="rounded-l-lg border-0 bg-transparent pl-3 pr-1 text-sm outline-none" aria-label="País del teléfono">
              <option v-for="p in PAISES" :key="p.codigo" :value="p.codigo">{{ p.bandera }} {{ p.codigo }} · {{ p.nombre }}</option>
            </select>
            <input id="tel" v-model="nueva.telefono" type="tel" inputmode="tel" class="min-w-0 flex-1 rounded-r-lg border-0 bg-transparent px-2 text-sm outline-none" :placeholder="pais.ejemplo" maxlength="20" />
          </div>
        </div>
        <div>
          <div class="relative">
            <label class="float-label" for="pw">Contraseña inicial*</label>
            <KeyRound class="absolute left-3.5 top-4 size-4 text-slate-500" />
            <input id="pw" v-model="nueva.password" :type="verPassword ? 'text' : 'password'" class="input h-12 pl-10 pr-28 font-mono" minlength="8" maxlength="72" required autocomplete="new-password" />
            <div class="absolute right-2 top-2.5 flex gap-1 text-slate-500">
              <button type="button" class="rounded p-1 hover:text-ink-900" :aria-label="verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'" @click="verPassword = !verPassword"><EyeOff v-if="verPassword" class="size-4" /><Eye v-else class="size-4" /></button>
              <button type="button" class="rounded p-1 hover:text-ink-900" aria-label="Generar otra contraseña" @click="nueva.password = generarPassword(); copiado = false"><RefreshCw class="size-4" /></button>
              <button type="button" class="rounded p-1 hover:text-ink-900" aria-label="Copiar contraseña" @click="copiarPassword"><Check v-if="copiado" class="size-4 text-emerald-600" /><Copy v-else class="size-4" /></button>
            </div>
          </div>
          <p class="mt-1 text-xs" :class="nueva.password.length < 8 ? 'text-red-600' : 'text-slate-500'">Mínimo 8 caracteres{{ copiado ? ' · copiada' : '' }}</p>
        </div>
        <div class="relative">
          <label class="float-label" for="rc">Rol en la compañía</label>
          <IdCard class="absolute left-3.5 top-4 size-4 text-slate-500" />
          <select id="rc" v-model="nueva.rol" class="input h-12 pl-10" :disabled="primerMiembro">
            <optgroup label="Roles base"><option v-for="r in config?.roles" :key="r" :value="`base:${r}`">{{ ROL_LABEL[r] }}</option></optgroup>
            <optgroup v-if="personalizados.length" label="Roles personalizados"><option v-for="r in personalizados" :key="r.id" :value="`rol:${r.id}`">{{ r.nombre }}</option></optgroup>
          </select>
          <p v-if="primerMiembro" class="mt-1 text-xs text-amber-700">Es la primera cuenta: quedará como Propietario.</p>
        </div>
        <p v-if="errorNueva" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorNueva }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-outline rounded-full" @click="nueva = null">Cancelar</button>
          <button class="btn-primary rounded-full" :disabled="!puedeCrear">{{ creando ? 'Creando…' : 'Crear cuenta' }}</button>
        </div>
      </form>
    </AppModal>

    <!-- Permisos -->
    <AppModal v-if="permisosDe" :title="`Permisos de ${permisosDe.usuario.nombre}`" @close="permisosDe = null">
      <p class="text-sm text-slate-500">
        <template v-if="permisosDe.rol === 'propietario'">El propietario tiene acceso total a la compañía.</template>
        <template v-else>Módulos a los que puede entrar. Por defecto se usan los del rol {{ ROL_LABEL[permisosDe.rol] }}.</template>
      </p>
      <div class="mt-4 space-y-2">
        <label v-for="mod in config?.modulos" :key="mod" class="flex items-center gap-3 rounded-lg border border-line px-3 py-2 text-sm dark:border-slate-800">
          <input v-model="seleccion" type="checkbox" :value="mod" class="size-4 accent-ink-900" :disabled="permisosDe.rol === 'propietario'" />{{ MOD_LABEL[mod] }}
        </label>
      </div>
      <div v-if="permisosDe.rol !== 'propietario'" class="mt-5 flex items-center gap-2">
        <button class="text-sm text-slate-600 hover:underline" @click="guardarPermisos(true)">Usar los del rol</button>
        <button class="btn-outline ml-auto" @click="permisosDe = null">Cancelar</button>
        <button class="btn-primary" @click="guardarPermisos()">Guardar permisos</button>
      </div>
    </AppModal>
  </div>
</template>

<style scoped>
.float-label { position: absolute; top: -0.5rem; left: 0.75rem; z-index: 1; padding: 0 0.25rem; font-size: 11px; color: #495057; background: white; }
:global(.dark) .float-label { background: #0f172a; color: #cbd5e1; }
</style>
