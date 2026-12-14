import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { Presupuesto } from '../models/Presupuesto.js'
import { Ticket, toPublicTicket } from '../models/Ticket.js'
import { deleteTicketImage, uploadTicketImage } from '../services/cloudinary.js'
import { MAX_TICKETS_RESPUESTA } from '../tickets/config.js'
import { detectImageType } from '../tickets/imageSignature.js'
import { ticketImageUpload } from '../tickets/upload.js'
import { OBJECT_ID_PATTERN } from '../utils/objectId.js'

export const ticketsRouter = Router()

// El propietario sale siempre de la cookie, nunca del cuerpo (anti-IDOR).
ticketsRouter.use(requireAuth)

function parsePresupuestoId(valor) {
  if (valor === undefined || valor === null) {
    return { presupuestoId: null }
  }

  if (typeof valor !== 'string') {
    return { invalido: true }
  }

  const presupuestoId = valor.trim()

  if (presupuestoId === '') {
    return { presupuestoId: null }
  }

  if (!OBJECT_ID_PATTERN.test(presupuestoId)) {
    return { invalido: true }
  }

  return { presupuestoId }
}

ticketsRouter.post('/', ticketImageUpload, async (request, response, next) => {
  const camposRecibidos = Object.keys(request.body ?? {})

  if (camposRecibidos.some((campo) => campo !== 'presupuesto_id')) {
    return response.status(400).json({ error: 'Solicitud de subida no válida' })
  }

  const { presupuestoId, invalido } = parsePresupuestoId(
    request.body?.presupuesto_id,
  )

  if (invalido) {
    return response.status(400).json({ error: 'El presupuesto no es válido' })
  }

  if (presupuestoId) {
    let presupuestoDelUsuario

    try {
      presupuestoDelUsuario = await Presupuesto.exists({
        _id: presupuestoId,
        usuario_id: request.usuario.id,
      })
    } catch (error) {
      return next(error)
    }

    if (!presupuestoDelUsuario) {
      return response.status(400).json({ error: 'El presupuesto no es válido' })
    }
  }

  if (!request.file?.buffer) {
    return response.status(400).json({ error: 'La imagen es obligatoria' })
  }

  const imageType = detectImageType(request.file.buffer)

  if (!imageType) {
    return response
      .status(400)
      .json({ error: 'La imagen debe ser JPEG, PNG o WebP' })
  }

  let uploadedImage

  try {
    uploadedImage = await uploadTicketImage({
      buffer: request.file.buffer,
      format: imageType.format,
    })
  } catch (error) {
    console.error(`[tickets] no se pudo subir la imagen: ${error.message}`)
    return response.status(502).json({ error: 'No se pudo subir la imagen' })
  }

  try {
    const ticket = await Ticket.create({
      usuario_id: request.usuario.id,
      presupuesto_id: presupuestoId,
      url_imagen: uploadedImage.secure_url,
      cloudinary_public_id: uploadedImage.public_id,
    })

    return response.status(201).json({ ticket: toPublicTicket(ticket) })
  } catch (error) {
    try {
      await deleteTicketImage(uploadedImage.public_id)
    } catch (cleanupError) {
      console.error(
        `[tickets] no se pudo borrar la imagen huérfana: ${cleanupError.message}`,
      )
    }

    return next(error)
  }
})

ticketsRouter.get('/', async (request, response, next) => {
  try {
    const tickets = await Ticket.find({ usuario_id: request.usuario.id })
      .sort({ fecha_subida: -1 })
      .limit(MAX_TICKETS_RESPUESTA)
      .lean()

    return response
      .status(200)
      .json({ tickets: tickets.map(toPublicTicket) })
  } catch (error) {
    return next(error)
  }
})

ticketsRouter.patch('/:id', async (request, response, next) => {
  const ticketId =
    typeof request.params.id === 'string' ? request.params.id.trim() : ''

  if (!OBJECT_ID_PATTERN.test(ticketId)) {
    return response.status(400).json({ error: 'El ticket no es válido' })
  }

  const cuerpo = request.body

  if (
    !cuerpo ||
    typeof cuerpo !== 'object' ||
    Array.isArray(cuerpo) ||
    Object.keys(cuerpo).length !== 1 ||
    !Object.hasOwn(cuerpo, 'presupuesto_id')
  ) {
    return response.status(400).json({ error: 'Solicitud no válida' })
  }

  const { presupuestoId, invalido } = parsePresupuestoId(
    cuerpo.presupuesto_id,
  )

  if (invalido) {
    return response.status(400).json({ error: 'El presupuesto no es válido' })
  }

  try {
    if (presupuestoId) {
      const presupuestoDelUsuario = await Presupuesto.exists({
        _id: presupuestoId,
        usuario_id: request.usuario.id,
      })

      if (!presupuestoDelUsuario) {
        return response.status(404).json({ error: 'Presupuesto no encontrado' })
      }
    }

    const ticket = await Ticket.findOneAndUpdate(
      { _id: ticketId, usuario_id: request.usuario.id },
      { $set: { presupuesto_id: presupuestoId } },
      { new: true, runValidators: true },
    )

    if (!ticket) {
      return response.status(404).json({ error: 'Ticket no encontrado' })
    }

    return response.status(200).json({ ticket: toPublicTicket(ticket) })
  } catch (error) {
    return next(error)
  }
})

ticketsRouter.delete('/:id', async (request, response, next) => {
  const ticketId =
    typeof request.params.id === 'string' ? request.params.id.trim() : ''

  if (!OBJECT_ID_PATTERN.test(ticketId)) {
    return response.status(400).json({ error: 'El ticket no es válido' })
  }

  let ticket

  try {
    ticket = await Ticket.findOne({
      _id: ticketId,
      usuario_id: request.usuario.id,
    }).lean()
  } catch (error) {
    return next(error)
  }

  if (!ticket) {
    return response.status(404).json({ error: 'Ticket no encontrado' })
  }

  if (ticket.cloudinary_public_id) {
    try {
      await deleteTicketImage(ticket.cloudinary_public_id)
    } catch (error) {
      console.error(`[tickets] no se pudo borrar la imagen: ${error.message}`)
      return response.status(502).json({ error: 'No se pudo borrar la imagen' })
    }
  }

  try {
    await Ticket.deleteOne({
      _id: ticketId,
      usuario_id: request.usuario.id,
    })
  } catch (error) {
    return next(error)
  }

  return response.status(204).end()
})
