import { borrarLogoArchivo, guardarEmpresa, leerEmpresa } from '~~/server/utils/empresa'
import { auditar } from '~~/server/utils/auditoria'

// DELETE /api/empresa/logo
export default defineEventHandler(async (event) => {
  const { logo_path } = await leerEmpresa()
  if (logo_path) await borrarLogoArchivo(logo_path).catch(() => {})
  const emp = await guardarEmpresa({ logo_path: null })
  if (logo_path) await auditar(event, { accion: 'eliminacion', entidad: 'Logo', entidad_id: '1', antes: { logo: logo_path } })
  return emp
})
