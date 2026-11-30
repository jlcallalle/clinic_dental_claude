import { crearCuenta } from '~~/server/utils/equipo'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/equipo/cuentas  { nombre, apellido?, correo, codigo_pais?, telefono?, password, rol | rol_id }
// Crea la cuenta (contraseña con hash scrypt) y la deja como miembro de la compañía.
export default defineEventHandler(async (event) => {
  const m = await crearCuenta(await readBody(event))
  await auditar(event, { accion: 'creacion', entidad: 'Usuario', entidad_id: m.usuario.id, despues: m.usuario })
  await auditar(event, { accion: 'creacion', entidad: 'Miembro', entidad_id: m.id, despues: { ...m, usuario: m.usuario.correo } })
  setResponseStatus(event, 201)
  return m
})
