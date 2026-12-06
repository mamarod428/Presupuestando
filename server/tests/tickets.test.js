import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { Ticket } from '../src/models/Ticket.js'
import {
  deleteTicketImage,
  uploadTicketImage,
} from '../src/services/cloudinary.js'
import {
  MAX_TICKET_IMAGE_BYTES,
  POC_USER_ID,
} from '../src/tickets/config.js'

vi.mock('../src/services/cloudinary.js', () => ({
  uploadTicketImage: vi.fn(),
  deleteTicketImage: vi.fn(),
}))

vi.mock('../src/models/Ticket.js', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    Ticket: {
      create: vi.fn(),
    },
  }
})

const PRESUPUESTO_ID = '507f1f77bcf86cd799439012'
const TICKET_ID = '507f1f77bcf86cd799439013'
const PUBLIC_ID = 'presupuestando/tickets/ticket'
const IMAGE_URL =
  'https://res.cloudinary.com/demo/image/upload/v1/presupuestando/tickets/ticket.jpg'
const FECHA_SUBIDA = '2026-12-06T10:00:00.000Z'

const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
])

const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
])

const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x1a, 0x00, 0x00, 0x00]),
  Buffer.from('WEBPVP8 '),
])

const app = createApp()
let consoleErrorSpy

function postTicket({
  presupuestoId = PRESUPUESTO_ID,
  file = JPEG,
  filename = 'ticket.jpg',
  contentType = 'image/jpeg',
  csrf = true,
  extraFields = [],
} = {}) {
  let solicitud = request(app).post('/api/tickets')

  if (csrf) {
    solicitud = solicitud.set('X-Requested-With', 'XMLHttpRequest')
  }

  if (presupuestoId !== null) {
    solicitud = solicitud.field('presupuesto_id', presupuestoId)
  }

  for (const [campo, valor] of extraFields) {
    solicitud = solicitud.field(campo, valor)
  }

  if (file !== null) {
    solicitud = solicitud.attach('imagen', file, { filename, contentType })
  }

  return solicitud
}

beforeEach(() => {
  vi.resetAllMocks()
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

  uploadTicketImage.mockResolvedValue({
    secure_url: IMAGE_URL,
    public_id: PUBLIC_ID,
  })
  deleteTicketImage.mockResolvedValue({ result: 'ok' })
  Ticket.create.mockImplementation(async (datos) => ({
    _id: TICKET_ID,
    fecha_subida: new Date(FECHA_SUBIDA),
    ...datos,
  }))
})

afterEach(() => {
  consoleErrorSpy.mockRestore()
})

describe('POST /api/tickets', () => {
  it('sube una imagen JPEG, guarda la URL segura y devuelve 201', async () => {
    const response = await postTicket()

    expect(response.status).toBe(201)
    expect(uploadTicketImage).toHaveBeenCalledWith({
      buffer: expect.any(Buffer),
      format: 'jpg',
    })
    expect(Ticket.create).toHaveBeenCalledWith({
      usuario_id: POC_USER_ID,
      presupuesto_id: PRESUPUESTO_ID,
      url_imagen: IMAGE_URL,
    })
    expect(response.body.ticket).toEqual({
      id: TICKET_ID,
      usuario_id: POC_USER_ID,
      presupuesto_id: PRESUPUESTO_ID,
      url_imagen: IMAGE_URL,
      fecha_subida: FECHA_SUBIDA,
    })
  })

  it.each([
    ['PNG', PNG, 'ticket.png', 'image/png', 'png'],
    ['WebP', WEBP, 'ticket.webp', 'image/webp', 'webp'],
  ])(
    'acepta una imagen %s válida',
    async (_nombre, file, filename, contentType, format) => {
      const response = await postTicket({ file, filename, contentType })

      expect(response.status).toBe(201)
      expect(uploadTicketImage).toHaveBeenCalledWith({
        buffer: expect.any(Buffer),
        format,
      })
    },
  )

  it('devuelve 400 si falta la imagen y no sube nada', async () => {
    const response = await postTicket({ file: null })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('La imagen es obligatoria')
    expect(uploadTicketImage).not.toHaveBeenCalled()
    expect(Ticket.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 si el archivo está vacío', async () => {
    const response = await postTicket({ file: Buffer.alloc(0) })

    expect(response.status).toBe(400)
    expect(uploadTicketImage).not.toHaveBeenCalled()
    expect(Ticket.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 si la firma no corresponde a JPEG, PNG o WebP', async () => {
    const response = await postTicket({
      file: Buffer.from('esto no es una imagen'),
      filename: 'ticket.jpg',
      contentType: 'image/jpeg',
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('La imagen debe ser JPEG, PNG o WebP')
    expect(uploadTicketImage).not.toHaveBeenCalled()
    expect(Ticket.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 si falta el presupuesto', async () => {
    const response = await postTicket({ presupuestoId: null })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El presupuesto no es válido')
    expect(uploadTicketImage).not.toHaveBeenCalled()
  })

  it('devuelve 400 si el presupuesto no es un ObjectId', async () => {
    const response = await postTicket({ presupuestoId: 'no-es-un-id' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El presupuesto no es válido')
    expect(uploadTicketImage).not.toHaveBeenCalled()
  })

  it('devuelve 400 si se intenta enviar usuario_id como campo extra', async () => {
    const response = await postTicket({
      extraFields: [['usuario_id', '507f1f77bcf86cd799439014']],
    })

    expect(response.status).toBe(400)
    expect(uploadTicketImage).not.toHaveBeenCalled()
    expect(Ticket.create).not.toHaveBeenCalled()
  })

  it('devuelve 413 si la imagen supera el límite de tamaño', async () => {
    const response = await postTicket({
      file: Buffer.alloc(MAX_TICKET_IMAGE_BYTES + 1),
    })

    expect(response.status).toBe(413)
    expect(response.body.error).toBe('La imagen supera el límite de 5 MB')
    expect(uploadTicketImage).not.toHaveBeenCalled()
    expect(Ticket.create).not.toHaveBeenCalled()
  })

  it('devuelve 403 sin la cabecera CSRF', async () => {
    const response = await postTicket({ csrf: false })

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Solicitud no permitida')
    expect(uploadTicketImage).not.toHaveBeenCalled()
  })

  it('devuelve 502 si Cloudinary falla y no crea el ticket', async () => {
    uploadTicketImage.mockRejectedValue(new Error('Cloudinary caído'))

    const response = await postTicket()

    expect(response.status).toBe(502)
    expect(response.body.error).toBe('No se pudo subir la imagen')
    expect(Ticket.create).not.toHaveBeenCalled()
    expect(deleteTicketImage).not.toHaveBeenCalled()
  })

  it('devuelve 500 y borra la imagen si falla el guardado en MongoDB', async () => {
    Ticket.create.mockRejectedValue(new Error('MongoDB caído'))

    const response = await postTicket()

    expect(response.status).toBe(500)
    expect(response.body.error).toBe('Error interno del servidor')
    expect(deleteTicketImage).toHaveBeenCalledWith(PUBLIC_ID)
  })
})
