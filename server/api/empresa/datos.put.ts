import { guardarEmpresa, validarDatos } from '~~/server/utils/empresa'

// PUT /api/empresa/datos: identidad legal y contacto principal
export default defineEventHandler(async event => await guardarEmpresa(validarDatos(await readBody(event))))
