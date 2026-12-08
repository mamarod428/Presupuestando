import { Router } from 'express'
import { formatValidationErrors } from '../auth/validation.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { Presupuesto, toPublicPresupuesto } from '../models/Presupuesto.js'
import { MAX_PRESUPUESTOS_RESPUESTA } from '../presupuestos/config.js'
import {
  calcularTotalCentimos,
  createPresupuestoSchema,
} from '../presupuestos/validation.js'

export const presupuestosRouter = Router()

// Todas las rutas de presupuestos exigen sesión: el propietario siempre sale
// de la cookie, nunca del cuerpo (anti-IDOR, OWASP API1).
presupuestosRouter.use(requireAuth)

presupuestosRouter.post('/', async (request, response, next) => {
  const parsed = createPresupuestoSchema.safeParse(request.body)

  if (!parsed.success) {
    return response.status(400).json({
      error: 'Datos no válidos',
      detalles: formatValidationErrors(parsed.error),
    })
  }

  const { cliente_nombre, cliente_telefono, conceptos } = parsed.data

  try {
    const presupuesto = await Presupuesto.create({
      usuario_id: request.usuario.id,
      cliente_nombre,
      cliente_telefono,
      conceptos,
      // El total lo calcula el servidor; el estado lo fija el modelo.
      total_centimos: calcularTotalCentimos(conceptos),
    })

    return response
      .status(201)
      .json({ presupuesto: toPublicPresupuesto(presupuesto) })
  } catch (error) {
    return next(error)
  }
})

presupuestosRouter.get('/', async (request, response, next) => {
  try {
    const presupuestos = await Presupuesto.find({
      usuario_id: request.usuario.id,
    })
      .sort({ fecha_creacion: -1 })
      .limit(MAX_PRESUPUESTOS_RESPUESTA)
      .lean()

    return response
      .status(200)
      .json({ presupuestos: presupuestos.map(toPublicPresupuesto) })
  } catch (error) {
    return next(error)
  }
})
