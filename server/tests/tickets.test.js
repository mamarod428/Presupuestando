import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { AUTH_COOKIE_NAME, signAuthToken } from '../src/auth/token.js'
import { Presupuesto } from '../src/models/Presupuesto.js'
import { Ticket } from '../src/models/Ticket.js'
import { Usuario } from '../src/models/Usuario.js'
import {
  deleteTicketImage,
  uploadTicketImage,
} from '../src/services/cloudinary.js'
import {
  MAX_TICKET_IMAGE_BYTES,
  MAX_TICKETS_RESPUESTA,
} from '../src/tickets/config.js'

vi.mock('../src/services/cloudinary.js', () => ({
  uploadTicketImage: vi.fn(),
  deleteTicketImage: vi.fn(),
}))

vi.mock('../src/models/Usuario.js', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    Usuario: {
      findPublicById: vi.fn(),
    },
  }
})

vi.mock('../src/models/Presupuesto.js', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    Presupuesto: {
      exists: vi.fn(),
    },
  }
})

vi.mock('../src/models/Ticket.js', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    Ticket: {
      create: vi.fn(),
      find: vi.fn(),
      findOne: vi.fn(),
      findOneAndUpdate: vi.fn(),
      deleteOne: vi.fn(),
    },
  }
})

const USUARIO_ID = '507f1f77bcf86cd799439011'
const OTRO_USUARIO_ID = '507f1f77bcf86cd799439099'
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

function cookieDe(usuarioId) {
  return `${AUTH_COOKIE_NAME}=${signAuthToken(usuarioId)}`
}

function postTicket({
  presupuestoId = PRESUPUESTO_ID,
  file = JPEG,
  filename = 'ticket.jpg',
  contentType = 'image/jpeg',
  csrf = true,
  cookie = true,
  usuarioId = USUARIO_ID,
  extraFields = [],
} = {}) {
  let solicitud = request(app).post('/api/tickets')

  if (csrf) {
    solicitud = solicitud.set('X-Requested-With', 'XMLHttpRequest')
  }

  if (cookie) {
    solicitud = solicitud.set('Cookie', cookieDe(usuarioId))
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

function getTickets(usuarioId = USUARIO_ID) {
  return request(app).get('/api/tickets').set('Cookie', cookieDe(usuarioId))
}

function deleteTicket(id = TICKET_ID, usuarioId = USUARIO_ID) {
  return request(app)
    .delete(`/api/tickets/${id}`)
    .set('X-Requested-With', 'XMLHttpRequest')
    .set('Cookie', cookieDe(usuarioId))
}

function patchTicket({
  id = TICKET_ID,
  cuerpo = { presupuesto_id: PRESUPUESTO_ID },
  csrf = true,
  cookie = true,
  usuarioId = USUARIO_ID,
} = {}) {
  let solicitud = request(app).patch(`/api/tickets/${id}`)

  if (csrf) {
    solicitud = solicitud.set('X-Requested-With', 'XMLHttpRequest')
  }

  if (cookie) {
    solicitud = solicitud.set('Cookie', cookieDe(usuarioId))
  }

  return solicitud.send(cuerpo)
}

function ticketPublico(presupuestoId = null) {
  return {
    _id: TICKET_ID,
    usuario_id: USUARIO_ID,
    presupuesto_id: presupuestoId,
    url_imagen: IMAGE_URL,
    cloudinary_public_id: PUBLIC_ID,
    fecha_subida: new Date(FECHA_SUBIDA),
  }
}

function mockTicketList(tickets) {
  const findChain = {
    sort: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(tickets),
  }

  Ticket.find.mockReturnValue(findChain)

  return findChain
}

function mockFindOne(ticket) {
  const findChain = {
    lean: vi.fn().mockResolvedValue(ticket),
  }

  Ticket.findOne.mockReturnValue(findChain)

  return findChain
}

beforeEach(() => {
  vi.resetAllMocks()
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

  Usuario.findPublicById.mockImplementation(async (id) => ({
    _id: id,
    email: 'tecnico@example.com',
    nombre_fiscal: 'Técnico Ejemplo',
    telefono: '600 123 456',
  }))

  Presupuesto.exists.mockResolvedValue(true)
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
  Ticket.deleteOne.mockResolvedValue({ deletedCount: 1 })
  Ticket.findOneAndUpdate.mockImplementation(async () => ticketPublico())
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
    expect(Presupuesto.exists).toHaveBeenCalledWith({
      _id: PRESUPUESTO_ID,
      usuario_id: USUARIO_ID,
    })
    expect(Ticket.create).toHaveBeenCalledWith({
      usuario_id: USUARIO_ID,
      presupuesto_id: PRESUPUESTO_ID,
      url_imagen: IMAGE_URL,
      cloudinary_public_id: PUBLIC_ID,
    })
    expect(response.body.ticket).toEqual({
      id: TICKET_ID,
      usuario_id: USUARIO_ID,
      presupuesto_id: PRESUPUESTO_ID,
      url_imagen: IMAGE_URL,
      fecha_subida: FECHA_SUBIDA,
    })
    expect(response.body.ticket.cloudinary_public_id).toBeUndefined()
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

  it('acepta un ticket sin presupuesto y guarda null', async () => {
    const response = await postTicket({ presupuestoId: null })

    expect(response.status).toBe(201)
    expect(Presupuesto.exists).not.toHaveBeenCalled()
    expect(Ticket.create).toHaveBeenCalledWith({
      usuario_id: USUARIO_ID,
      presupuesto_id: null,
      url_imagen: IMAGE_URL,
      cloudinary_public_id: PUBLIC_ID,
    })
    expect(response.body.ticket.presupuesto_id).toBeNull()
  })

  it('trata un presupuesto vacío como ausente', async () => {
    const response = await postTicket({ presupuestoId: '' })

    expect(response.status).toBe(201)
    expect(Presupuesto.exists).not.toHaveBeenCalled()
    expect(response.body.ticket.presupuesto_id).toBeNull()
  })

  it('devuelve 401 sin cookie de sesión y no sube nada', async () => {
    const response = await postTicket({ cookie: false })

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(uploadTicketImage).not.toHaveBeenCalled()
    expect(Ticket.create).not.toHaveBeenCalled()
  })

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

  it('devuelve 400 si el presupuesto no es un ObjectId', async () => {
    const response = await postTicket({ presupuestoId: 'no-es-un-id' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El presupuesto no es válido')
    expect(Presupuesto.exists).not.toHaveBeenCalled()
    expect(uploadTicketImage).not.toHaveBeenCalled()
  })

  it('devuelve 400 si el presupuesto no pertenece al usuario', async () => {
    Presupuesto.exists.mockResolvedValue(false)

    const response = await postTicket()

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El presupuesto no es válido')
    expect(uploadTicketImage).not.toHaveBeenCalled()
    expect(Ticket.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 si se intenta enviar usuario_id como campo extra', async () => {
    const response = await postTicket({
      presupuestoId: null,
      extraFields: [['usuario_id', OTRO_USUARIO_ID]],
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Solicitud de subida no válida')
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

describe('GET /api/tickets', () => {
  it('lista solo los tickets del técnico autenticado, por fecha descendente', async () => {
    const findChain = mockTicketList([
      {
        _id: TICKET_ID,
        usuario_id: USUARIO_ID,
        presupuesto_id: null,
        url_imagen: IMAGE_URL,
        cloudinary_public_id: PUBLIC_ID,
        fecha_subida: new Date(FECHA_SUBIDA),
      },
    ])

    const response = await getTickets()

    expect(response.status).toBe(200)
    expect(Ticket.find).toHaveBeenCalledWith({ usuario_id: USUARIO_ID })
    expect(findChain.sort).toHaveBeenCalledWith({ fecha_subida: -1 })
    expect(findChain.limit).toHaveBeenCalledWith(MAX_TICKETS_RESPUESTA)
    expect(response.body.tickets).toHaveLength(1)
    expect(response.body.tickets[0]).toEqual({
      id: TICKET_ID,
      usuario_id: USUARIO_ID,
      presupuesto_id: null,
      url_imagen: IMAGE_URL,
      fecha_subida: FECHA_SUBIDA,
    })
    expect(response.body.tickets[0].cloudinary_public_id).toBeUndefined()
    expect(response.body.tickets[0]._id).toBeUndefined()
  })

  it('devuelve 401 sin cookie de sesión', async () => {
    const response = await request(app).get('/api/tickets')

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Ticket.find).not.toHaveBeenCalled()
  })

  it('devuelve 401 si el usuario de la sesión ya no existe', async () => {
    Usuario.findPublicById.mockResolvedValue(null)

    const response = await getTickets()

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Ticket.find).not.toHaveBeenCalled()
  })
})

describe('PATCH /api/tickets/:id', () => {
  it('vincula un ticket propio a un presupuesto propio', async () => {
    Ticket.findOneAndUpdate.mockResolvedValue(ticketPublico(PRESUPUESTO_ID))

    const response = await patchTicket()

    expect(response.status).toBe(200)
    expect(Presupuesto.exists).toHaveBeenCalledWith({
      _id: PRESUPUESTO_ID,
      usuario_id: USUARIO_ID,
    })
    expect(Ticket.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: TICKET_ID, usuario_id: USUARIO_ID },
      { $set: { presupuesto_id: PRESUPUESTO_ID } },
      { new: true, runValidators: true },
    )
    expect(response.body.ticket).toEqual({
      id: TICKET_ID,
      usuario_id: USUARIO_ID,
      presupuesto_id: PRESUPUESTO_ID,
      url_imagen: IMAGE_URL,
      fecha_subida: FECHA_SUBIDA,
    })
    expect(response.body.ticket.cloudinary_public_id).toBeUndefined()
  })

  it('desvincula un ticket enviando presupuesto_id null', async () => {
    const response = await patchTicket({ cuerpo: { presupuesto_id: null } })

    expect(response.status).toBe(200)
    expect(Presupuesto.exists).not.toHaveBeenCalled()
    expect(Ticket.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: TICKET_ID, usuario_id: USUARIO_ID },
      { $set: { presupuesto_id: null } },
      { new: true, runValidators: true },
    )
    expect(response.body.ticket.presupuesto_id).toBeNull()
  })

  it('devuelve 400 si el id del ticket no es un ObjectId', async () => {
    const response = await patchTicket({ id: 'no-es-un-id' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El ticket no es válido')
    expect(Ticket.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 400 si falta presupuesto_id', async () => {
    const response = await patchTicket({ cuerpo: {} })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Solicitud no válida')
    expect(Presupuesto.exists).not.toHaveBeenCalled()
    expect(Ticket.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 400 si el cuerpo incluye campos no permitidos', async () => {
    const response = await patchTicket({
      cuerpo: {
        presupuesto_id: null,
        usuario_id: OTRO_USUARIO_ID,
      },
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Solicitud no válida')
    expect(Ticket.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 400 si presupuesto_id no es un ObjectId', async () => {
    const response = await patchTicket({
      cuerpo: { presupuesto_id: 'no-es-un-id' },
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El presupuesto no es válido')
    expect(Presupuesto.exists).not.toHaveBeenCalled()
    expect(Ticket.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 404 si el ticket no existe o es de otro usuario', async () => {
    Ticket.findOneAndUpdate.mockResolvedValue(null)

    const response = await patchTicket({ usuarioId: OTRO_USUARIO_ID })

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Ticket no encontrado')
    expect(Ticket.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: TICKET_ID, usuario_id: OTRO_USUARIO_ID },
      { $set: { presupuesto_id: PRESUPUESTO_ID } },
      { new: true, runValidators: true },
    )
  })

  it('devuelve 404 si el presupuesto no existe o es de otro usuario', async () => {
    Presupuesto.exists.mockResolvedValue(false)

    const response = await patchTicket({ usuarioId: OTRO_USUARIO_ID })

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Presupuesto no encontrado')
    expect(Presupuesto.exists).toHaveBeenCalledWith({
      _id: PRESUPUESTO_ID,
      usuario_id: OTRO_USUARIO_ID,
    })
    expect(Ticket.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 401 sin cookie de sesión', async () => {
    const response = await patchTicket({ cookie: false })

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Ticket.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 403 sin la cabecera CSRF', async () => {
    const response = await patchTicket({ csrf: false })

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Solicitud no permitida')
    expect(Ticket.findOneAndUpdate).not.toHaveBeenCalled()
  })
})

describe('DELETE /api/tickets/:id', () => {
  it('borra la imagen de Cloudinary y el ticket del usuario autenticado', async () => {
    const findChain = mockFindOne({
      _id: TICKET_ID,
      usuario_id: USUARIO_ID,
      cloudinary_public_id: PUBLIC_ID,
    })

    const response = await deleteTicket()

    expect(response.status).toBe(204)
    expect(Ticket.findOne).toHaveBeenCalledWith({
      _id: TICKET_ID,
      usuario_id: USUARIO_ID,
    })
    expect(findChain.lean).toHaveBeenCalled()
    expect(deleteTicketImage).toHaveBeenCalledWith(PUBLIC_ID)
    expect(Ticket.deleteOne).toHaveBeenCalledWith({
      _id: TICKET_ID,
      usuario_id: USUARIO_ID,
    })
  })

  it('devuelve 404 si el ticket no existe o es de otro usuario', async () => {
    mockFindOne(null)

    const response = await deleteTicket(TICKET_ID, OTRO_USUARIO_ID)

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Ticket no encontrado')
    expect(deleteTicketImage).not.toHaveBeenCalled()
    expect(Ticket.deleteOne).not.toHaveBeenCalled()
  })

  it('devuelve 400 si el id no es un ObjectId', async () => {
    const response = await deleteTicket('no-es-un-id')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El ticket no es válido')
    expect(Ticket.findOne).not.toHaveBeenCalled()
    expect(Ticket.deleteOne).not.toHaveBeenCalled()
  })

  it('devuelve 401 sin cookie de sesión', async () => {
    const response = await request(app)
      .delete(`/api/tickets/${TICKET_ID}`)
      .set('X-Requested-With', 'XMLHttpRequest')

    expect(response.status).toBe(401)
    expect(Ticket.findOne).not.toHaveBeenCalled()
  })

  it('devuelve 403 sin la cabecera CSRF', async () => {
    const response = await request(app)
      .delete(`/api/tickets/${TICKET_ID}`)
      .set('Cookie', cookieDe(USUARIO_ID))

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Solicitud no permitida')
    expect(Ticket.findOne).not.toHaveBeenCalled()
  })

  it('devuelve 502 si Cloudinary falla y no borra el documento', async () => {
    mockFindOne({
      _id: TICKET_ID,
      usuario_id: USUARIO_ID,
      cloudinary_public_id: PUBLIC_ID,
    })
    deleteTicketImage.mockRejectedValue(new Error('Cloudinary caído'))

    const response = await deleteTicket()

    expect(response.status).toBe(502)
    expect(response.body.error).toBe('No se pudo borrar la imagen')
    expect(Ticket.deleteOne).not.toHaveBeenCalled()
  })

  it('borra el documento si el ticket antiguo no tiene public_id', async () => {
    mockFindOne({
      _id: TICKET_ID,
      usuario_id: USUARIO_ID,
      cloudinary_public_id: undefined,
    })

    const response = await deleteTicket()

    expect(response.status).toBe(204)
    expect(deleteTicketImage).not.toHaveBeenCalled()
    expect(Ticket.deleteOne).toHaveBeenCalledWith({
      _id: TICKET_ID,
      usuario_id: USUARIO_ID,
    })
  })

  it('devuelve 500 si falla el borrado en MongoDB', async () => {
    mockFindOne({
      _id: TICKET_ID,
      usuario_id: USUARIO_ID,
      cloudinary_public_id: PUBLIC_ID,
    })
    Ticket.deleteOne.mockRejectedValue(new Error('MongoDB caído'))

    const response = await deleteTicket()

    expect(response.status).toBe(500)
    expect(response.body.error).toBe('Error interno del servidor')
  })
})
