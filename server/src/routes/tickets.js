import { Router } from 'express'
import { Ticket, toPublicTicket } from '../models/Ticket.js'
import { deleteTicketImage, uploadTicketImage } from '../services/cloudinary.js'
import { POC_USER_ID } from '../tickets/config.js'
import { detectImageType } from '../tickets/imageSignature.js'
import { ticketImageUpload } from '../tickets/upload.js'

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/

export const ticketsRouter = Router()

ticketsRouter.post('/', ticketImageUpload, async (request, response, next) => {
  const presupuestoId =
    typeof request.body?.presupuesto_id === 'string'
      ? request.body.presupuesto_id.trim()
      : ''

  if (!OBJECT_ID_PATTERN.test(presupuestoId)) {
    return response.status(400).json({ error: 'El presupuesto no es válido' })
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
      // TODO(#86): usuario temporal de la PoC. Sustituir por request.usuario.id
      // cuando POST /api/tickets se proteja con requireAuth.
      usuario_id: POC_USER_ID,
      presupuesto_id: presupuestoId,
      url_imagen: uploadedImage.secure_url,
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
