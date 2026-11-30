// Datos de la clínica en memoria (se guardan en localStorage).
// Es la capa que luego se reemplaza por llamadas a la API con MySQL.
import { isoDate, todayIso } from '~/utils/format'

export type Surface = 'V' | 'D' | 'M' | 'I' | 'L'
export type FindingKind =
  | 'caries' | 'restauracion' | 'fractura' | 'ausente'
  | 'corona' | 'endodoncia' | 'implante' | 'no_erupcionada'

export interface Professional { id: string; name: string; specialty: string; color: string }
export interface Patient {
  id: string; hc: string; firstName: string; lastName: string
  docType: 'DNI' | 'CE' | 'Pasaporte'; docNumber: string; birthDate: string
  phone: string; email: string; address: string; sex: 'F' | 'M' | ''
  status: 'Activo' | 'Inactivo'; inCharge: string; allergies: string; notes: string
  allergyStatus?: 'Por verificar' | 'Sin alergias conocidas' | 'Con alergias'
  payer?: 'paciente' | 'otro' | 'despues'; payerName?: string; payerDocType?: string; payerDoc?: string
  createdAt: string
}
export type AppointmentStatus = 'Programada' | 'Confirmada' | 'Atendida' | 'No asistió' | 'Cancelada'
export interface Appointment {
  id: string; patientId: string; professionalId: string; date: string
  start: string; minutes: number; reason: string; status: AppointmentStatus; room: string
}
export interface ToothRecord {
  id: string; patientId: string; tooth: number; surfaces: Surface[] // vacío = pieza completa
  kind: FindingKind; mode: 'hallazgo' | 'tratamiento'; done: boolean
  notes: string; date: string; price?: number
  procedure?: string; professionalId?: string; noDraw?: boolean // solo tratamientos
  specialty?: 'Odontología' | 'Ortodoncia'; chargedAt?: string | null // cargado a la cuenta del paciente
}
export interface ClinicalNote { id: string; patientId: string; date: string; author: string; text: string }
export type TipoConsulta = 'Consulta' | 'Control' | 'Urgencia' | 'Procedimiento'
export interface Consulta {
  id: string; patientId: string; code: string; datetime: string; type: TipoConsulta; place: 'Consultorio' | 'Domicilio' | 'Teleconsulta'
  specialty: string; professionalId: string; reason: string; diagnosis: string; notes: string
  status: 'Abierta' | 'Cerrada'; closedAt?: string | null
}
export interface SignosVitales {
  id: string; patientId: string; datetime: string; consultaId?: string | null
  paSis?: number | null; paDia?: number | null; fc?: number | null; fr?: number | null
  temp?: number | null; sato2?: number | null; peso?: number | null; talla?: number | null
}

export const FINDINGS: Record<FindingKind, { label: string; color: string }> = {
  caries: { label: 'Caries', color: '#b91c1c' },
  restauracion: { label: 'Restauración', color: '#2563eb' },
  fractura: { label: 'Fractura', color: '#c2410c' },
  ausente: { label: 'Ausente', color: '#64748b' },
  corona: { label: 'Corona', color: '#ca8a04' },
  endodoncia: { label: 'Endodoncia', color: '#be123c' },
  implante: { label: 'Implante', color: '#475569' },
  no_erupcionada: { label: 'No erupcionada', color: '#7c3aed' },
}
// Procedimientos rápidos del panel de tratamiento: cómo se dibujan una vez realizados y precio sugerido.
export const PROCEDURES: { label: string; kind: FindingKind; price: number; noDraw?: boolean; sku?: string }[] = [
  { label: 'Restauración con resina', kind: 'restauracion', price: 150, sku: 'DD-RES' },
  { label: 'Endodoncia', kind: 'endodoncia', price: 450, sku: 'DD-ENDO' },
  { label: 'Corona', kind: 'corona', price: 650, sku: 'DD-COR' },
  { label: 'Exodoncia', kind: 'ausente', price: 120 },
  { label: 'Sellante', kind: 'restauracion', price: 60 },
  { label: 'Profilaxis', kind: 'restauracion', price: 80, noDraw: true, sku: 'DD-PROF' },
  { label: 'Implante', kind: 'implante', price: 2800, sku: 'DD-IMP' },
]
export const recordLabel = (r: { procedure?: string; kind: FindingKind }) => r.procedure || FINDINGS[r.kind].label

export const TREATMENT_PRICES: Record<FindingKind, number> = {
  caries: 120, restauracion: 150, fractura: 180, ausente: 0, corona: 650,
  endodoncia: 450, implante: 2800, no_erupcionada: 0,
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

function seed() {
  const today = todayIso()
  const plus = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return isoDate(d) }
  const professionals: Professional[] = [
    { id: 'p1', name: 'Jorge Callalle', specialty: 'Odontología general', color: '#14a38b' },
    { id: 'p2', name: 'Ana Ríos', specialty: 'Ortodoncia', color: '#6366f1' },
    { id: 'p3', name: 'Luis Paredes', specialty: 'Endodoncia', color: '#f59e0b' },
  ]
  const patients: Patient[] = [
    { id: 'pa1', hc: 'HC-2026-0001', firstName: 'Mario', lastName: 'Gomez', docType: 'DNI', docNumber: '45421126', birthDate: '1989-07-06', phone: '934835123', email: 'mario.gomez@correo.pe', address: 'Av. Arequipa 1200, Lima', sex: 'M', status: 'Activo', inCharge: 'Jorge Callalle', allergies: 'Penicilina', notes: '', createdAt: '2026-03-02' },
    { id: 'pa2', hc: 'HC-2026-0002', firstName: 'Lucía', lastName: 'Fernández', docType: 'DNI', docNumber: '70123456', birthDate: '1995-02-14', phone: '987654321', email: 'lucia.f@correo.pe', address: 'Jr. Cusco 450, Lima', sex: 'F', status: 'Activo', inCharge: 'Ana Ríos', allergies: '', notes: 'Tratamiento de ortodoncia en curso', createdAt: '2026-05-11' },
    { id: 'pa3', hc: 'HC-2026-0003', firstName: 'Carlos', lastName: 'Quispe', docType: 'DNI', docNumber: '41239876', birthDate: '1978-11-30', phone: '956112233', email: '', address: 'Calle Los Pinos 88, Surco', sex: 'M', status: 'Activo', inCharge: 'Luis Paredes', allergies: '', notes: '', createdAt: '2026-03-02' },
    { id: 'pa4', hc: 'HC-2026-0004', firstName: 'Rosa', lastName: 'Huamán', docType: 'CE', docNumber: '001234567', birthDate: '2001-05-09', phone: '912345678', email: 'rosa.h@correo.pe', address: 'Av. Brasil 2300, Pueblo Libre', sex: 'F', status: 'Inactivo', inCharge: '', allergies: 'Látex', notes: '', createdAt: '2026-03-02' },
  ]
  const appointments: Appointment[] = [
    { id: uid(), patientId: 'pa1', professionalId: 'p1', date: today, start: '10:00', minutes: 60, reason: 'Consulta', status: 'Confirmada', room: 'Consultorio 1' },
    { id: uid(), patientId: 'pa2', professionalId: 'p2', date: today, start: '09:00', minutes: 30, reason: 'Control de ortodoncia', status: 'Atendida', room: 'Consultorio 2' },
    { id: uid(), patientId: 'pa3', professionalId: 'p3', date: today, start: '15:30', minutes: 90, reason: 'Endodoncia pieza 36', status: 'Programada', room: 'Consultorio 1' },
    { id: uid(), patientId: 'pa4', professionalId: 'p1', date: plus(1), start: '11:00', minutes: 45, reason: 'Profilaxis', status: 'Programada', room: 'Consultorio 1' },
    { id: uid(), patientId: 'pa1', professionalId: 'p1', date: plus(3), start: '16:00', minutes: 60, reason: 'Restauración pieza 18', status: 'Programada', room: 'Consultorio 1' },
  ]
  const records: ToothRecord[] = [
    { id: uid(), patientId: 'pa1', tooth: 17, surfaces: [], kind: 'implante', mode: 'hallazgo', done: true, notes: '', date: today },
    { id: uid(), patientId: 'pa1', tooth: 18, surfaces: [], kind: 'fractura', mode: 'hallazgo', done: true, notes: 'Fractura de cúspide distal', date: today },
    { id: uid(), patientId: 'pa1', tooth: 36, surfaces: ['I', 'D'], kind: 'caries', mode: 'hallazgo', done: true, notes: '', date: today },
    { id: uid(), patientId: 'pa1', tooth: 36, surfaces: ['I', 'D'], kind: 'restauracion', mode: 'tratamiento', done: false, notes: 'Resina', date: today, price: 150, procedure: 'Restauración con resina', professionalId: 'p1' },
  ]
  const notes: ClinicalNote[] = [
    { id: uid(), patientId: 'pa1', date: today, author: 'Jorge Callalle', text: 'Paciente acude por dolor en sector posterior inferior izquierdo. Se evidencia caries ocluso-distal en 36.' },
  ]
  return { professionals, patients, appointments, records, notes, consultas: [] as Consulta[], signos: [] as SignosVitales[] }
}

type Db = ReturnType<typeof seed>
const KEY = 'dental-callalle:db:v2'

export function useClinic() {
  const db = useState<Db>('db', () => {
    if (import.meta.client) {
      // Datos guardados antes de existir consultas y signos vitales: se completan las listas vacías.
      try { const raw = localStorage.getItem(KEY); if (raw) return { consultas: [], signos: [], ...JSON.parse(raw) } } catch {}
    }
    return seed()
  })

  if (import.meta.client && !(globalThis as any).__dbWatch) {
    (globalThis as any).__dbWatch = true
    watch(db, v => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })
  }

  const patientName = (id: string) => {
    const p = db.value.patients.find(x => x.id === id)
    return p ? `${p.lastName} ${p.firstName}` : '—'
  }
  const professional = (id: string) => db.value.professionals.find(x => x.id === id)

  function addPatient(data: Omit<Patient, 'id' | 'hc' | 'createdAt'>) {
    const year = new Date().getFullYear()
    const n = db.value.patients.length + 1
    const p: Patient = { ...data, id: uid(), hc: `HC-${year}-${String(n).padStart(4, '0')}`, createdAt: todayIso() }
    db.value.patients.push(p)
    return p
  }
  function updatePatient(id: string, data: Partial<Patient>) {
    const p = db.value.patients.find(x => x.id === id)
    if (p) Object.assign(p, data)
  }
  function addAppointment(a: Omit<Appointment, 'id'>) {
    const ap = { ...a, id: uid() }; db.value.appointments.push(ap); return ap
  }
  function updateAppointment(id: string, data: Partial<Appointment>) {
    const a = db.value.appointments.find(x => x.id === id)
    if (a) Object.assign(a, data)
  }
  function removeAppointment(id: string) {
    db.value.appointments = db.value.appointments.filter(x => x.id !== id)
  }
  function addRecord(r: Omit<ToothRecord, 'id' | 'date'>) {
    db.value.records.push({ ...r, id: uid(), date: todayIso() })
  }
  function removeRecord(id: string) { db.value.records = db.value.records.filter(x => x.id !== id) }
  function toggleRecordDone(id: string) {
    const r = db.value.records.find(x => x.id === id); if (r) r.done = !r.done
  }
  function addNote(patientId: string, text: string, author: string) {
    db.value.notes.unshift({ id: uid(), patientId, text, author, date: todayIso() })
  }
  function reset() { db.value = seed() }

  // ---------- Consultas (atenciones) y signos vitales ----------
  function addConsulta(c: Omit<Consulta, 'id' | 'code' | 'status'>) {
    const year = c.datetime.slice(0, 4)
    const n = db.value.consultas.filter(x => x.code.startsWith(`AMD-${year}-`)).length + 1
    const consulta: Consulta = { ...c, id: uid(), code: `AMD-${year}-${String(n).padStart(2, '0')}`, status: 'Abierta', closedAt: null }
    db.value.consultas.push(consulta)
    return consulta
  }
  function updateConsulta(id: string, data: Partial<Consulta>) {
    const c = db.value.consultas.find(x => x.id === id); if (c) Object.assign(c, data)
  }
  function addSignos(s: Omit<SignosVitales, 'id'>) {
    const r = { ...s, id: uid() }; db.value.signos.push(r); return r
  }
  function chargeRecord(id: string) {
    const r = db.value.records.find(x => x.id === id); if (r && !r.chargedAt) r.chargedAt = new Date().toISOString()
  }

  return {
    db, patientName, professional, addPatient, updatePatient,
    addAppointment, updateAppointment, removeAppointment,
    addRecord, removeRecord, toggleRecordDone, addNote, reset,
    addConsulta, updateConsulta, addSignos, chargeRecord,
  }
}
