// Configuración de la compañía (una sola fila). Supabase: tabla "empresa_config" (id = 1) y bucket "empresa".
// Sin credenciales: .data/empresa.json y .data/empresa/.
import { promises as fs } from 'node:fs'
import { join, extname } from 'node:path'
import { supa, supaHeaders, DATA_DIR } from './supabase'

export interface Empresa {
  tipo_persona: 'Natural' | 'Jurídica'
  tipo_documento: 'RUC' | 'DNI' | 'CE'
  numero_documento: string; nombre_legal: string; nombre_comercial: string
  correo: string; telefono: string; direccion: string
  logo_path: string | null
  zona_horaria: string
  modo_atencion: 'completa' | 'breve'
  actualizado_en: string | null
}

export const DEFAULTS: Empresa = {
  tipo_persona: 'Jurídica', tipo_documento: 'RUC', numero_documento: '', nombre_legal: '', nombre_comercial: '',
  correo: '', telefono: '', direccion: '', logo_path: null, zona_horaria: 'America/Lima', modo_atencion: 'breve', actualizado_en: null,
}
export const LOGO_TIPOS: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/svg+xml': '.svg' }
export const LOGO_MAX = 10 * 1024 * 1024

const fail = (msg: string): never => { throw createError({ statusCode: 400, statusMessage: msg }) }
const txt = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

// ---------- Validación por sección ----------
export function validarDatos(b: any): Partial<Empresa> {
  const tipo_persona = b?.tipo_persona
  if (tipo_persona !== 'Natural' && tipo_persona !== 'Jurídica') fail('Elige el tipo de persona.')
  const tipo_documento = b?.tipo_documento
  if (!['RUC', 'DNI', 'CE'].includes(tipo_documento)) fail('Elige el tipo de documento.')
  if (tipo_persona === 'Jurídica' && tipo_documento !== 'RUC') fail('Una persona jurídica se identifica con RUC.')
  const numero_documento = txt(b?.numero_documento, 20)
  if (tipo_documento === 'RUC' && !/^(10|15|17|20)\d{9}$/.test(numero_documento)) fail('El RUC debe tener 11 dígitos y empezar con 10, 15, 17 o 20.')
  if (tipo_documento === 'DNI' && !/^\d{8}$/.test(numero_documento)) fail('El DNI debe tener 8 dígitos.')
  if (tipo_documento === 'CE' && !/^[A-Za-z0-9]{6,12}$/.test(numero_documento)) fail('El carné de extranjería debe tener de 6 a 12 caracteres.')
  const nombre_legal = txt(b?.nombre_legal, 150)
  if (!nombre_legal) fail('El nombre legal es obligatorio.')
  const correo = txt(b?.correo, 120)
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) fail('El correo no es válido.')
  const telefono = txt(b?.telefono, 20)
  if (telefono && !/^[+\d\s()-]{6,20}$/.test(telefono)) fail('El teléfono no es válido.')
  return {
    tipo_persona, tipo_documento, numero_documento, nombre_legal,
    nombre_comercial: txt(b?.nombre_comercial, 150), correo, telefono, direccion: txt(b?.direccion, 200),
  }
}
export function validarZona(b: any): Partial<Empresa> {
  const z = txt(b?.zona_horaria, 60)
  if (!Intl.supportedValuesOf('timeZone').includes(z)) fail('Elige una zona horaria válida.')
  return { zona_horaria: z }
}
export function validarModo(b: any): Partial<Empresa> {
  if (b?.modo_atencion !== 'completa' && b?.modo_atencion !== 'breve') fail('Elige un modo de atención.')
  return { modo_atencion: b.modo_atencion }
}

// ---------- Lectura y guardado ----------
const FILE = join(DATA_DIR, 'empresa.json')
const LOGO_DIR = join(DATA_DIR, 'empresa')

export async function leerEmpresa(): Promise<Empresa> {
  const s = supa()
  if (s) {
    const rows = await $fetch<Empresa[]>(`${s.url}/rest/v1/empresa_config?id=eq.1&select=*`, { headers: supaHeaders(s.key) })
    const { id, ...row } = (rows[0] ?? {}) as any
    return { ...DEFAULTS, ...row }
  }
  try { return { ...DEFAULTS, ...JSON.parse(await fs.readFile(FILE, 'utf8')) } } catch { return { ...DEFAULTS } }
}

export async function guardarEmpresa(cambios: Partial<Empresa>): Promise<Empresa> {
  const data = { ...cambios, actualizado_en: new Date().toISOString() }
  const s = supa()
  if (s) {
    await $fetch(`${s.url}/rest/v1/empresa_config?on_conflict=id`, {
      method: 'POST', body: { id: 1, ...data },
      headers: supaHeaders(s.key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    })
    return await leerEmpresa()
  }
  const actual = await leerEmpresa()
  const nuevo = { ...actual, ...data }
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(FILE, JSON.stringify(nuevo, null, 2))
  return nuevo
}

// ---------- Logo ----------
export async function guardarLogo(tipo: string, data: Buffer): Promise<Empresa> {
  const ext = LOGO_TIPOS[tipo]!
  if (ext === '.svg' && /<script|on\w+\s*=|javascript:/i.test(data.toString('utf8'))) fail('El SVG contiene código no permitido.')
  const path = `logo-${Date.now()}${ext}`
  const s = supa()
  if (s) {
    await $fetch(`${s.url}/storage/v1/object/empresa/${path}`, {
      method: 'POST', body: data, headers: supaHeaders(s.key, { 'Content-Type': tipo, 'x-upsert': 'true' }),
    })
  } else {
    await fs.mkdir(LOGO_DIR, { recursive: true })
    await fs.writeFile(join(LOGO_DIR, path), data)
  }
  const anterior = (await leerEmpresa()).logo_path
  const emp = await guardarEmpresa({ logo_path: path })
  if (anterior) await borrarLogoArchivo(anterior).catch(() => {})
  return emp
}

export async function borrarLogoArchivo(path: string) {
  const s = supa()
  if (s) await $fetch(`${s.url}/storage/v1/object/empresa/${path}`, { method: 'DELETE', headers: supaHeaders(s.key) })
  else await fs.rm(join(LOGO_DIR, path), { force: true })
}

export async function leerLogo(path: string): Promise<{ url: string } | { data: Buffer; tipo: string }> {
  const s = supa()
  if (s) {
    const r = await $fetch<{ signedURL: string }>(`${s.url}/storage/v1/object/sign/empresa/${path}`, {
      method: 'POST', body: { expiresIn: 3600 }, headers: supaHeaders(s.key),
    })
    return { url: `${s.url}/storage/v1${r.signedURL}` }
  }
  const tipo = Object.entries(LOGO_TIPOS).find(([, e]) => e === extname(path))?.[0] ?? 'application/octet-stream'
  return { data: await fs.readFile(join(LOGO_DIR, path)), tipo }
}
