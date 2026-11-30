<script setup lang="ts">
// Ficha del paciente › Historia clínica: consultas, signos vitales y tratamientos.
import { Plus, Activity, BriefcaseMedical, Ruler, FileText, ReceiptText, Printer, Check } from 'lucide-vue-next'
import type { Consulta, Patient, TipoConsulta, ToothRecord } from '~/composables/useClinic'
import { recordLabel } from '~/composables/useClinic'
import { money, todayIso } from '~/utils/format'

const props = defineProps<{ patient: Patient }>()
const { db, professional, addConsulta, updateConsulta, addSignos, chargeRecord, addNote } = useClinic()

const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
const fecha = (iso: string) => new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
const ahoraLocal = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }
const especialidades = computed(() => [...new Set(db.value.professionals.map(p => p.specialty))])

// ---------- Consultas ----------
const consultas = computed(() => db.value.consultas.filter(c => c.patientId === props.patient.id).sort((a, b) => b.datetime.localeCompare(a.datetime)))
const TIPOS: TipoConsulta[] = ['Consulta', 'Control', 'Urgencia', 'Procedimiento']
const nueva = ref<null | { datetime: string; type: TipoConsulta; place: Consulta['place']; professionalId: string; specialty: string; reason: string; diagnosis: string; notes: string }>(null)
const errorNueva = ref('')
function abrirNueva() {
  const pro = db.value.professionals[0]
  nueva.value = { datetime: ahoraLocal(), type: 'Consulta', place: 'Consultorio', professionalId: pro?.id ?? '', specialty: pro?.specialty ?? '', reason: '', diagnosis: '', notes: '' }
  errorNueva.value = ''
}
watch(() => nueva.value?.professionalId, (id) => { if (nueva.value && id) nueva.value.specialty = professional(id)?.specialty ?? nueva.value.specialty })
function guardarConsulta() {
  const n = nueva.value!; errorNueva.value = ''
  if (!n.reason.trim()) return (errorNueva.value = 'Indica el motivo de la consulta.')
  if (!n.datetime) return (errorNueva.value = 'Indica la fecha y hora.')
  const c = addConsulta({ ...n, patientId: props.patient.id, datetime: new Date(n.datetime).toISOString(), reason: n.reason.trim() })
  if (n.notes.trim()) addNote(props.patient.id, `${c.code} · ${n.notes.trim()}`, professional(n.professionalId)?.name ?? '')
  nueva.value = null
  detalle.value = c
}
const detalle = ref<Consulta | null>(null)
const detalleEdit = reactive({ diagnosis: '', notes: '', specialty: '' })
watch(detalle, (c) => { if (c) Object.assign(detalleEdit, { diagnosis: c.diagnosis, notes: c.notes, specialty: c.specialty }) })
function guardarDetalle(cerrar = false) {
  const c = detalle.value!
  updateConsulta(c.id, { ...detalleEdit, ...(cerrar ? { status: 'Cerrada', closedAt: new Date().toISOString() } : {}) })
  detalle.value = null
}
const signosDe = (c: Consulta) => db.value.signos.filter(s => s.consultaId === c.id).length

// ---------- Signos vitales ----------
const signos = computed(() => db.value.signos.filter(s => s.patientId === props.patient.id).sort((a, b) => b.datetime.localeCompare(a.datetime)))
const CAMPOS = [
  { k: 'paSis', label: 'PA sistólica', unidad: 'mmHg', min: 50, max: 260 }, { k: 'paDia', label: 'PA diastólica', unidad: 'mmHg', min: 30, max: 160 },
  { k: 'fc', label: 'FC', unidad: 'lpm', min: 20, max: 250 }, { k: 'fr', label: 'FR', unidad: 'rpm', min: 4, max: 80 },
  { k: 'temp', label: 'Temperatura', unidad: '°C', min: 30, max: 45, step: 0.1 }, { k: 'sato2', label: 'SatO₂', unidad: '%', min: 50, max: 100 },
  { k: 'peso', label: 'Peso', unidad: 'kg', min: 1, max: 400, step: 0.1 }, { k: 'talla', label: 'Talla', unidad: 'cm', min: 30, max: 250 },
] as const
const sv = ref<null | { datetime: string; consultaId: string | null; valores: Record<string, number | null> }>(null)
const errorSv = ref('')
function abrirSignos(consultaId: string | null = null) {
  sv.value = { datetime: ahoraLocal(), consultaId, valores: Object.fromEntries(CAMPOS.map(c => [c.k, null])) }
  errorSv.value = ''
}
function guardarSignos() {
  const s = sv.value!; errorSv.value = ''
  const llenos = CAMPOS.filter(c => s.valores[c.k] !== null && s.valores[c.k] !== ('' as any))
  if (!llenos.length) return (errorSv.value = 'Registra al menos una medición.')
  for (const c of llenos) {
    const v = Number(s.valores[c.k])
    if (!Number.isFinite(v) || v < c.min || v > c.max) return (errorSv.value = `${c.label} debe estar entre ${c.min} y ${c.max} ${c.unidad}.`)
  }
  if ((s.valores.paSis == null) !== (s.valores.paDia == null)) return (errorSv.value = 'Registra la presión arterial completa (sistólica y diastólica).')
  if (s.valores.paSis != null && Number(s.valores.paSis) <= Number(s.valores.paDia)) return (errorSv.value = 'La presión sistólica debe ser mayor que la diastólica.')
  addSignos({ patientId: props.patient.id, datetime: new Date(s.datetime).toISOString(), consultaId: s.consultaId,
    ...Object.fromEntries(llenos.map(c => [c.k, Number(s.valores[c.k])])) })
  sv.value = null
}
const imc = (peso?: number | null, talla?: number | null) => (peso && talla ? (peso / (talla / 100) ** 2).toFixed(1) : null)
const v = (x?: number | null, u = '') => (x == null ? '—' : `${x}${u}`)

// ---------- Tratamientos (los del odontograma) ----------
const filtro = ref<'Todas' | 'Odontología' | 'Ortodoncia'>('Todas')
const tratamientos = computed(() => db.value.records
  .filter(r => r.patientId === props.patient.id && r.mode === 'tratamiento' && (filtro.value === 'Todas' || (r.specialty ?? 'Odontología') === filtro.value))
  .sort((a, b) => b.date.localeCompare(a.date)))
const porCotizar = computed(() => db.value.records.filter(r => r.patientId === props.patient.id && r.mode === 'tratamiento' && !r.done))
const titulo = (r: ToothRecord) => `${recordLabel(r)} · pieza ${r.tooth}`
const verPlan = ref(false)
function imprimirPlan() {
  const w = window.open('', '_blank', 'width=800,height=900'); if (!w) return
  const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  const filas = porCotizar.value.map(r => `<tr><td>${esc(titulo(r))}</td><td>${esc(r.notes || '')}</td><td style="text-align:right">${money(r.price ?? 0)}</td></tr>`).join('')
  const total = porCotizar.value.reduce((s, r) => s + (r.price ?? 0), 0)
  w.document.write(`<!doctype html><title>Plan de tratamiento</title><body style="font:14px system-ui;max-width:720px;margin:40px auto">
    <h2>Plan de tratamiento</h2><p>${esc(props.patient.lastName)} ${esc(props.patient.firstName)} · ${esc(props.patient.hc)} · ${fecha(todayIso())}</p>
    <table style="width:100%;border-collapse:collapse" border="1" cellpadding="8"><tr><th align="left">Tratamiento</th><th align="left">Nota</th><th align="right">Precio</th></tr>${filas}
    <tr><td colspan="2"><b>Total</b></td><td style="text-align:right"><b>${money(total)}</b></td></tr></table></body>`)
  w.document.close(); w.focus(); w.print()
}
</script>

<template>
  <div class="space-y-5">
    <!-- Consultas -->
    <div class="card p-6">
      <div class="flex items-start justify-between gap-3">
        <div><h2 class="text-lg font-semibold">Consultas</h2><p class="text-sm text-slate-500">Cada consulta queda en la historia clínica del paciente.</p></div>
        <button class="btn-outline h-10 shrink-0 rounded-full font-medium" @click="abrirNueva"><Plus class="size-4" />Registrar consulta</button>
      </div>
      <p v-if="!consultas.length" class="mt-4 text-sm text-slate-500">Sin consultas registradas.</p>
      <ul v-else class="mt-4 divide-y divide-line dark:divide-slate-800">
        <li v-for="c in consultas" :key="c.id" class="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
          <div class="mr-auto min-w-0">
            <button class="font-medium text-indigo-600 hover:underline" @click="detalle = c">{{ c.code }} · {{ fechaHora(c.datetime) }}</button>
            <p class="mt-0.5 flex items-center gap-2 text-sm"><span class="rounded-md bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">{{ c.place }}</span>
              <span class="text-slate-600">{{ c.type }}</span><span class="truncate text-slate-400">· {{ c.reason }}</span></p>
          </div>
          <button class="flex items-center gap-1.5 text-sm text-slate-700 hover:text-ink-900 dark:text-slate-300" @click="abrirSignos(c.id)">
            <Activity class="size-4" />Signos vitales<span v-if="signosDe(c)" class="rounded-full bg-slate-100 px-1.5 text-xs dark:bg-slate-800">{{ signosDe(c) }}</span>
          </button>
          <button class="flex items-center gap-1.5 text-sm text-slate-700 hover:text-ink-900 dark:text-slate-300" :title="c.specialty" @click="detalle = c"><BriefcaseMedical class="size-4" />{{ c.specialty || 'Especialidad' }}</button>
          <span class="rounded-full px-2.5 py-0.5 text-xs font-medium" :class="c.status === 'Abierta' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'">{{ c.status }}</span>
        </li>
      </ul>
    </div>

    <!-- Signos vitales -->
    <div class="card p-6">
      <div class="flex items-start justify-between gap-3">
        <div><h2 class="text-lg font-semibold">Signos vitales</h2><p class="text-sm text-slate-500">Todas las mediciones del paciente, se hayan tomado en una consulta, en una cita o desde esta ficha.</p></div>
        <button class="btn-outline h-10 shrink-0 rounded-full font-medium" @click="abrirSignos()"><Activity class="size-4" />Registrar signos vitales</button>
      </div>
      <p v-if="!signos.length" class="mt-4 text-sm text-slate-500">Sin signos vitales registrados.</p>
      <div v-else class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[720px] text-sm">
          <thead class="text-left text-xs uppercase text-slate-500"><tr class="border-b border-line dark:border-slate-800">
            <th class="py-2 font-medium">Fecha</th><th class="font-medium">PA</th><th class="font-medium">FC</th><th class="font-medium">FR</th><th class="font-medium">T°</th>
            <th class="font-medium">SatO₂</th><th class="font-medium">Peso</th><th class="font-medium">Talla</th><th class="font-medium">IMC</th><th class="font-medium">Origen</th>
          </tr></thead>
          <tbody>
            <tr v-for="s in signos" :key="s.id" class="border-b border-[#edf1f5] last:border-0 dark:border-slate-800">
              <td class="py-2.5">{{ fechaHora(s.datetime) }}</td>
              <td>{{ s.paSis != null ? `${s.paSis}/${s.paDia}` : '—' }}</td><td>{{ v(s.fc) }}</td><td>{{ v(s.fr) }}</td><td>{{ v(s.temp, '°') }}</td>
              <td>{{ v(s.sato2, '%') }}</td><td>{{ v(s.peso, ' kg') }}</td><td>{{ v(s.talla, ' cm') }}</td><td>{{ imc(s.peso, s.talla) ?? '—' }}</td>
              <td class="text-xs text-slate-500">{{ s.consultaId ? db.consultas.find(c => c.id === s.consultaId)?.code : 'Ficha' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tratamientos -->
    <div class="card p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div><h2 class="text-lg font-semibold">Tratamientos</h2><p class="text-sm text-slate-500">Lo indicado y realizado en cada especialidad, del más reciente al más antiguo.</p></div>
        <div class="flex gap-2">
          <button v-for="f in (['Todas', 'Odontología', 'Ortodoncia'] as const)" :key="f" class="flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm"
            :class="filtro === f ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'border-line text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'"
            @click="filtro = f"><BriefcaseMedical v-if="f === 'Odontología'" class="size-3.5" /><Ruler v-else-if="f === 'Ortodoncia'" class="size-3.5" />{{ f }}</button>
        </div>
      </div>
      <button class="btn-primary mt-4 h-10 rounded-full px-5" :disabled="!porCotizar.length" @click="verPlan = true"><FileText class="size-4" />Cotizar plan ({{ porCotizar.length }})</button>
      <p v-if="!tratamientos.length" class="mt-4 text-sm text-slate-500">
        {{ filtro === 'Todas' ? 'Sin tratamientos. Planifícalos desde la pestaña Odontología.' : `Sin tratamientos de ${filtro}.` }}
      </p>
      <ul v-else class="mt-4 divide-y divide-line dark:divide-slate-800">
        <li v-for="r in tratamientos" :key="r.id" class="grid gap-x-6 py-3 sm:grid-cols-[110px_1fr]">
          <span class="text-sm text-slate-500">{{ fecha(r.date) }}</span>
          <div>
            <p class="font-medium text-ink-900 dark:text-white">{{ titulo(r) }}</p>
            <p v-if="r.notes" class="text-sm text-slate-500">{{ r.notes }}</p>
            <div class="mt-1 flex flex-wrap items-center gap-3 text-xs">
              <span class="flex items-center gap-1 text-indigo-600"><BriefcaseMedical v-if="(r.specialty ?? 'Odontología') === 'Odontología'" class="size-3.5" /><Ruler v-else class="size-3.5" />{{ r.specialty ?? 'Odontología' }}</span>
              <span class="rounded-md px-2 py-0.5" :class="r.done ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'">{{ r.done ? 'Realizado' : 'Planificado' }}</span>
              <span v-if="r.price" class="text-slate-500">{{ money(r.price) }}</span>
              <span v-if="r.chargedAt" class="flex items-center gap-1 text-emerald-700"><Check class="size-3.5" />Cargado a la cuenta</span>
              <button v-else class="flex items-center gap-1 text-indigo-600 hover:underline" @click="chargeRecord(r.id)"><ReceiptText class="size-3.5" />Cargar a la cuenta</button>
            </div>
          </div>
        </li>
      </ul>
    </div>

    <!-- Modal: registrar consulta -->
    <AppModal v-if="nueva" title="Registrar consulta" wide @close="nueva = null">
      <form class="grid gap-4 sm:grid-cols-3" @submit.prevent="guardarConsulta">
        <div><label class="label" for="cf">Fecha y hora</label><input id="cf" v-model="nueva.datetime" type="datetime-local" class="input" required /></div>
        <div><label class="label" for="ct">Tipo</label><select id="ct" v-model="nueva.type" class="input"><option v-for="t in TIPOS" :key="t">{{ t }}</option></select></div>
        <div><label class="label" for="cl">Lugar</label><select id="cl" v-model="nueva.place" class="input"><option>Consultorio</option><option>Domicilio</option><option>Teleconsulta</option></select></div>
        <div class="sm:col-span-2"><label class="label" for="cp">Profesional</label><select id="cp" v-model="nueva.professionalId" class="input"><option v-for="p in db.professionals" :key="p.id" :value="p.id">{{ p.name }}</option></select></div>
        <div><label class="label" for="ce">Especialidad</label><select id="ce" v-model="nueva.specialty" class="input"><option v-for="e in especialidades" :key="e">{{ e }}</option></select></div>
        <div class="sm:col-span-3"><label class="label" for="cm">Motivo de consulta *</label><input id="cm" v-model="nueva.reason" class="input" maxlength="200" required /></div>
        <div class="sm:col-span-3"><label class="label" for="cd">Diagnóstico</label><input id="cd" v-model="nueva.diagnosis" class="input" maxlength="200" /></div>
        <div class="sm:col-span-3"><label class="label" for="cn">Evolución / notas</label><textarea id="cn" v-model="nueva.notes" rows="3" class="input" /></div>
        <p v-if="errorNueva" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-3">{{ errorNueva }}</p>
        <div class="flex justify-end gap-2 sm:col-span-3"><button type="button" class="btn-outline" @click="nueva = null">Cancelar</button><button class="btn-primary">Registrar consulta</button></div>
      </form>
    </AppModal>

    <!-- Modal: detalle de consulta -->
    <AppModal v-if="detalle" :title="`${detalle.code} · ${fechaHora(detalle.datetime)}`" wide @close="detalle = null">
      <div class="space-y-4 text-sm">
        <p class="flex flex-wrap gap-2"><span class="rounded-md bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700">{{ detalle.place }}</span><span>{{ detalle.type }}</span>
          <span class="text-slate-500">· {{ professional(detalle.professionalId)?.name }}</span>
          <span class="ml-auto rounded-full px-2.5 py-0.5 text-xs font-medium" :class="detalle.status === 'Abierta' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'">{{ detalle.status }}</span></p>
        <p><span class="text-slate-500">Motivo:</span> {{ detalle.reason }}</p>
        <div><label class="label" for="de">Especialidad</label><select id="de" v-model="detalleEdit.specialty" class="input" :disabled="detalle.status === 'Cerrada'"><option v-for="e in especialidades" :key="e">{{ e }}</option></select></div>
        <div><label class="label" for="dd">Diagnóstico</label><input id="dd" v-model="detalleEdit.diagnosis" class="input" :disabled="detalle.status === 'Cerrada'" maxlength="200" /></div>
        <div><label class="label" for="dn">Evolución / notas</label><textarea id="dn" v-model="detalleEdit.notes" rows="4" class="input" :disabled="detalle.status === 'Cerrada'" /></div>
        <p v-if="detalle.status === 'Cerrada'" class="text-xs text-slate-500">Cerrada el {{ fechaHora(detalle.closedAt!) }}. Ya no se puede editar.</p>
        <div class="flex flex-wrap justify-end gap-2">
          <button class="btn-outline mr-auto" @click="abrirSignos(detalle.id); detalle = null"><Activity class="size-4" />Signos vitales</button>
          <button class="btn-outline" @click="detalle = null">Cerrar ventana</button>
          <template v-if="detalle.status === 'Abierta'">
            <button class="btn-outline" @click="guardarDetalle()">Guardar</button>
            <button class="btn-primary" :disabled="!detalleEdit.diagnosis.trim()" :title="detalleEdit.diagnosis.trim() ? '' : 'Registra el diagnóstico para cerrar'" @click="guardarDetalle(true)">Cerrar consulta</button>
          </template>
        </div>
      </div>
    </AppModal>

    <!-- Modal: signos vitales -->
    <AppModal v-if="sv" title="Registrar signos vitales" wide @close="sv = null">
      <form class="space-y-4" @submit.prevent="guardarSignos">
        <div class="grid gap-4 sm:grid-cols-2">
          <div><label class="label" for="sf">Fecha y hora</label><input id="sf" v-model="sv.datetime" type="datetime-local" class="input" required /></div>
          <div><label class="label" for="sc">Consulta</label>
            <select id="sc" v-model="sv.consultaId" class="input"><option :value="null">Desde la ficha (sin consulta)</option><option v-for="c in consultas" :key="c.id" :value="c.id">{{ c.code }} · {{ fecha(c.datetime) }}</option></select></div>
        </div>
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div v-for="c in CAMPOS" :key="c.k">
            <label class="label" :for="`sv-${c.k}`">{{ c.label }} <span class="font-normal text-slate-400">({{ c.unidad }})</span></label>
            <input :id="`sv-${c.k}`" v-model.number="sv.valores[c.k]" type="number" :min="c.min" :max="c.max" :step="(c as any).step ?? 1" class="input" />
          </div>
        </div>
        <p v-if="sv.valores.peso && sv.valores.talla" class="text-sm text-slate-600">IMC: <b>{{ imc(sv.valores.peso, sv.valores.talla) }}</b></p>
        <p v-if="errorSv" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ errorSv }}</p>
        <div class="flex justify-end gap-2"><button type="button" class="btn-outline" @click="sv = null">Cancelar</button><button class="btn-primary">Guardar</button></div>
      </form>
    </AppModal>

    <!-- Modal: cotizar plan -->
    <AppModal v-if="verPlan" title="Plan de tratamiento por realizar" wide @close="verPlan = false">
      <table class="w-full text-sm">
        <thead class="text-left text-xs uppercase text-slate-500"><tr class="border-b border-line"><th class="py-2">Tratamiento</th><th>Nota</th><th class="text-right">Precio</th></tr></thead>
        <tbody><tr v-for="r in porCotizar" :key="r.id" class="border-b border-[#edf1f5]"><td class="py-2">{{ titulo(r) }}</td><td class="text-slate-500">{{ r.notes }}</td><td class="text-right">{{ money(r.price ?? 0) }}</td></tr></tbody>
        <tfoot><tr><td colspan="2" class="py-2 font-semibold">Total</td><td class="text-right font-semibold">{{ money(porCotizar.reduce((s, r) => s + (r.price ?? 0), 0)) }}</td></tr></tfoot>
      </table>
      <div class="mt-4 flex justify-end gap-2"><button class="btn-outline" @click="verPlan = false">Cerrar</button><button class="btn-primary" @click="imprimirPlan"><Printer class="size-4" />Imprimir cotización</button></div>
    </AppModal>
  </div>
</template>
