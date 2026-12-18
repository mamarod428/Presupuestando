import { Router } from 'express'
import { formatValidationErrors } from '../auth/validation.js'
import { requireAuth } from '../middleware/requireAuth.js'
import {
  Presupuesto,
  toPublicPresupuesto,
  toPublicPresupuestoPublica,
} from '../models/Presupuesto.js'
import { Ticket, toPublicTicket } from '../models/Ticket.js'
import { Usuario } from '../models/Usuario.js'
import { MAX_PRESUPUESTOS_RESPUESTA } from '../presupuestos/config.js'
import {
  calcularExpiracion,
  construirUrlPublica,
  generarTokenAcceso,
  hashTokenAcceso,
} from '../presupuestos/enlace.js'
import {
  calcularTotalCentimos,
  createPresupuestoSchema,
} from '../presupuestos/validation.js'
import { OBJECT_ID_PATTERN } from '../utils/objectId.js'

export const presupuestosRouter = Router()

// Ruta pública del enlace temporal (RF-04). Va ANTES de `requireAuth`: quien
// abre el enlace de WhatsApp no tiene sesión. La seguridad aquí es el token:
// se busca su SHA-256 (en BD nunca está el token en claro) y se responde solo
// con los datos del presupuesto y los datos comerciales del técnico.
presupuestosRouter.get('/public/:token', async (request, response, next) => {
  // El token viaja en la URL: sin referrer ni cache para que no se filtre a
  // terceros (enlaces salientes, historiales compartidos, proxies).
  response.set('Referrer-Policy', 'no-referrer')
  response.set('Cache-Control', 'no-store')

  const token =
    typeof request.params.token === 'string'
      ? request.params.token.trim()
      : ''

  if (!token) {
    return response.status(404).json({ error: 'Presupuesto no encontrado' })
  }

  try {
    const presupuesto = await Presupuesto.findOne({
      token_acceso_hash: hashTokenAcceso(token),
    }).lean()

    if (!presupuesto) {
      return response.status(404).json({ error: 'Presupuesto no encontrado' })
    }

    if (!presupuesto.expira_en || presupuesto.expira_en <= new Date()) {
      return response.status(410).json({ error: 'Enlace caducado' })
    }

    const tecnico = await Usuario.findPublicById(presupuesto.usuario_id)

    if (!tecnico) {
      return response.status(404).json({ error: 'Presupuesto no encontrado' })
    }

    return response.status(200).json({
      presupuesto: toPublicPresupuestoPublica(presupuesto),
      tecnico: {
        nombre_fiscal: tecnico.nombre_fiscal,
        telefono: tecnico.telefono,
      },
    })
  } catch (error) {
    return next(error)
  }
})

// Todas las rutas de presupuestos exigen sesión: el propietario siempre sale
// de la cookie, nunca del cuerpo (anti-IDOR, OWASP API1).
presupuestosRouter.use(requireAuth)

// Genera (o regenera) el enlace público temporal de solo lectura para
// compartir por WhatsApp. Regenerar sobrescribe hash y caducidad, lo que
// revoca el enlace anterior. El token en claro solo se devuelve aquí, una
// vez; en BD queda su SHA-256. La actualización filtra por propietario, así
// que un presupuesto ajeno responde el mismo 404 que uno inexistente.
presupuestosRouter.post('/:id/enlace', async (request, response, next) => {
  const presupuestoId =
    typeof request.params.id === 'string' ? request.params.id.trim() : ''

  if (!OBJECT_ID_PATTERN.test(presupuestoId)) {
    return response.status(400).json({ error: 'El presupuesto no es válido' })
  }

  const token = generarTokenAcceso()
  const expiraEn = calcularExpiracion()

  try {
    const actualizado = await Presupuesto.findOneAndUpdate(
      { _id: presupuestoId, usuario_id: request.usuario.id },
      {
        $set: {
          token_acceso_hash: hashTokenAcceso(token),
          expira_en: expiraEn,
        },
      },
      { new: true },
    )

    if (!actualizado) {
      return response.status(404).json({ error: 'Presupuesto no encontrado' })
    }

    response.set('Cache-Control', 'no-store')

    return response.status(200).json({
      token,
      url_publica: construirUrlPublica(token),
      expira_en: expiraEn,
    })
  } catch (error) {
    return next(error)
  }
})

presupuestosRouter.post('/', async (request, response, next) => {
  const parsed = createPresupuestoSchema.safeParse(request.body)

  if (!parsed.success) {
    return response.status(400).json({
      error: 'Datos no válidos',
      detalles: formatValidationErrors(parsed.error),
    })
  }

  const { nombre, cliente_nombre, cliente_telefono, conceptos } = parsed.data

  try {
    const presupuesto = await Presupuesto.create({
      usuario_id: request.usuario.id,
      // Ausente o '' queda sin campo útil; el serializador normaliza a ''.
      ...(nombre ? { nombre } : {}),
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

presupuestosRouter.get('/:id', async (request, response, next) => {
  const presupuestoId =
    typeof request.params.id === 'string' ? request.params.id.trim() : ''

  if (!OBJECT_ID_PATTERN.test(presupuestoId)) {
    return response.status(400).json({ error: 'El presupuesto no es válido' })
  }

  try {
    const presupuesto = await Presupuesto.findOne({
      _id: presupuestoId,
      usuario_id: request.usuario.id,
    }).lean()

    if (!presupuesto) {
      return response.status(404).json({ error: 'Presupuesto no encontrado' })
    }

    const tickets = await Ticket.find({
      presupuesto_id: presupuestoId,
      usuario_id: request.usuario.id,
    })
      .sort({ fecha_subida: -1 })
      .lean()

    return response.status(200).json({
      presupuesto: toPublicPresupuesto(presupuesto),
      tickets: tickets.map(toPublicTicket),
    })
  } catch (error) {
    return next(error)
  }
})
