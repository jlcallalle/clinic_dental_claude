// Almacenamiento de movimientos (gastos e ingresos).
// Con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env usa Supabase (tabla "movimientos"
// y bucket "comprobantes"). Sin credenciales guarda en .data/ para poder trabajar en local.
import { promises as fs } from 'node:fs'
import { join, extname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { supa, supaHeaders as headers, DATA_DIR } from './supabase'

export type Tipo = 'gasto' | 'ingreso'
export interface Movimiento {
  id: string; tipo: Tipo; monto: number; rubro: string; fecha: string; cuenta: string; detalle: string
  comprobante_path: string | null; comprobante_nombre: string | null; creado_en: string
}
export type NuevoMovimiento = Pick<Movimiento, 'tipo' | 'monto' | 'rubro' | 'fecha' | 'cuenta' | 'detalle'>
export interface Filtros { desde?: string; hasta?: string; tipo?: string; rubro?: string; q?: string }

export const RUBROS: Record<Tipo, string[]> = {
  gasto: ['Sueldos y honorarios', 'Alquiler', 'Servicios (luz, agua, internet)', 'Movilidad y viáticos', 'Materiales e insumos', 'Publicidad', 'Comisiones bancarias', 'Otros gastos'],
  ingreso: ['Ventas y servicios', 'Otros ingresos'],
}
export const CUENTAS = ['Caja (efectivo)', 'Cuenta bancaria', 'Yape / Plin', 'Tarjeta (POS)']
export const MAX_COMPROBANTE = 5 * 1024 * 1024
export const TIPOS_COMPROBANTE = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']

// ---------- Validación ----------
export function validar(body: any): NuevoMovimiento {
  const fail = (msg: string) => { throw createError({ statusCode: 400, statusMessage: msg }) }
  const tipo = body?.tipo
  if (tipo !== 'gasto' && tipo !== 'ingreso') fail('El tipo debe ser "gasto" o "ingreso".')
  const monto = Math.round(Number(body?.monto) * 100) / 100
  if (!Number.isFinite(monto) || monto <= 0) fail('El monto debe ser mayor que cero.')
  if (monto > 99_999_999) fail('El monto es demasiado alto.')
  const rubro = String(body?.rubro ?? '')
  if (!RUBROS[tipo as Tipo].includes(rubro)) fail('Elige un rubro válido.')
  const fecha = String(body?.fecha ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) fail('La fecha no es válida.')
  const cuenta = String(body?.cuenta ?? '')
  if (!CUENTAS.includes(cuenta)) fail('Elige una cuenta válida.')
  const detalle = String(body?.detalle ?? '').trim().slice(0, 300)
  return { tipo, monto, rubro, fecha, cuenta, detalle }
}


// ---------- Local (.data/finanzas.json) ----------
const DIR = DATA_DIR
const FILE = join(DIR, 'finanzas.json')
const FILES_DIR = join(DIR, 'comprobantes')
async function leer(): Promise<Movimiento[]> {
  try { return JSON.parse(await fs.readFile(FILE, 'utf8')) } catch { return [] }
}
async function escribir(list: Movimiento[]) {
  await fs.mkdir(DIR, { recursive: true })
  await fs.writeFile(FILE, JSON.stringify(list, null, 2))
}

// ---------- Operaciones ----------
export async function listar(f: Filtros): Promise<Movimiento[]> {
  const s = supa()
  if (s) {
    const p = new URLSearchParams({ select: '*', order: 'fecha.desc,creado_en.desc' })
    if (f.desde) p.append('fecha', `gte.${f.desde}`)
    if (f.hasta) p.append('fecha', `lte.${f.hasta}`)
    if (f.tipo) p.append('tipo', `eq.${f.tipo}`)
    if (f.rubro) p.append('rubro', `eq.${f.rubro}`)
    if (f.q) p.append('detalle', `ilike.*${f.q.replace(/[*,()]/g, '')}*`)
    return await $fetch<Movimiento[]>(`${s.url}/rest/v1/movimientos?${p}`, { headers: headers(s.key) })
  }
  const q = f.q?.toLowerCase()
  return (await leer())
    .filter(m => (!f.desde || m.fecha >= f.desde) && (!f.hasta || m.fecha <= f.hasta) && (!f.tipo || m.tipo === f.tipo) &&
      (!f.rubro || m.rubro === f.rubro) && (!q || m.detalle.toLowerCase().includes(q)))
    .sort((a, b) => (b.fecha + b.creado_en).localeCompare(a.fecha + a.creado_en))
}

export async function obtener(id: string): Promise<Movimiento> {
  const s = supa()
  const m = s
    ? (await $fetch<Movimiento[]>(`${s.url}/rest/v1/movimientos?id=eq.${encodeURIComponent(id)}&select=*`, { headers: headers(s.key) }))[0]
    : (await leer()).find(x => x.id === id)
  if (!m) throw createError({ statusCode: 404, statusMessage: 'Movimiento no encontrado.' })
  return m
}

export async function crear(data: NuevoMovimiento): Promise<Movimiento> {
  const s = supa()
  if (s) {
    const [m] = await $fetch<Movimiento[]>(`${s.url}/rest/v1/movimientos`, {
      method: 'POST', body: data, headers: headers(s.key, { Prefer: 'return=representation' }),
    })
    return m!
  }
  const m: Movimiento = { ...data, id: randomUUID(), comprobante_path: null, comprobante_nombre: null, creado_en: new Date().toISOString() }
  const list = await leer(); list.push(m); await escribir(list)
  return m
}

export async function actualizar(id: string, data: Partial<Movimiento>): Promise<Movimiento> {
  const s = supa()
  if (s) {
    const [m] = await $fetch<Movimiento[]>(`${s.url}/rest/v1/movimientos?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH', body: data, headers: headers(s.key, { Prefer: 'return=representation' }),
    })
    if (!m) throw createError({ statusCode: 404, statusMessage: 'Movimiento no encontrado.' })
    return m
  }
  const list = await leer()
  const i = list.findIndex(x => x.id === id)
  if (i < 0) throw createError({ statusCode: 404, statusMessage: 'Movimiento no encontrado.' })
  list[i] = { ...list[i]!, ...data, id }
  await escribir(list)
  return list[i]!
}

export async function eliminar(id: string) {
  const m = await obtener(id)
  if (m.comprobante_path) await borrarArchivo(m.comprobante_path).catch(() => {})
  const s = supa()
  if (s) await $fetch(`${s.url}/rest/v1/movimientos?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: headers(s.key) })
  else await escribir((await leer()).filter(x => x.id !== id))
}

// ---------- Comprobantes ----------
export async function guardarArchivo(id: string, nombre: string, tipo: string, data: Buffer): Promise<string> {
  const ext = (extname(nombre) || '').toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 6)
  const path = `${id}/${randomUUID()}${ext}`
  const s = supa()
  if (s) {
    await $fetch(`${s.url}/storage/v1/object/comprobantes/${path}`, {
      method: 'POST', body: data, headers: headers(s.key, { 'Content-Type': tipo, 'x-upsert': 'true' }),
    })
  } else {
    await fs.mkdir(join(FILES_DIR, id), { recursive: true })
    await fs.writeFile(join(FILES_DIR, path), data)
  }
  return path
}

export async function borrarArchivo(path: string) {
  const s = supa()
  if (s) await $fetch(`${s.url}/storage/v1/object/comprobantes/${path}`, { method: 'DELETE', headers: headers(s.key) })
  else await fs.rm(join(FILES_DIR, path), { force: true })
}

/** Devuelve una URL firmada (Supabase) o el contenido del archivo (local). */
export async function leerArchivo(path: string): Promise<{ url: string } | { data: Buffer }> {
  const s = supa()
  if (s) {
    const r = await $fetch<{ signedURL: string }>(`${s.url}/storage/v1/object/sign/comprobantes/${path}`, {
      method: 'POST', body: { expiresIn: 300 }, headers: headers(s.key),
    })
    return { url: `${s.url}/storage/v1${r.signedURL}` }
  }
  return { data: await fs.readFile(join(FILES_DIR, path)) }
}
