import { guardarEmpresa, validarZona } from '~~/server/utils/empresa'

// PUT /api/empresa/zona-horaria  { zona_horaria }
export default defineEventHandler(async event => await guardarEmpresa(validarZona(await readBody(event))))
