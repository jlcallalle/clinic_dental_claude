import { guardarEmpresa, validarModo } from '~~/server/utils/empresa'

// PUT /api/empresa/modo-atencion  { modo_atencion: 'completa' | 'breve' }
export default defineEventHandler(async event => await guardarEmpresa(validarModo(await readBody(event))))
