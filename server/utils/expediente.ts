// Expediente del paciente: documentos generados desde plantillas y adjuntos (informes, resultados, imágenes).
// Supabase: tablas "documentos_paciente" y "adjuntos_paciente", bucket privado "expedientes".
// Sin credenciales: .data/expediente.json y .data/expedientes/.
// Los adjuntos nunca se borran: se retiran con motivo.
import { promises as fs } from 'node:fs'
import { join, extname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { supa, supaHeaders, DATA_DIR } from './supabase'
import { leerEmpresa } from './empresa'

export interface Documento {
  id: string; paciente_id: string; plantilla: string; titulo: string; contenido: string; creado_en: string
}
export interface Adjunto {
  id: string; paciente_id: string; nombre: string; tipo: string; tamano: number; descripcion: string
  path: string; creado_en: string; retirado_en: string | null; motivo_retiro: string | null
}

const fail = (status: number, msg: string): never => { throw createError({ statusCode: status, statusMessage: msg }) }
export function validarPacienteId(id: unknown): string {
  const s = String(id ?? '')
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(s)) fail(400, 'Paciente no válido.')
  return s
}
const txt = (v: unknown, max: number) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max)

// ---------- Plantillas básicas (hasta que exista Plantillas de documentos) ----------
export const PLANTILLAS = {
  consentimiento: {
    nombre: 'Consentimiento informado',
    campos: [{ id: 'procedimiento', label: 'Procedimiento', requerido: true }, { id: 'riesgos', label: 'Riesgos explicados', requerido: false }],
    texto: `CONSENTIMIENTO INFORMADO

{{clinica}}
Fecha: {{fecha}}

Yo, {{paciente}}, identificado(a) con {{documento}}, historia clínica {{hc}}, de {{edad}}, declaro que he sido informado(a) de forma clara sobre el procedimiento: {{procedimiento}}.

Riesgos y alternativas explicados: {{riesgos}}

Entiendo la información recibida, he podido hacer preguntas y autorizo la realización del procedimiento. Sé que puedo retirar este consentimiento en cualquier momento antes de su realización.


_____________________________          _____________________________
Firma del paciente                     Firma del profesional
{{paciente}}`,
  },
  constancia: {
    nombre: 'Constancia de atención',
    campos: [{ id: 'motivo', label: 'Motivo de la atención', requerido: true }, { id: 'reposo', label: 'Indicaciones o días de reposo', requerido: false }],
    texto: `CONSTANCIA DE ATENCIÓN

{{clinica}}

Se deja constancia de que {{paciente}}, identificado(a) con {{documento}}, historia clínica {{hc}}, fue atendido(a) en nuestro establecimiento el día {{fecha}}.

Motivo de la atención: {{motivo}}
Indicaciones: {{reposo}}

Se expide la presente a solicitud del interesado para los fines que estime convenientes.


_____________________________
Firma y sello del profesional`,
  },
  receta: {
    nombre: 'Receta',
    campos: [{ id: 'medicamentos', label: 'Medicamentos (uno por línea)', requerido: true, multilinea: true }, { id: 'indicaciones', label: 'Indicaciones', requerido: false, multilinea: true }],
    texto: `RECETA

{{clinica}}
Fecha: {{fecha}}

Paciente: {{paciente}}
Documento: {{documento}}   ·   HC: {{hc}}   ·   Edad: {{edad}}
Alergias: {{alergias}}

Rp.
{{medicamentos}}

Indicaciones:
{{indicaciones}}


_____________________________
Firma y sello del profesional`,
  },
} as const
export type PlantillaId = keyof typeof PLANTILLAS

function edad(nac: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nac)) return 'edad no registrada'
  const b = new Date(nac), n = new Date()
  const a = n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0)
  return `${a} años`
}

/** Rellena la plantilla con los datos del paciente y los campos del formulario. */
export async function renderizar(plantilla: string, body: any): Promise<{ titulo: string; contenido: string }> {
  const p = PLANTILLAS[plantilla as PlantillaId]
  if (!p) fail(400, 'Plantilla no válida.')
  const pac = body?.paciente ?? {}
  const nombre = txt(`${pac.firstName ?? ''} ${pac.lastName ?? ''}`, 150)
  if (!nombre) fail(400, 'Faltan los datos del paciente.')
  const campos: Record<string, string> = {}
  for (const c of p!.campos) {
    campos[c.id] = txt(body?.campos?.[c.id], 2000)
    if (c.requerido && !campos[c.id]) fail(400, `Completa «${c.label}».`)
  }
  const emp = await leerEmpresa().catch(() => null)
  const valores: Record<string, string> = {
    clinica: emp?.nombre_comercial || emp?.nombre_legal || 'Dental Callalle',
    fecha: new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }),
    paciente: nombre,
    documento: `${txt(pac.docType, 12)} ${txt(pac.docNumber, 20)}`.trim() || 'documento no registrado',
    hc: txt(pac.hc, 30) || '—',
    edad: edad(txt(pac.birthDate, 10)),
    alergias: txt(pac.allergies, 200) || 'ninguna registrada',
    ...Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, v || '—'])),
  }
  return { titulo: p!.nombre, contenido: p!.texto.replace(/\{\{(\w+)\}\}/g, (_, k: string) => valores[k] ?? '') }
}

// ---------- Almacenamiento ----------
const FILE = join(DATA_DIR, 'expediente.json')
const FILES_DIR = join(DATA_DIR, 'expedientes')
type Local = { documentos: Documento[]; adjuntos: Adjunto[] }
async function leer(): Promise<Local> {
  try { return { documentos: [], adjuntos: [], ...JSON.parse(await fs.readFile(FILE, 'utf8')) } } catch { return { documentos: [], adjuntos: [] } }
}
async function escribir(d: Local) { await fs.mkdir(DATA_DIR, { recursive: true }); await fs.writeFile(FILE, JSON.stringify(d, null, 2)) }

export async function listarDocumentos(paciente_id: string): Promise<Documento[]> {
  const s = supa()
  if (s) return await $fetch<Documento[]>(`${s.url}/rest/v1/documentos_paciente?paciente_id=eq.${encodeURIComponent(paciente_id)}&select=*&order=creado_en.desc`, { headers: supaHeaders(s.key) })
  return (await leer()).documentos.filter(d => d.paciente_id === paciente_id).sort((a, b) => b.creado_en.localeCompare(a.creado_en))
}

export async function crearDocumento(paciente_id: string, plantilla: string, data: { titulo: string; contenido: string }): Promise<Documento> {
  const nuevo = { paciente_id, plantilla, ...data }
  const s = supa()
  if (s) {
    const [d] = await $fetch<Documento[]>(`${s.url}/rest/v1/documentos_paciente`, { method: 'POST', body: nuevo, headers: supaHeaders(s.key, { Prefer: 'return=representation' }) })
    return d!
  }
  const all = await leer()
  const d: Documento = { ...nuevo, id: randomUUID(), creado_en: new Date().toISOString() }
  all.documentos.push(d); await escribir(all)
  return d
}

export const ADJ_TIPOS: Record<string, string> = {
  'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/dicom': '.dcm', 'application/dicom': '.dcm',
}
export const ADJ_MAX = 15 * 1024 * 1024

export async function listarAdjuntos(paciente_id: string): Promise<Adjunto[]> {
  const s = supa()
  if (s) return await $fetch<Adjunto[]>(`${s.url}/rest/v1/adjuntos_paciente?paciente_id=eq.${encodeURIComponent(paciente_id)}&select=*&order=creado_en.desc`, { headers: supaHeaders(s.key) })
  return (await leer()).adjuntos.filter(a => a.paciente_id === paciente_id).sort((a, b) => b.creado_en.localeCompare(a.creado_en))
}

export async function obtenerAdjunto(paciente_id: string, id: string): Promise<Adjunto> {
  const a = (await listarAdjuntos(paciente_id)).find(x => x.id === id)
  if (!a) fail(404, 'Adjunto no encontrado.')
  return a!
}

export async function subirAdjunto(paciente_id: string, archivo: { filename: string; type: string; data: Buffer }, descripcion: string): Promise<Adjunto> {
  const ext = ADJ_TIPOS[archivo.type] ?? (extname(archivo.filename).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 6))
  const path = `${paciente_id}/${randomUUID()}${ext}`
  const s = supa()
  if (s) {
    await $fetch(`${s.url}/storage/v1/object/expedientes/${path}`, { method: 'POST', body: archivo.data, headers: supaHeaders(s.key, { 'Content-Type': archivo.type }) })
  } else {
    await fs.mkdir(join(FILES_DIR, paciente_id), { recursive: true })
    await fs.writeFile(join(FILES_DIR, path), archivo.data)
  }
  const nuevo = { paciente_id, nombre: archivo.filename.slice(0, 150), tipo: archivo.type, tamano: archivo.data.length, descripcion: txt(descripcion, 200), path, retirado_en: null, motivo_retiro: null }
  if (s) {
    const [a] = await $fetch<Adjunto[]>(`${s.url}/rest/v1/adjuntos_paciente`, { method: 'POST', body: nuevo, headers: supaHeaders(s.key, { Prefer: 'return=representation' }) })
    return a!
  }
  const all = await leer()
  const a: Adjunto = { ...nuevo, id: randomUUID(), creado_en: new Date().toISOString() }
  all.adjuntos.push(a); await escribir(all)
  return a
}

/** Retira un adjunto (deja de mostrarse como vigente) sin borrar el archivo. */
export async function retirarAdjunto(paciente_id: string, id: string, motivo: unknown): Promise<{ antes: Adjunto; despues: Adjunto }> {
  const m = txt(motivo, 300)
  if (m.length < 5) fail(400, 'Indica el motivo del retiro (al menos 5 caracteres).')
  const antes = await obtenerAdjunto(paciente_id, id)
  if (antes.retirado_en) fail(409, 'Este adjunto ya fue retirado.')
  const cambios = { retirado_en: new Date().toISOString(), motivo_retiro: m }
  const s = supa()
  if (s) await $fetch(`${s.url}/rest/v1/adjuntos_paciente?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: cambios, headers: supaHeaders(s.key) })
  else {
    const all = await leer()
    const i = all.adjuntos.findIndex(a => a.id === id)
    all.adjuntos[i] = { ...all.adjuntos[i]!, ...cambios }
    await escribir(all)
  }
  return { antes, despues: { ...antes, ...cambios } }
}

export async function leerArchivoAdjunto(path: string): Promise<{ url: string } | { data: Buffer }> {
  const s = supa()
  if (s) {
    const r = await $fetch<{ signedURL: string }>(`${s.url}/storage/v1/object/sign/expedientes/${path}`, { method: 'POST', body: { expiresIn: 300 }, headers: supaHeaders(s.key) })
    return { url: `${s.url}/storage/v1${r.signedURL}` }
  }
  return { data: await fs.readFile(join(FILES_DIR, path)) }
}
