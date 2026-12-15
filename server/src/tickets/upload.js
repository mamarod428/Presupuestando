import multer from 'multer'
import {
  MAX_TICKET_IMAGE_BYTES,
  MAX_TICKET_IMAGE_MB,
  TICKET_IMAGE_FIELD,
} from './config.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_TICKET_IMAGE_BYTES,
    files: 1,
    fields: 1,
    parts: 2,
  },
})

const singleImageUpload = upload.single(TICKET_IMAGE_FIELD)

export function ticketImageUpload(request, response, next) {
  singleImageUpload(request, response, (error) => {
    if (!error) {
      return next()
    }

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return response.status(413).json({
          error: `La imagen supera el límite de ${MAX_TICKET_IMAGE_MB} MB`,
        })
      }

      // Con fields: 1 y parts: 2 se cortan los campos de más. El handler
      // rechaza además cualquier campo que no sea presupuesto_id.
      return response.status(400).json({ error: 'Solicitud de subida no válida' })
    }

    return next(error)
  })
}
