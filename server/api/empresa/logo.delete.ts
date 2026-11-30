import { borrarLogoArchivo, guardarEmpresa, leerEmpresa } from '~~/server/utils/empresa'

// DELETE /api/empresa/logo
export default defineEventHandler(async () => {
  const { logo_path } = await leerEmpresa()
  if (logo_path) await borrarLogoArchivo(logo_path).catch(() => {})
  return await guardarEmpresa({ logo_path: null })
})
