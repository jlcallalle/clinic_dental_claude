// Datos del módulo Comercial y CRM (ejemplo, guardados en localStorage).
// Igual que useClinic, esta capa se reemplazará por la API (Nitro + Supabase).
import { isoDate, todayIso } from '~/utils/format'

export interface Seller { id: string; name: string }
export interface Client {
  id: string; name: string; type: 'Persona' | 'Empresa'; docType: string; docNumber: string
  phone: string; email: string; patientId?: string; sellerId: string; createdAt: string; tags: string[]
}
export type LeadStatus = 'Nuevo' | 'Contactado' | 'Calificado' | 'Descartado' | 'Convertido'
export interface Lead {
  id: string; name: string; firstName: string; lastName: string; company: string
  gender: '' | 'Femenino' | 'Masculino' | 'Otro'; docType: '' | 'DNI' | 'CE' | 'RUC' | 'Pasaporte'; docNumber: string
  score: number; phone: string; email: string; source: string; entryPoint: string; interest: string
  status: LeadStatus; sellerId: string; createdAt: string; notes: string
}
export interface Stage {
  id: string; name: string; probability: number; color: string
  isDefault?: boolean; isWon?: boolean; isLost?: boolean
  guide?: string; autoMessage?: boolean; requiresApproval?: boolean; noOwner?: boolean
}
export interface Pipeline {
  id: string; name: string; stages: Stage[]
  active?: boolean; defaultOwnerId?: string; escalateDays?: number
  boardOrder?: 'nuevas' | 'antiguas' | 'monto' | 'cierre'
  distribution?: 'fija' | 'rotativa' | 'manual'; firstContactHours?: number | null
}
// Etapa ganada: la marcada como "ganado" o, si no hay, la última.
export const wonStageId = (p?: Pipeline) => p?.stages.find(s => s.isWon)?.id ?? p?.stages.at(-1)?.id
export interface Opportunity {
  id: string; title: string; clientId: string; pipelineId: string; stageId: string; amount: number
  sellerId: string; closeDate: string; status: 'Abierta' | 'Ganada' | 'Perdida'; createdAt: string; leadId?: string
}
export interface QuoteItem { description: string; qty: number; price: number }
export type QuoteStatus = 'Borrador' | 'Enviada' | 'Aceptada' | 'Rechazada'
export interface Quote {
  id: string; number: string; clientId: string; opportunityId?: string; date: string; validUntil: string
  items: QuoteItem[]; discount: number; status: QuoteStatus; sellerId: string
}
export type ContractStatus = 'Borrador' | 'Vigente' | 'Por vencer' | 'Finalizado'
export interface Contract {
  id: string; number: string; clientId: string; title: string; start: string; end: string
  amount: number; installments: number; status: ContractStatus
}
export type Channel = 'WhatsApp' | 'Correo' | 'SMS' | 'Redes'
export interface Campaign {
  id: string; name: string; channel: Channel; segmentId: string; start: string; end: string
  status: 'Borrador' | 'Programada' | 'Activa' | 'Finalizada'; sent: number; opened: number; converted: number; budget: number
}
export interface Segment { id: string; name: string; description: string; rule: string; size: number }
export interface Template { id: string; name: string; channel: Channel; body: string }
export interface Task {
  id: string; title: string; type: 'Llamada' | 'WhatsApp' | 'Reunión' | 'Correo' | 'Seguimiento'
  date: string; time: string; relatedTo: string; sellerId: string; done: boolean
}

export const SOURCES = ['Facebook', 'Instagram', 'Google', 'TikTok', 'Referido', 'Página web', 'Visita directa']
export const ENTRY_POINTS = ['Formulario web', 'Landing ortodoncia', 'Landing implantes', 'WhatsApp', 'Mensaje directo', 'Llamada', 'Recepción']
export const quoteTotal = (q: Quote) => Math.max(0, q.items.reduce((s, i) => s + i.qty * i.price, 0) - q.discount)

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

function seed() {
  const today = todayIso()
  const d = (n: number) => { const x = new Date(); x.setDate(x.getDate() + n); return isoDate(x) }
  const sellers: Seller[] = [
    { id: 's1', name: 'Jorge Callalle' }, { id: 's2', name: 'María Salas' }, { id: 's3', name: 'Diego Rojas' },
  ]
  const pipelines: Pipeline[] = [
    { id: 'pl1', name: 'Ventas', active: true, escalateDays: 3, boardOrder: 'nuevas', distribution: 'fija', firstContactHours: null, stages: [
      { id: 'st1', name: 'Nuevo Lead', probability: 10, color: '#3b82f6', isDefault: true, guide: 'Responder en menos de 1 hora y registrar el interés.' },
      { id: 'st2', name: 'Contactado', probability: 20, color: '#f59e0b', guide: 'Ofrecer evaluación gratuita y agendar.' },
      { id: 'st3', name: 'Calificado', probability: 40, color: '#8b5cf6', guide: 'Confirmar presupuesto y forma de pago.' },
      { id: 'st4', name: 'Propuesta', probability: 60, color: '#06b6d4', guide: 'Enviar cotización y hacer seguimiento a las 48 h.' },
      { id: 'st5', name: 'Negociación', probability: 80, color: '#ef4444', guide: 'Ofrecer financiamiento en cuotas si hace falta.' },
      { id: 'st10', name: 'Cerrado Ganado', probability: 100, color: '#10b981', isWon: true },
    ] },
    { id: 'pl2', name: 'Convenios empresas', active: true, defaultOwnerId: 's3', escalateDays: 7, boardOrder: 'monto', distribution: 'manual', firstContactHours: 24, stages: [
      { id: 'st6', name: 'Prospecto', probability: 10, color: '#a6b0cf', isDefault: true },
      { id: 'st7', name: 'Reunión', probability: 40, color: '#8bb8ff' },
      { id: 'st8', name: 'Propuesta', probability: 60, color: '#ff9351' },
      { id: 'st9', name: 'Firma', probability: 90, color: '#68d4c1', isWon: true },
    ] },
  ]
  const clients: Client[] = [
    { id: 'c1', name: 'Mario Gomez', type: 'Persona', docType: 'DNI', docNumber: '45421126', phone: '934835123', email: 'mario.gomez@correo.pe', patientId: 'pa1', sellerId: 's1', createdAt: d(-60), tags: ['Paciente'] },
    { id: 'c2', name: 'Lucía Fernández', type: 'Persona', docType: 'DNI', docNumber: '70123456', phone: '987654321', email: 'lucia.f@correo.pe', patientId: 'pa2', sellerId: 's2', createdAt: d(-40), tags: ['Paciente', 'Ortodoncia'] },
    { id: 'c3', name: 'Constructora Andina SAC', type: 'Empresa', docType: 'RUC', docNumber: '20512345678', phone: '014567890', email: 'rrhh@andina.pe', sellerId: 's3', createdAt: d(-25), tags: ['Convenio'] },
    { id: 'c4', name: 'Carlos Quispe', type: 'Persona', docType: 'DNI', docNumber: '41239876', phone: '956112233', email: '', patientId: 'pa3', sellerId: 's1', createdAt: d(-15), tags: ['Paciente'] },
    { id: 'c5', name: 'Colegio San Marcos', type: 'Empresa', docType: 'RUC', docNumber: '20498765432', phone: '012233445', email: 'direccion@sanmarcos.edu.pe', sellerId: 's2', createdAt: d(-8), tags: ['Convenio', 'Escolar'] },
  ]
  const L = (o: Omit<Lead, 'name'>): Lead => ({ ...o, name: `${o.firstName} ${o.lastName}`.trim() })
  const leads: Lead[] = [
    L({ id: 'l1', firstName: 'Andrea', lastName: 'Ríos', company: '', gender: 'Femenino', docType: 'DNI', docNumber: '72345601', score: 72, phone: '912000111', email: 'andrea.rios@correo.pe', source: 'Instagram', entryPoint: 'Mensaje directo', interest: 'Blanqueamiento', status: 'Nuevo', sellerId: 's2', createdAt: today, notes: 'Escribió por DM' }),
    L({ id: 'l2', firstName: 'Pedro', lastName: 'Salinas', company: '', gender: 'Masculino', docType: 'DNI', docNumber: '41876523', score: 65, phone: '923111222', email: '', source: 'Facebook', entryPoint: 'Landing implantes', interest: 'Implantes', status: 'Contactado', sellerId: 's1', createdAt: d(-1), notes: 'Pidió precios' }),
    L({ id: 'l3', firstName: 'Valeria', lastName: 'Torres', company: '', gender: 'Femenino', docType: 'DNI', docNumber: '76543210', score: 88, phone: '934222333', email: 'vale.t@correo.pe', source: 'Google', entryPoint: 'Landing ortodoncia', interest: 'Ortodoncia invisible', status: 'Calificado', sellerId: 's2', createdAt: d(-3), notes: '' }),
    L({ id: 'l4', firstName: 'Ricardo', lastName: 'Vega', company: 'Transportes Lima Norte', gender: 'Masculino', docType: 'RUC', docNumber: '20556677889', score: 80, phone: '015554433', email: 'gerencia@limanorte.pe', source: 'Referido', entryPoint: 'Llamada', interest: 'Convenio para 40 trabajadores', status: 'Contactado', sellerId: 's3', createdAt: d(-4), notes: 'Referido por Constructora Andina' }),
    L({ id: 'l5', firstName: 'Rocío', lastName: 'Mendoza', company: '', gender: 'Femenino', docType: '', docNumber: '', score: 40, phone: '945333444', email: '', source: 'Página web', entryPoint: 'Formulario web', interest: 'Limpieza dental', status: 'Nuevo', sellerId: 's1', createdAt: d(-1), notes: '' }),
    L({ id: 'l6', firstName: 'José', lastName: 'Paredes', company: '', gender: 'Masculino', docType: 'DNI', docNumber: '40123987', score: 15, phone: '956444555', email: '', source: 'Visita directa', entryPoint: 'Recepción', interest: 'Endodoncia', status: 'Descartado', sellerId: 's1', createdAt: d(-10), notes: 'Se atenderá en otra ciudad' }),
    L({ id: 'l7', firstName: 'Camila', lastName: 'Huerta', company: '', gender: 'Femenino', docType: 'DNI', docNumber: '73456712', score: 58, phone: '967555666', email: 'cami.h@correo.pe', source: 'TikTok', entryPoint: 'WhatsApp', interest: 'Carillas', status: 'Nuevo', sellerId: 's2', createdAt: d(-2), notes: '' }),
  ]
  const opportunities: Opportunity[] = [
    { id: 'o1', title: 'Rehabilitación oral superior', clientId: 'c1', pipelineId: 'pl1', stageId: 'st4', amount: 4800, sellerId: 's1', closeDate: d(10), status: 'Abierta', createdAt: d(-20) },
    { id: 'o2', title: 'Ortodoncia fase 2', clientId: 'c2', pipelineId: 'pl1', stageId: 'st5', amount: 3200, sellerId: 's2', closeDate: d(5), status: 'Abierta', createdAt: d(-15) },
    { id: 'o3', title: 'Endodoncia + corona 36', clientId: 'c4', pipelineId: 'pl1', stageId: 'st3', amount: 1100, sellerId: 's1', closeDate: d(14), status: 'Abierta', createdAt: d(-6) },
    { id: 'o4', title: 'Blanqueamiento', clientId: 'c2', pipelineId: 'pl1', stageId: 'st1', amount: 650, sellerId: 's2', closeDate: d(20), status: 'Abierta', createdAt: d(-2) },
    { id: 'o9', title: 'Carillas de porcelana', clientId: 'c1', pipelineId: 'pl1', stageId: 'st2', amount: 3600, sellerId: 's2', closeDate: d(18), status: 'Abierta', createdAt: d(-1) },
    { id: 'o5', title: 'Convenio salud bucal 2027', clientId: 'c3', pipelineId: 'pl2', stageId: 'st8', amount: 18000, sellerId: 's3', closeDate: d(25), status: 'Abierta', createdAt: d(-20) },
    { id: 'o6', title: 'Campaña escolar de prevención', clientId: 'c5', pipelineId: 'pl2', stageId: 'st7', amount: 7500, sellerId: 's2', closeDate: d(30), status: 'Abierta', createdAt: d(-7) },
    { id: 'o7', title: 'Profilaxis familiar', clientId: 'c4', pipelineId: 'pl1', stageId: 'st10', amount: 480, sellerId: 's1', closeDate: d(-2), status: 'Ganada', createdAt: d(-30) },
    { id: 'o8', title: 'Implante 46', clientId: 'c1', pipelineId: 'pl1', stageId: 'st4', amount: 2800, sellerId: 's1', closeDate: d(-5), status: 'Perdida', createdAt: d(-35) },
  ]
  const quotes: Quote[] = [
    { id: 'q1', number: 'COT-2026-0012', clientId: 'c1', opportunityId: 'o1', date: d(-7), validUntil: d(23), discount: 200, status: 'Enviada', sellerId: 's1', items: [
      { description: 'Corona de zirconio', qty: 4, price: 950 }, { description: 'Endodoncia', qty: 2, price: 450 }, { description: 'Restauración con resina', qty: 2, price: 150 },
    ] },
    { id: 'q2', number: 'COT-2026-0013', clientId: 'c2', opportunityId: 'o2', date: d(-4), validUntil: d(26), discount: 0, status: 'Aceptada', sellerId: 's2', items: [
      { description: 'Ortodoncia fase 2 (12 meses)', qty: 1, price: 3200 },
    ] },
    { id: 'q3', number: 'COT-2026-0014', clientId: 'c3', opportunityId: 'o5', date: d(-2), validUntil: d(28), discount: 1500, status: 'Borrador', sellerId: 's3', items: [
      { description: 'Evaluación y profilaxis por trabajador', qty: 120, price: 120 }, { description: 'Charla de prevención', qty: 3, price: 500 },
    ] },
  ]
  const contracts: Contract[] = [
    { id: 'k1', number: 'CTR-2026-004', clientId: 'c2', title: 'Ortodoncia fase 2', start: d(-3), end: d(362), amount: 3200, installments: 12, status: 'Vigente' },
    { id: 'k2', number: 'CTR-2026-002', clientId: 'c3', title: 'Convenio salud bucal 2026', start: d(-340), end: d(25), amount: 15000, installments: 12, status: 'Por vencer' },
    { id: 'k3', number: 'CTR-2025-019', clientId: 'c4', title: 'Plan familiar de prevención', start: d(-400), end: d(-35), amount: 1200, installments: 6, status: 'Finalizado' },
  ]
  const segments: Segment[] = [
    { id: 'g1', name: 'Pacientes sin control > 6 meses', description: 'Última cita hace más de 6 meses', rule: 'última_cita < hoy - 6 meses', size: 184 },
    { id: 'g2', name: 'Leads de ortodoncia', description: 'Leads con interés en ortodoncia', rule: 'interés contiene "ortodoncia"', size: 37 },
    { id: 'g3', name: 'Cumpleaños del mes', description: 'Pacientes que cumplen años este mes', rule: 'mes(nacimiento) = mes(hoy)', size: 42 },
    { id: 'g4', name: 'Empresas con convenio', description: 'Clientes tipo empresa con contrato vigente', rule: 'tipo = Empresa y contrato vigente', size: 2 },
  ]
  const templates: Template[] = [
    { id: 't1', name: 'Recordatorio de control', channel: 'WhatsApp', body: 'Hola {nombre}, han pasado 6 meses desde tu último control. ¿Agendamos tu cita? Responde a este mensaje.' },
    { id: 't2', name: 'Saludo de cumpleaños', channel: 'WhatsApp', body: '¡Feliz cumpleaños, {nombre}! Te regalamos una limpieza dental con 20% de descuento este mes.' },
    { id: 't3', name: 'Seguimiento de presupuesto', channel: 'Correo', body: 'Estimado(a) {nombre}: le recordamos que su presupuesto {numero} vence el {fecha}. Estamos para resolver sus dudas.' },
  ]
  const campaigns: Campaign[] = [
    { id: 'm1', name: 'Vuelve a tu control', channel: 'WhatsApp', segmentId: 'g1', start: d(-10), end: d(20), status: 'Activa', sent: 184, opened: 151, converted: 23, budget: 0 },
    { id: 'm2', name: 'Ortodoncia invisible – Instagram', channel: 'Redes', segmentId: 'g2', start: d(-30), end: d(-1), status: 'Finalizada', sent: 5200, opened: 640, converted: 14, budget: 900 },
    { id: 'm3', name: 'Cumpleaños de diciembre', channel: 'WhatsApp', segmentId: 'g3', start: d(3), end: d(33), status: 'Programada', sent: 0, opened: 0, converted: 0, budget: 0 },
  ]
  const tasks: Task[] = [
    { id: uid(), title: 'Llamar para confirmar presupuesto', type: 'Llamada', date: today, time: '09:30', relatedTo: 'Mario Gomez · COT-2026-0012', sellerId: 's1', done: false },
    { id: uid(), title: 'Enviar precios de implantes', type: 'WhatsApp', date: today, time: '11:00', relatedTo: 'Lead · Pedro Salinas', sellerId: 's1', done: true },
    { id: uid(), title: 'Reunión de convenio', type: 'Reunión', date: today, time: '15:00', relatedTo: 'Constructora Andina SAC', sellerId: 's3', done: false },
    { id: uid(), title: 'Primer contacto', type: 'WhatsApp', date: today, time: '16:30', relatedTo: 'Lead · Andrea Ríos', sellerId: 's2', done: false },
    { id: uid(), title: 'Seguimiento de evaluación', type: 'Seguimiento', date: d(-1), time: '10:00', relatedTo: 'Carlos Quispe', sellerId: 's1', done: false },
    { id: uid(), title: 'Enviar propuesta escolar', type: 'Correo', date: d(1), time: '10:00', relatedTo: 'Colegio San Marcos', sellerId: 's2', done: false },
  ]
  return { sellers, pipelines, clients, leads, opportunities, quotes, contracts, segments, templates, campaigns, tasks }
}

type Crm = ReturnType<typeof seed>
const KEY = 'dental-callalle:crm:v4'

export function useCrm() {
  const crm = useState<Crm>('crm', () => {
    if (import.meta.client) { try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) } catch {} }
    return seed()
  })
  if (import.meta.client && !(globalThis as any).__crmWatch) {
    (globalThis as any).__crmWatch = true
    watch(crm, v => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })
  }

  const seller = (id: string) => crm.value.sellers.find(s => s.id === id)?.name ?? '—'
  const client = (id: string) => crm.value.clients.find(c => c.id === id)
  const pipeline = (id: string) => crm.value.pipelines.find(p => p.id === id)
  const stage = (o: Opportunity) => pipeline(o.pipelineId)?.stages.find(s => s.id === o.stageId)

  function add<K extends keyof Crm>(key: K, item: any) {
    const it = { id: uid(), ...item }; (crm.value[key] as any[]).unshift(it); return it
  }
  function remove<K extends keyof Crm>(key: K, id: string) {
    (crm.value as any)[key] = (crm.value[key] as any[]).filter((x: any) => x.id !== id)
  }
  function nextNumber(prefix: string, list: { number: string }[]) {
    const year = new Date().getFullYear()
    const max = list.map(x => Number(x.number.split('-').pop())).reduce((a, b) => Math.max(a, b), 0)
    return `${prefix}-${year}-${String(max + 1).padStart(4, '0')}`
  }
  function convertLead(id: string) {
    const l = crm.value.leads.find(x => x.id === id); if (!l) return
    const c = add('clients', { name: l.company || l.name, type: l.company ? 'Empresa' : 'Persona', docType: l.docType || 'DNI', docNumber: l.docNumber, phone: l.phone, email: l.email, sellerId: l.sellerId, createdAt: todayIso(), tags: ['Desde lead'] })
    const pl = crm.value.pipelines[0]!
    add('opportunities', { title: l.interest || 'Nueva oportunidad', clientId: c.id, pipelineId: pl.id, stageId: (pl.stages.find(s => s.isDefault) ?? pl.stages[0]!).id, amount: 0, sellerId: pl.defaultOwnerId || l.sellerId, closeDate: todayIso(), status: 'Abierta', createdAt: todayIso(), leadId: l.id })
    l.status = 'Convertido'
    return c
  }
  function reset() { crm.value = seed() }

  return { crm, seller, client, pipeline, stage, add, remove, nextNumber, convertLead, uid, reset }
}
