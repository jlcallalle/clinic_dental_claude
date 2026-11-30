<script setup lang="ts">
import {
  Search, Building2, Palette, Brush, Globe, Users, IdCard, Bell, Sparkles, LayoutDashboard, Copy, Banknote, Percent, Wallet,
  FileText, Landmark, Network, LineChart, CreditCard, Mail, Phone, MapPin, Save, FileUp, Clock, BriefcaseMedical, Hammer, Trash2, Database,
} from 'lucide-vue-next'

interface Empresa {
  tipo_persona: 'Natural' | 'Jurídica'; tipo_documento: 'RUC' | 'DNI' | 'CE'
  numero_documento: string; nombre_legal: string; nombre_comercial: string
  correo: string; telefono: string; direccion: string; logo_path: string | null
  zona_horaria: string; modo_atencion: 'completa' | 'breve'; actualizado_en: string | null; backend?: 'supabase' | 'local'
}

// ---------- Navegación de ajustes ----------
const SECCIONES = [
  { grupo: 'Empresa', items: [
    { id: 'datos-basicos', label: 'Datos básicos', icon: Building2 }, { id: 'marca-clientes', label: 'Marca para clientes', icon: Palette },
    { id: 'marca-panel', label: 'Marca del panel', icon: Brush }, { id: 'dominio', label: 'Dominio', icon: Globe },
  ] },
  { grupo: 'Equipo y acceso', items: [
    { id: 'miembros', label: 'Miembros', icon: Users }, { id: 'roles', label: 'Roles', icon: IdCard }, { id: 'notificaciones', label: 'Notificaciones', icon: Bell },
  ] },
  { grupo: 'Ventas', items: [
    { id: 'propuestas-ia', label: 'Propuestas con IA', icon: Sparkles }, { id: 'consola-ventas', label: 'Consola de ventas', icon: LayoutDashboard },
    { id: 'oportunidades-duplicadas', label: 'Oportunidades duplicadas', icon: Copy },
  ] },
  { grupo: 'Finanzas', items: [
    { id: 'monedas', label: 'Monedas', icon: Banknote }, { id: 'impuestos', label: 'Impuestos', icon: Percent },
    { id: 'ingresos-gastos', label: 'Ingresos y gastos', icon: Wallet }, { id: 'facturacion-electronica', label: 'Facturación electrónica', icon: FileText },
    { id: 'cuentas-bancarias', label: 'Cuentas bancarias', icon: Landmark },
  ] },
  { grupo: 'Integraciones', items: [
    { id: 'kommo', label: 'Kommo CRM', icon: Network }, { id: 'analitica', label: 'Analítica y píxeles', icon: LineChart },
  ] },
  { grupo: 'Plan y facturación', items: [{ id: 'plan', label: 'Plan actual', icon: CreditCard }] },
]
const route = useRoute()
const router = useRouter()
const seccion = computed(() => (route.query.seccion as string) || 'datos-basicos')
const actual = computed(() => SECCIONES.flatMap(g => g.items.map(i => ({ ...i, grupo: g.grupo }))).find(i => i.id === seccion.value))
const buscar = ref('')
const navegacion = computed(() => {
  const q = buscar.value.trim().toLowerCase()
  return SECCIONES.map(g => ({ ...g, items: g.items.filter(i => !q || i.label.toLowerCase().includes(q) || g.grupo.toLowerCase().includes(q)) })).filter(g => g.items.length)
})
const ir = (id: string) => router.replace({ query: { seccion: id } })

// ---------- Datos ----------
const { data: empresa, refresh } = await useFetch<Empresa>('/api/empresa')
const apiError = (e: any) => e?.data?.statusMessage || e?.statusMessage || 'No se pudo guardar. Intenta de nuevo.'
type Estado = { saving: boolean; ok: string; error: string }
const estado = reactive<Record<'datos' | 'logo' | 'zona' | 'modo', Estado>>({
  datos: { saving: false, ok: '', error: '' }, logo: { saving: false, ok: '', error: '' },
  zona: { saving: false, ok: '', error: '' }, modo: { saving: false, ok: '', error: '' },
})
async function enviar(k: keyof typeof estado, fn: () => Promise<Empresa>, ok: string) {
  const e = estado[k]; e.saving = true; e.ok = ''; e.error = ''
  try { const r = await fn(); empresa.value = { ...empresa.value!, ...r }; e.ok = ok; setTimeout(() => (e.ok = ''), 3000) }
  catch (err) { e.error = apiError(err) } finally { e.saving = false }
}

// Identidad legal + contacto
const datos = reactive({ tipo_persona: 'Jurídica', tipo_documento: 'RUC', numero_documento: '', nombre_legal: '', nombre_comercial: '', correo: '', telefono: '', direccion: '' })
const zona = ref('America/Lima')
const modo = ref<'completa' | 'breve'>('breve')
watch(empresa, (e) => {
  if (!e) return
  Object.assign(datos, { tipo_persona: e.tipo_persona, tipo_documento: e.tipo_documento, numero_documento: e.numero_documento, nombre_legal: e.nombre_legal,
    nombre_comercial: e.nombre_comercial, correo: e.correo, telefono: e.telefono, direccion: e.direccion })
  zona.value = e.zona_horaria; modo.value = e.modo_atencion
}, { immediate: true })
watch(() => datos.tipo_persona, (t) => { if (t === 'Jurídica') datos.tipo_documento = 'RUC' })
const DOCS = { RUC: 'Registro Único de Contribuyentes (RUC)', DNI: 'Documento Nacional de Identidad (DNI)', CE: 'Carné de extranjería' }
const guardarDatos = () => enviar('datos', () => $fetch<Empresa>('/api/empresa/datos', { method: 'PUT', body: datos }), 'Datos básicos guardados.')

// Logo
const logoInput = ref<HTMLInputElement | null>(null)
const logoVersion = ref(Date.now())
const iniciales = computed(() => (empresa.value?.nombre_comercial || empresa.value?.nombre_legal || 'Dental Callalle')
  .split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join(''))
async function subirLogo(ev: Event) {
  const file = (ev.target as HTMLInputElement).files?.[0]; (ev.target as HTMLInputElement).value = ''
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) { estado.logo.error = 'El logo debe ser PNG, JPG o SVG.'; return }
  if (file.size > 10 * 1024 * 1024) { estado.logo.error = 'El logo supera los 10 MB.'; return }
  const fd = new FormData(); fd.append('logo', file)
  await enviar('logo', () => $fetch<Empresa>('/api/empresa/logo', { method: 'POST', body: fd }), 'Logo actualizado.')
  logoVersion.value = Date.now()
}
async function quitarLogo() {
  if (!confirm('¿Quitar el logo de la compañía?')) return
  await enviar('logo', () => $fetch<Empresa>('/api/empresa/logo', { method: 'DELETE' }), 'Logo quitado.')
}

// Zona horaria y modo de atención
const ZONAS = (() => {
  const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['America/Lima']
  return [...all.filter(z => z.startsWith('America/')), ...all.filter(z => !z.startsWith('America/'))]
})()
const horaEnZona = computed(() => {
  try { return new Date().toLocaleTimeString('es-PE', { timeZone: zona.value, hour: '2-digit', minute: '2-digit' }) } catch { return '' }
})
const guardarZona = () => enviar('zona', () => $fetch<Empresa>('/api/empresa/zona-horaria', { method: 'PUT', body: { zona_horaria: zona.value } }), 'Zona horaria guardada.')
const guardarModo = () => enviar('modo', () => $fetch<Empresa>('/api/empresa/modo-atencion', { method: 'PUT', body: { modo_atencion: modo.value } }), 'Modo de atención guardado.')
</script>

<template>
  <div class="grid min-h-full lg:grid-cols-[280px_1fr]">
    <!-- Panel de ajustes -->
    <aside class="border-r border-line bg-slate-50 px-5 py-6 dark:border-slate-800 dark:bg-slate-950">
      <p class="truncate text-xs font-medium uppercase text-slate-600">{{ empresa?.nombre_legal || 'Tu compañía' }}</p>
      <h1 class="text-2xl font-bold">Configuración</h1>
      <div class="relative mt-4">
        <Search class="absolute left-3 top-2.5 size-4 text-slate-400" />
        <input v-model="buscar" class="input bg-white pl-9" placeholder="Buscar ajuste" aria-label="Buscar ajuste" />
      </div>
      <nav class="mt-5 space-y-4" aria-label="Secciones de configuración">
        <div v-for="g in navegacion" :key="g.grupo">
          <p class="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{{ g.grupo }}</p>
          <button v-for="i in g.items" :key="i.id" class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition"
            :class="seccion === i.id ? 'bg-indigo-100 font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' : 'text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-900'"
            :aria-current="seccion === i.id ? 'page' : undefined" @click="ir(i.id)">
            <component :is="i.icon" class="size-4 shrink-0" />{{ i.label }}
          </button>
        </div>
        <p v-if="!navegacion.length" class="px-2 text-sm text-slate-500">Sin resultados.</p>
      </nav>
    </aside>

    <!-- Contenido -->
    <section class="px-6 py-6">
      <div class="card mx-auto max-w-3xl p-8">
        <p class="text-sm font-medium text-indigo-600">{{ actual?.grupo }}</p>
        <h2 class="text-2xl font-bold">{{ actual?.label ?? 'Configuración' }}</h2>

        <template v-if="seccion === 'datos-basicos' && empresa">
          <div class="flex items-start justify-between gap-4">
            <p class="mt-2 text-sm text-slate-600">Mantén actualizada la identidad legal, datos de contacto y logo que aparecerán en documentos y pantallas internas.</p>
            <span class="mt-2 flex shrink-0 items-center gap-1 text-xs text-slate-500" :title="empresa.backend === 'supabase' ? 'Guardado en Supabase' : 'Sin credenciales de Supabase: se guarda en .data/ de este equipo'">
              <Database class="size-3.5" />{{ empresa.backend === 'supabase' ? 'Supabase' : 'Guardado local' }}
            </span>
          </div>

          <!-- Identidad legal + Contacto -->
          <form class="mt-8 rounded-2xl border border-line p-7 dark:border-slate-800" @submit.prevent="guardarDatos">
            <div class="flex items-start gap-4 border-b border-line pb-5 dark:border-slate-800">
              <span class="grid size-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30"><Building2 class="size-5" /></span>
              <div><h3 class="text-lg font-semibold">Identidad legal</h3><p class="text-sm text-slate-500">Información base para facturación, reportes y comunicación con clientes.</p></div>
            </div>
            <div class="mt-6 grid gap-4 sm:grid-cols-2">
              <div class="relative"><label class="float-label" for="tp">Tipo de persona*</label>
                <select id="tp" v-model="datos.tipo_persona" class="input h-12"><option>Jurídica</option><option>Natural</option></select></div>
              <div class="relative"><label class="float-label" for="td">Documento*</label>
                <select id="td" v-model="datos.tipo_documento" class="input h-12">
                  <option v-for="(l, k) in DOCS" :key="k" :value="k" :disabled="datos.tipo_persona === 'Jurídica' && k !== 'RUC'">{{ l }}</option>
                </select></div>
              <div class="relative"><label class="float-label" for="nd">Número de documento*</label>
                <input id="nd" v-model.trim="datos.numero_documento" class="input h-12" :inputmode="datos.tipo_documento === 'CE' ? 'text' : 'numeric'" :maxlength="datos.tipo_documento === 'RUC' ? 11 : 12" required /></div>
              <div class="relative"><label class="float-label" for="nl">Nombre legal*</label>
                <input id="nl" v-model="datos.nombre_legal" class="input h-12" maxlength="150" required /></div>
              <div class="relative sm:col-span-2"><label class="float-label" for="nc">Nombre comercial</label>
                <input id="nc" v-model="datos.nombre_comercial" class="input h-12" maxlength="150" /></div>
            </div>

            <div class="mt-8 border-t border-line pt-8 dark:border-slate-800">
              <h3 class="text-lg font-semibold">Contacto principal</h3>
              <p class="text-sm text-slate-500">Datos visibles para operaciones, documentos y coordinación diaria.</p>
              <div class="mt-5 grid gap-4 sm:grid-cols-2">
                <label class="relative"><Mail class="absolute left-4 top-4 size-4 text-slate-500" /><span class="sr-only">Correo</span>
                  <input v-model.trim="datos.correo" type="email" class="input h-12 pl-11" placeholder="Correo" maxlength="120" /></label>
                <label class="relative"><Phone class="absolute left-4 top-4 size-4 text-slate-500" /><span class="sr-only">Teléfono</span>
                  <input v-model.trim="datos.telefono" type="tel" class="input h-12 pl-11" placeholder="Teléfono" maxlength="20" /></label>
                <label class="relative sm:col-span-2"><MapPin class="absolute left-4 top-4 size-4 text-slate-500" /><span class="sr-only">Dirección</span>
                  <input v-model="datos.direccion" class="input h-12 pl-11" placeholder="Dirección" maxlength="200" /></label>
              </div>
            </div>

            <div class="mt-8 flex items-center justify-end gap-3 border-t border-line pt-6 dark:border-slate-800">
              <p v-if="estado.datos.error" class="mr-auto text-sm text-red-600">{{ estado.datos.error }}</p>
              <p v-if="estado.datos.ok" class="mr-auto text-sm text-emerald-600">{{ estado.datos.ok }}</p>
              <button class="btn-primary h-10 rounded-full px-5" :disabled="estado.datos.saving"><Save class="size-4" />{{ estado.datos.saving ? 'Guardando…' : 'Guardar datos básicos' }}</button>
            </div>
          </form>

          <!-- Logo -->
          <div class="mt-6 rounded-2xl border border-line p-7 dark:border-slate-800">
            <h3 class="text-lg font-semibold">Logo</h3>
            <p class="text-sm text-slate-500">Usa una imagen cuadrada o con suficiente margen para mantener legibilidad.</p>
            <div class="mt-5 flex flex-col items-center rounded-xl bg-slate-50 py-6 dark:bg-slate-800/50">
              <div class="grid size-24 place-items-center overflow-hidden rounded-2xl border border-line bg-white dark:border-slate-700 dark:bg-slate-900">
                <img v-if="empresa.logo_path" :src="`/api/empresa/logo?v=${logoVersion}`" alt="Logo de la compañía" class="size-full object-contain p-2" />
                <span v-else class="text-2xl font-semibold text-indigo-600">{{ iniciales }}</span>
              </div>
              <p class="mt-3 text-xs text-slate-500">{{ empresa.logo_path ? 'Logo guardado.' : 'Aún no hay logo; se muestran las iniciales.' }}</p>
            </div>
            <input ref="logoInput" type="file" accept="image/png,image/jpeg,image/svg+xml" class="hidden" @change="subirLogo" />
            <div class="mt-4 flex gap-2">
              <button type="button" class="btn-outline h-10 flex-1 justify-center rounded-full font-medium" :disabled="estado.logo.saving" @click="logoInput?.click()">
                <FileUp class="size-4" />{{ estado.logo.saving ? 'Subiendo…' : empresa.logo_path ? 'Cambiar logo' : 'Subir logo' }}
              </button>
              <button v-if="empresa.logo_path" type="button" class="btn-outline h-10 rounded-full text-red-600" :disabled="estado.logo.saving" @click="quitarLogo"><Trash2 class="size-4" />Quitar</button>
            </div>
            <p class="mt-2 text-xs text-slate-400">PNG, JPG o SVG. Máximo 10 MB.</p>
            <p v-if="estado.logo.error" class="mt-2 text-sm text-red-600">{{ estado.logo.error }}</p>
            <p v-if="estado.logo.ok" class="mt-2 text-sm text-emerald-600">{{ estado.logo.ok }}</p>
          </div>

          <!-- Zona horaria -->
          <form class="mt-6 rounded-2xl border border-line p-7 dark:border-slate-800" @submit.prevent="guardarZona">
            <div class="flex items-start gap-4 border-b border-line pb-5 dark:border-slate-800">
              <span class="grid size-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30"><Clock class="size-5" /></span>
              <div><h3 class="text-lg font-semibold">Zona horaria</h3>
                <p class="text-sm text-slate-500">Las horas de la agenda —la disponibilidad de cada recurso y el día al que pertenece una cita— se leen en esta zona, no en la del navegador de quien la mira.</p></div>
            </div>
            <label class="mt-6 block text-sm font-medium" for="zona">Zona horaria de la compañía*</label>
            <div class="mt-2 flex flex-wrap items-center gap-3">
              <select id="zona" v-model="zona" class="input h-12 max-w-sm"><option v-for="z in ZONAS" :key="z">{{ z }}</option></select>
              <span v-if="horaEnZona" class="text-sm text-slate-500">Hora actual ahí: {{ horaEnZona }}</span>
            </div>
            <div class="mt-6 flex items-center justify-end gap-3 border-t border-line pt-6 dark:border-slate-800">
              <p v-if="estado.zona.error" class="mr-auto text-sm text-red-600">{{ estado.zona.error }}</p>
              <p v-if="estado.zona.ok" class="mr-auto text-sm text-emerald-600">{{ estado.zona.ok }}</p>
              <button class="btn-primary h-10 rounded-full px-5" :disabled="estado.zona.saving || zona === empresa.zona_horaria"><Save class="size-4" />Guardar zona horaria</button>
            </div>
          </form>

          <!-- Modo de atención -->
          <form class="mt-6 rounded-2xl border border-line p-7 dark:border-slate-800" @submit.prevent="guardarModo">
            <div class="flex items-start gap-4 border-b border-line pb-5 dark:border-slate-800">
              <span class="grid size-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30"><BriefcaseMedical class="size-5" /></span>
              <div><h3 class="text-lg font-semibold">Modo de atención</h3><p class="text-sm text-slate-500">Con qué detalle se registra y se cierra cada atención clínica de la compañía.</p></div>
            </div>
            <fieldset class="mt-6 space-y-4">
              <legend class="sr-only">Modo de atención</legend>
              <label class="flex cursor-pointer items-start gap-3 text-sm"><input v-model="modo" type="radio" value="completa" class="mt-0.5 size-4 accent-ink-900" />
                Completa — evaluación, diagnóstico y plan obligatorios (atención domiciliaria u hospitalaria)</label>
              <label class="flex cursor-pointer items-start gap-3 text-sm"><input v-model="modo" type="radio" value="breve" class="mt-0.5 size-4 accent-ink-900" />
                Breve — motivo y diagnóstico; para consultorio, p. ej. odontología</label>
            </fieldset>
            <div class="mt-6 flex items-center justify-end gap-3 border-t border-line pt-6 dark:border-slate-800">
              <p v-if="estado.modo.error" class="mr-auto text-sm text-red-600">{{ estado.modo.error }}</p>
              <p v-if="estado.modo.ok" class="mr-auto text-sm text-emerald-600">{{ estado.modo.ok }}</p>
              <button class="btn-primary h-10 rounded-full px-5" :disabled="estado.modo.saving || modo === empresa.modo_atencion"><Save class="size-4" />Guardar modo de atención</button>
            </div>
          </form>
        </template>

        <SettingsMiembros v-else-if="seccion === 'miembros'" />
        <SettingsRoles v-else-if="seccion === 'roles'" />

        <div v-else class="grid place-items-center py-20 text-center">
          <Hammer class="size-10 text-slate-400" />
          <p class="mt-4 font-medium">Sección en construcción</p>
          <p class="mt-1 text-sm text-slate-500">Llegará en una próxima etapa.</p>
          <button class="btn-outline mt-6" @click="ir('datos-basicos')">Ir a Datos básicos</button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.float-label { position: absolute; top: -0.5rem; left: 0.75rem; z-index: 1; padding: 0 0.25rem; font-size: 11px; color: #495057; background: white; }
:global(.dark) .float-label { background: #0f172a; color: #cbd5e1; }
</style>
