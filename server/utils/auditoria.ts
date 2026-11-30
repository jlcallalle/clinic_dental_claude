// Auditoría: registro de solo lectura de creaciones, ediciones y eliminaciones.
// Supabase: tabla "auditoria". Sin credenciales: .data/auditoria.jsonl (una línea por evento, solo se agrega).
// Nunca guarda contraseñas, hashes ni tokens.
import type { H3Event } from 'h3'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { supa, supaHeaders, DATA_DIR } from './supabase'

export type Accion = 'creacion' | 'edicion' | 'eliminacion'
export interface Evento {
  id: string; fecha: string; accion: Accion; entidad: string; entidad_id: string
  usuario: string; origen: string; ip: string; agente: string
  antes: Record<string, unknown> | null; despues: Record<string, unknown> | null
}
export interface FiltrosAuditoria { accion?: string; entidad?: string; entidad_id?: string; usuario?: string; ip?: string; pagina: number; porPagina: number }

const SENSIBLE = /pass|hash|token|secret|clave|key/i
/** Quita datos sensibles y limita el tamaño de lo que se guarda. */
function limpiar(v: unknown, prof = 0): any {
  if (v === null || v === undefined) return null
  if (prof > 4) return '…'
  if (Array.isArray(v)) return v.slice(0, 50).map(x => limpiar(x, prof + 1))
  if (typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = SENSIBLE.test(k) ? '[oculto]' : limpiar(x, prof + 1)
    return out
  }
  if (typeof v === 'string') return v.length > 500 ? `${v.slice(0, 500)}…` : v
  return v
}

const FILE = join(DATA_DIR, 'auditoria.jsonl')

/**
 * Registra un evento. Si la auditoría falla, la operación principal NO se revierte:
 * se informa en la consola del servidor.
 */
export async function auditar(event: H3Event, e: { accion: Accion; entidad: string; entidad_id?: string; antes?: unknown; despues?: unknown }) {
  try {
    const ev: Evento = {
      id: randomUUID(),
      fecha: new Date().toISOString(),
      accion: e.accion,
      entidad: e.entidad,
      entidad_id: String(e.entidad_id ?? ''),
      // Aún no hay inicio de sesión: cuando exista, aquí irá el usuario autenticado.
      usuario: (event.context as any).usuario?.nombre ?? 'Sin sesión',
      origen: 'Cambio de datos',
      ip: getRequestIP(event, { xForwardedFor: true }) ?? '',
      agente: (getRequestHeader(event, 'user-agent') ?? '').slice(0, 200),
      antes: limpiar(e.antes),
      despues: limpiar(e.despues),
    }
    const s = supa()
    if (s) {
      await $fetch(`${s.url}/rest/v1/auditoria`, { method: 'POST', body: ev, headers: supaHeaders(s.key, { Prefer: 'return=minimal' }) })
    } else {
      await fs.mkdir(DATA_DIR, { recursive: true })
      await fs.appendFile(FILE, JSON.stringify(ev) + '\n')
    }
  } catch (err) {
    console.error('[auditoria] No se pudo registrar el evento:', err)
  }
}

export async function listarAuditoria(f: FiltrosAuditoria): Promise<{ total: number; items: Evento[] }> {
  const desde = f.pagina * f.porPagina
  const s = supa()
  if (s) {
    const p = new URLSearchParams({ select: '*', order: 'fecha.desc' })
    const like = (v: string) => `ilike.*${v.replace(/[*,()]/g, '')}*`
    if (f.accion) p.append('accion', `eq.${f.accion}`)
    if (f.entidad) p.append('entidad', like(f.entidad))
    if (f.entidad_id) p.append('entidad_id', like(f.entidad_id))
    if (f.usuario) p.append('usuario', like(f.usuario))
    if (f.ip) p.append('ip', like(f.ip))
    const res = await $fetch.raw<Evento[]>(`${s.url}/rest/v1/auditoria?${p}`, {
      headers: supaHeaders(s.key, { Prefer: 'count=exact', Range: `${desde}-${desde + f.porPagina - 1}` }),
    })
    const total = Number(res.headers.get('content-range')?.split('/')[1] ?? 0)
    return { total, items: res._data ?? [] }
  }
  let lineas: string[] = []
  try { lineas = (await fs.readFile(FILE, 'utf8')).split('\n').filter(Boolean) } catch {}
  const has = (v: string, q?: string) => !q || v.toLowerCase().includes(q.toLowerCase())
  const todos = lineas.map(l => { try { return JSON.parse(l) as Evento } catch { return null } })
    .filter((x): x is Evento => !!x)
    .filter(x => (!f.accion || x.accion === f.accion) && has(x.entidad, f.entidad) && has(x.entidad_id, f.entidad_id) && has(x.usuario, f.usuario) && has(x.ip, f.ip))
    .reverse()
  return { total: todos.length, items: todos.slice(desde, desde + f.porPagina) }
}

/** Registra solo los campos de la empresa que cambiaron. */
export async function auditarEmpresa(event: H3Event, antes: Record<string, any>, despues: Record<string, any>, campos: string[]) {
  const cambiados = campos.filter(k => JSON.stringify(antes[k]) !== JSON.stringify(despues[k]))
  if (!cambiados.length) return
  await auditar(event, { accion: 'edicion', entidad: 'Empresa', entidad_id: '1',
    antes: Object.fromEntries(cambiados.map(k => [k, antes[k]])), despues: Object.fromEntries(cambiados.map(k => [k, despues[k]])) })
}
