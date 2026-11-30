// Equipo y acceso: usuarios (cuentas) y miembros de la compañía.
// Supabase: tablas "usuarios" y "miembros". Sin credenciales: .data/equipo.json.
// El primer miembro que se agrega queda como Propietario.
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { randomUUID, scrypt, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { supa, supaHeaders, DATA_DIR } from './supabase'
import { ALCANCES, TODAS } from './permisos'

export const ROLES = ['propietario', 'administrador', 'odontologo', 'recepcion', 'contabilidad', 'miembro'] as const
export type Rol = typeof ROLES[number]
export const ROLES_ASIGNABLES: Rol[] = ['administrador', 'odontologo', 'recepcion', 'contabilidad', 'miembro']
export const MODULOS = ['inicio', 'clinica', 'agenda', 'comercial', 'finanzas', 'maestros', 'configuracion'] as const
export type Modulo = typeof MODULOS[number]
export const PERMISOS_POR_ROL: Record<Rol, Modulo[]> = {
  propietario: [...MODULOS],
  administrador: [...MODULOS],
  odontologo: ['inicio', 'clinica', 'agenda'],
  recepcion: ['inicio', 'clinica', 'agenda', 'comercial'],
  contabilidad: ['inicio', 'finanzas', 'maestros'],
  miembro: ['inicio', 'agenda'],
}

export interface Usuario { id: string; nombre: string; apellido: string; correo: string; telefono: string; creado_en: string }
type UsuarioGuardado = Usuario & { password_hash?: string }
// Columnas públicas: el hash de la contraseña nunca sale del servidor.
const USER_COLS = 'id,nombre,apellido,correo,telefono,creado_en'
const publico = ({ password_hash, ...u }: UsuarioGuardado): Usuario => ({ apellido: '', telefono: '', ...u })

// ---------- Contraseñas (scrypt con sal aleatoria) ----------
const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16)
  const hash = await scryptAsync(pw, salt, 64)
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`
}
export async function verificarPassword(pw: string, guardado: string): Promise<boolean> {
  const [alg, salt, hash] = guardado.split('$')
  if (alg !== 'scrypt' || !salt || !hash) return false
  const calc = await scryptAsync(pw, Buffer.from(salt, 'base64'), 64)
  const esperado = Buffer.from(hash, 'base64')
  return calc.length === esperado.length && timingSafeEqual(calc, esperado)
}
export const PAISES: Record<string, { nombre: string; digitos: [number, number] }> = {
  '+51': { nombre: 'Perú', digitos: [9, 9] }, '+56': { nombre: 'Chile', digitos: [9, 9] }, '+57': { nombre: 'Colombia', digitos: [10, 10] },
  '+52': { nombre: 'México', digitos: [10, 10] }, '+54': { nombre: 'Argentina', digitos: [10, 11] }, '+593': { nombre: 'Ecuador', digitos: [9, 9] },
  '+591': { nombre: 'Bolivia', digitos: [8, 8] }, '+1': { nombre: 'Estados Unidos', digitos: [10, 10] }, '+34': { nombre: 'España', digitos: [9, 9] },
}
export interface Miembro {
  id: string; usuario_id: string; rol: Rol; predeterminada: boolean; vendedor: boolean
  permisos: Modulo[] | null // null = los del rol
  rol_id?: string | null // rol personalizado: si existe, reemplaza al rol base
  creado_en: string
}
export type MiembroConUsuario = Miembro & { usuario: Usuario }
export interface RolPersonalizado {
  id: string; nombre: string; descripcion: string; alcance: keyof typeof ALCANCES; capacidades: string[]; creado_en: string
}

const fail = (status: number, msg: string): never => { throw createError({ statusCode: status, statusMessage: msg }) }
const correoOk = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)

// ---------- Local ----------
const FILE = join(DATA_DIR, 'equipo.json')
type Local = { usuarios: UsuarioGuardado[]; miembros: Miembro[]; roles: RolPersonalizado[] }
async function leer(): Promise<Local> {
  try { return { roles: [], ...JSON.parse(await fs.readFile(FILE, 'utf8')) } } catch { return { usuarios: [], miembros: [], roles: [] } }
}
async function escribir(d: Local) { await fs.mkdir(DATA_DIR, { recursive: true }); await fs.writeFile(FILE, JSON.stringify(d, null, 2)) }

// ---------- Usuarios ----------
export async function buscarUsuarios(texto: string): Promise<Usuario[]> {
  const q = texto.trim().toLowerCase().slice(0, 80)
  if (q.length < 2) return []
  const s = supa()
  const miembros = new Set((await listarMiembros()).map(m => m.usuario_id))
  let list: Usuario[]
  if (s) {
    const p = new URLSearchParams({ select: USER_COLS, correo: `ilike.*${q.replace(/[*,()]/g, '')}*`, order: 'correo.asc', limit: '10' })
    list = await $fetch<Usuario[]>(`${s.url}/rest/v1/usuarios?${p}`, { headers: supaHeaders(s.key) })
  } else {
    list = (await leer()).usuarios.filter(u => u.correo.includes(q)).sort((a, b) => a.correo.localeCompare(b.correo)).slice(0, 10).map(publico)
  }
  return list.filter(u => !miembros.has(u.id))
}

async function crearUsuario(body: any): Promise<Usuario> {
  const nombre = String(body?.nombre ?? '').trim().slice(0, 80)
  const apellido = String(body?.apellido ?? '').trim().slice(0, 80)
  const correo = String(body?.correo ?? '').trim().toLowerCase().slice(0, 120)
  const password = String(body?.password ?? '')
  if (!nombre) fail(400, 'El nombre es obligatorio.')
  if (!correoOk(correo)) fail(400, 'El correo no es válido.')
  if (password.length < 8) fail(400, 'La contraseña debe tener al menos 8 caracteres.')
  if (password.length > 72) fail(400, 'La contraseña no puede tener más de 72 caracteres.')
  let telefono = ''
  const numero = String(body?.telefono ?? '').replace(/\D/g, '')
  if (numero) {
    const codigo = String(body?.codigo_pais ?? '+51')
    const pais = PAISES[codigo]
    if (!pais) fail(400, 'Elige un país válido para el teléfono.')
    if (numero.length < pais!.digitos[0] || numero.length > pais!.digitos[1]) fail(400, `El teléfono de ${pais!.nombre} debe tener ${pais!.digitos[0]} dígitos.`)
    telefono = `${codigo} ${numero}`
  }
  const password_hash = await hashPassword(password)
  const s = supa()
  if (s) {
    const existe = await $fetch<{ id: string }[]>(`${s.url}/rest/v1/usuarios?correo=eq.${encodeURIComponent(correo)}&select=id`, { headers: supaHeaders(s.key) })
    if (existe.length) fail(409, 'Ya existe una cuenta con ese correo. Búscala en «Agregar miembro».')
    const [u] = await $fetch<Usuario[]>(`${s.url}/rest/v1/usuarios?select=${USER_COLS}`, {
      method: 'POST', body: { nombre, apellido, correo, telefono, password_hash }, headers: supaHeaders(s.key, { Prefer: 'return=representation' }),
    })
    return u!
  }
  const d = await leer()
  if (d.usuarios.some(u => u.correo === correo)) fail(409, 'Ya existe una cuenta con ese correo. Búscala en «Agregar miembro».')
  const u: UsuarioGuardado = { id: randomUUID(), nombre, apellido, correo, telefono, password_hash, creado_en: new Date().toISOString() }
  d.usuarios.push(u); await escribir(d)
  return publico(u)
}

async function borrarUsuario(id: string) {
  const s = supa()
  if (s) await $fetch(`${s.url}/rest/v1/usuarios?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: supaHeaders(s.key) })
  else { const d = await leer(); d.usuarios = d.usuarios.filter(u => u.id !== id); await escribir(d) }
}

/** Crea la cuenta y la deja como miembro de la compañía. Si falla el alta como miembro, se deshace la cuenta. */
export async function crearCuenta(body: any): Promise<MiembroConUsuario> {
  const usuario = await crearUsuario(body)
  try {
    return await agregarMiembro({ usuario_id: usuario.id, rol: body?.rol, rol_id: body?.rol_id, predeterminada: body?.predeterminada })
  } catch (e) {
    await borrarUsuario(usuario.id).catch(() => {})
    throw e
  }
}

// ---------- Miembros ----------
export async function listarMiembros(): Promise<MiembroConUsuario[]> {
  const s = supa()
  const orden = (a: MiembroConUsuario, b: MiembroConUsuario) =>
    (a.rol === 'propietario' ? -1 : b.rol === 'propietario' ? 1 : 0) || a.creado_en.localeCompare(b.creado_en)
  if (s) {
    const list = await $fetch<MiembroConUsuario[]>(`${s.url}/rest/v1/miembros?select=*,usuario:usuarios(${USER_COLS})`, { headers: supaHeaders(s.key) })
    return list.sort(orden)
  }
  const d = await leer()
  return d.miembros.flatMap((m) => {
    const u = d.usuarios.find(x => x.id === m.usuario_id)
    return u ? [{ ...m, usuario: publico(u) }] : []
  }).sort(orden)
}

export async function obtenerMiembro(id: string): Promise<MiembroConUsuario> {
  const m = (await listarMiembros()).find(x => x.id === id)
  if (!m) fail(404, 'Miembro no encontrado.')
  return m!
}

export async function agregarMiembro(body: any): Promise<MiembroConUsuario> {
  const usuario_id = String(body?.usuario_id ?? '')
  const actuales = await listarMiembros()
  if (actuales.some(m => m.usuario_id === usuario_id)) fail(409, 'Ese usuario ya es miembro de la compañía.')
  const s = supa()
  const usuario = s
    ? (await $fetch<Usuario[]>(`${s.url}/rest/v1/usuarios?id=eq.${encodeURIComponent(usuario_id)}&select=${USER_COLS}`, { headers: supaHeaders(s.key) }))[0]
    : await leer().then((d) => { const u = d.usuarios.find(x => x.id === usuario_id); return u ? publico(u) : undefined })
  if (!usuario) fail(404, 'Usuario no encontrado.')
  // El primer miembro es el propietario.
  const primero = actuales.length === 0
  const rol: Rol = primero ? 'propietario' : (ROLES_ASIGNABLES.includes(body?.rol) ? body.rol : 'miembro')
  const rol_id = primero ? null : await validarRolId(body?.rol_id)
  const nuevo = { usuario_id, rol, rol_id, predeterminada: !!body?.predeterminada, vendedor: false, permisos: null }
  if (s) {
    const [m] = await $fetch<Miembro[]>(`${s.url}/rest/v1/miembros`, {
      method: 'POST', body: nuevo, headers: supaHeaders(s.key, { Prefer: 'return=representation' }),
    })
    return { ...m!, usuario: usuario! }
  }
  const d = await leer()
  const m: Miembro = { ...nuevo, id: randomUUID(), creado_en: new Date().toISOString() }
  d.miembros.push(m); await escribir(d)
  return { ...m, usuario: usuario! }
}

export async function actualizarMiembro(id: string, body: any): Promise<MiembroConUsuario> {
  const actual = await obtenerMiembro(id)
  const cambios: Partial<Miembro> = {}
  if (body?.rol !== undefined) {
    if (actual.rol === 'propietario') fail(403, 'El rol del propietario no se puede cambiar.')
    if (!ROLES_ASIGNABLES.includes(body.rol)) fail(400, 'Rol no válido.')
    cambios.rol = body.rol
  }
  if (body?.rol_id !== undefined) {
    if (actual.rol === 'propietario') fail(403, 'El rol del propietario no se puede cambiar.')
    cambios.rol_id = await validarRolId(body.rol_id)
  }
  if (body?.predeterminada !== undefined) cambios.predeterminada = !!body.predeterminada
  if (body?.vendedor !== undefined) cambios.vendedor = !!body.vendedor
  if (body?.permisos !== undefined) {
    if (actual.rol === 'propietario') fail(403, 'El propietario tiene acceso total.')
    if (body.permisos !== null && (!Array.isArray(body.permisos) || body.permisos.some((p: any) => !MODULOS.includes(p)))) fail(400, 'Permisos no válidos.')
    cambios.permisos = body.permisos === null ? null : [...new Set(body.permisos as Modulo[])]
  }
  const s = supa()
  if (s) {
    await $fetch(`${s.url}/rest/v1/miembros?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: cambios, headers: supaHeaders(s.key) })
  } else {
    const d = await leer()
    const i = d.miembros.findIndex(m => m.id === id)
    d.miembros[i] = { ...d.miembros[i]!, ...cambios }
    await escribir(d)
  }
  return { ...actual, ...cambios }
}

export async function eliminarMiembro(id: string) {
  const m = await obtenerMiembro(id)
  if (m.rol === 'propietario') fail(403, 'No se puede quitar al propietario de la compañía.')
  const s = supa()
  if (s) await $fetch(`${s.url}/rest/v1/miembros?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: supaHeaders(s.key) })
  else { const d = await leer(); d.miembros = d.miembros.filter(x => x.id !== id); await escribir(d) }
}

// ---------- Roles personalizados ----------
// Un rol asignado a un miembro reemplaza los permisos de su rol base: puede exactamente lo marcado y nada más.
async function validarRolId(v: unknown): Promise<string | null> {
  if (v === null || v === undefined || v === '') return null
  const id = String(v)
  if (!(await listarRoles()).some(r => r.id === id)) fail(400, 'El rol elegido no existe.')
  return id
}

function validarRol(b: any): Omit<RolPersonalizado, 'id' | 'creado_en'> {
  const nombre = String(b?.nombre ?? '').trim().slice(0, 60)
  if (!nombre) fail(400, 'El nombre del rol es obligatorio.')
  const alcance = String(b?.alcance ?? 'compania')
  if (!(alcance in ALCANCES)) fail(400, 'Alcance de datos no válido.')
  if (!Array.isArray(b?.capacidades)) fail(400, 'Marca al menos una capacidad.')
  const capacidades = [...new Set((b.capacidades as unknown[]).map(String))]
  if (capacidades.some(c => !TODAS.has(c))) fail(400, 'Hay capacidades que no existen.')
  if (!capacidades.length) fail(400, 'Marca al menos una capacidad.')
  return { nombre, descripcion: String(b?.descripcion ?? '').trim().slice(0, 200), alcance: alcance as RolPersonalizado['alcance'], capacidades }
}

export async function listarRoles(): Promise<RolPersonalizado[]> {
  const s = supa()
  if (s) return await $fetch<RolPersonalizado[]>(`${s.url}/rest/v1/roles?select=*&order=nombre.asc`, { headers: supaHeaders(s.key) })
  return (await leer()).roles.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

async function nombreLibre(nombre: string, exceptoId?: string) {
  const n = nombre.toLowerCase()
  if ((await listarRoles()).some(r => r.nombre.toLowerCase() === n && r.id !== exceptoId)) fail(409, 'Ya existe un rol con ese nombre.')
}

export async function crearRol(body: any): Promise<RolPersonalizado> {
  const data = validarRol(body)
  await nombreLibre(data.nombre)
  const s = supa()
  if (s) {
    const [r] = await $fetch<RolPersonalizado[]>(`${s.url}/rest/v1/roles`, {
      method: 'POST', body: data, headers: supaHeaders(s.key, { Prefer: 'return=representation' }),
    })
    return r!
  }
  const d = await leer()
  const r: RolPersonalizado = { ...data, id: randomUUID(), creado_en: new Date().toISOString() }
  d.roles.push(r); await escribir(d)
  return r
}

export async function actualizarRol(id: string, body: any): Promise<RolPersonalizado> {
  const actual = (await listarRoles()).find(r => r.id === id)
  if (!actual) fail(404, 'Rol no encontrado.')
  const data = validarRol(body)
  await nombreLibre(data.nombre, id)
  const s = supa()
  if (s) await $fetch(`${s.url}/rest/v1/roles?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: data, headers: supaHeaders(s.key) })
  else {
    const d = await leer()
    const i = d.roles.findIndex(r => r.id === id)
    d.roles[i] = { ...d.roles[i]!, ...data }
    await escribir(d)
  }
  return { ...actual!, ...data }
}

export async function eliminarRol(id: string) {
  const enUso = (await listarMiembros()).filter(m => m.rol_id === id).length
  if (enUso) fail(409, `El rol está asignado a ${enUso} ${enUso === 1 ? 'miembro' : 'miembros'}. Cámbiales el rol antes de eliminarlo.`)
  const s = supa()
  if (s) await $fetch(`${s.url}/rest/v1/roles?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: supaHeaders(s.key) })
  else { const d = await leer(); d.roles = d.roles.filter(r => r.id !== id); await escribir(d) }
}
