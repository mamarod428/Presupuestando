import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { AUTH_COOKIE_NAME, signAuthToken } from '../src/auth/token.js'
import { Presupuesto } from '../src/models/Presupuesto.js'
import { Ticket } from '../src/models/Ticket.js'
import { Usuario } from '../src/models/Usuario.js'
import { MAX_PRESUPUESTOS_RESPUESTA } from '../src/presupuestos/config.js'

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
      create: vi.fn(),
      find: vi.fn(),
      findOne: vi.fn(),
    },
  }
})

vi.mock('../src/models/Ticket.js', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    Ticket: {
      find: vi.fn(),
    },
  }
})

const USUARIO_ID = '507f1f77bcf86cd799439011'
const OTRO_USUARIO_ID = '507f1f77bcf86cd799439099'
const PRESUPUESTO_ID = '507f1f77bcf86cd799439012'
const TICKET_ID = '507f1f77bcf86cd799439013'
const IMAGE_URL =
  'https://res.cloudinary.com/demo/image/upload/v1/presupuestando/tickets/ticket.jpg'
const PUBLIC_ID = 'presupuestando/tickets/ticket'
const FECHA_SUBIDA = '2026-12-06T10:00:00.000Z'

const presupuestoValido = {
  cliente_nombre: 'Cliente Ejemplo',
  cliente_telefono: '600 987 654',
  conceptos: [
    { descripcion: 'Sustituir enchufe', cantidad: 2, precio_unitario_centimos: 1250 },
    { descripcion: 'Cable 2,5 mm', cantidad: 1, precio_unitario_centimos: 990 },
  ],
}

const TOTAL_ESPERADO = 2 * 1250 + 1 * 990 // 3490 céntimos

const app = createApp()

function cookieDe(usuarioId) {
  return `${AUTH_COOKIE_NAME}=${signAuthToken(usuarioId)}`
}

function postPresupuestos(cuerpo, usuarioId = USUARIO_ID) {
  return request(app)
    .post('/api/presupuestos')
    .set('X-Requested-With', 'XMLHttpRequest')
    .set('Cookie', cookieDe(usuarioId))
    .send(cuerpo)
}

function getPresupuestos(usuarioId = USUARIO_ID) {
  return request(app).get('/api/presupuestos').set('Cookie', cookieDe(usuarioId))
}

function getDetallePresupuesto(id, usuarioId = USUARIO_ID) {
  return request(app)
    .get(`/api/presupuestos/${id}`)
    .set('Cookie', cookieDe(usuarioId))
}

function mockFindOne(presupuesto) {
  Presupuesto.findOne.mockReturnValue({
    lean: vi.fn().mockResolvedValue(presupuesto),
  })
}

function mockTicketFind(tickets) {
  const findChain = {
    sort: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(tickets),
  }

  Ticket.find.mockReturnValue(findChain)

  return findChain
}

beforeEach(() => {
  vi.clearAllMocks()
  Usuario.findPublicById.mockImplementation(async (id) => ({
    _id: id,
    email: 'tecnico@example.com',
    nombre_fiscal: 'Técnico Ejemplo',
    telefono: '600 123 456',
  }))
})

describe('POST /api/presupuestos', () => {
  it('crea el presupuesto con el total calculado y devuelve 201', async () => {
    Presupuesto.create.mockImplementation(async (datos) => ({
      _id: PRESUPUESTO_ID,
      estado: 'borrador',
      fecha_creacion: new Date('2026-12-08T12:00:00Z'),
      ...datos,
    }))

    const response = await postPresupuestos(presupuestoValido)

    expect(response.status).toBe(201)
    expect(response.body.presupuesto.usuario_id).toBe(USUARIO_ID)
    expect(response.body.presupuesto.total_centimos).toBe(TOTAL_ESPERADO)
    expect(response.body.presupuesto.estado).toBe('borrador')
    expect(response.body.presupuesto._id).toBeUndefined()

    const datosGuardados = Presupuesto.create.mock.calls[0][0]
    expect(datosGuardados.usuario_id).toBe(USUARIO_ID)
    expect(datosGuardados.total_centimos).toBe(TOTAL_ESPERADO)
    // El estado no lo envía el servidor a create: lo fija el modelo.
    expect(datosGuardados.estado).toBeUndefined()
  })

  it('guarda el nombre recortado y lo devuelve en la respuesta', async () => {
    Presupuesto.create.mockImplementation(async (datos) => ({
      _id: PRESUPUESTO_ID,
      estado: 'borrador',
      fecha_creacion: new Date('2026-12-08T12:00:00Z'),
      ...datos,
    }))

    const response = await postPresupuestos({
      ...presupuestoValido,
      nombre: '  Instalación de enchufes  ',
    })

    expect(response.status).toBe(201)
    expect(response.body.presupuesto.nombre).toBe('Instalación de enchufes')
    expect(Presupuesto.create.mock.calls[0][0].nombre).toBe(
      'Instalación de enchufes',
    )
  })

  it('crea sin nombre (documentos antiguos) y serializa nombre vacío', async () => {
    Presupuesto.create.mockImplementation(async (datos) => ({
      _id: PRESUPUESTO_ID,
      estado: 'borrador',
      fecha_creacion: new Date('2026-12-08T12:00:00Z'),
      ...datos,
    }))

    const response = await postPresupuestos(presupuestoValido)

    expect(response.status).toBe(201)
    expect(response.body.presupuesto.nombre).toBe('')
  })

  it('devuelve 400 si el nombre supera los 120 caracteres', async () => {
    const response = await postPresupuestos({
      ...presupuestoValido,
      nombre: 'x'.repeat(121),
    })

    expect(response.status).toBe(400)
    expect(response.body.detalles.nombre).toBeDefined()
    expect(Presupuesto.create).not.toHaveBeenCalled()
  })

  it('devuelve 401 sin cookie de sesión y no crea nada', async () => {
    const response = await request(app)
      .post('/api/presupuestos')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send(presupuestoValido)

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Presupuesto.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 con cantidad 0 y no crea nada', async () => {
    const response = await postPresupuestos({
      ...presupuestoValido,
      conceptos: [
        {
          descripcion: 'Sustituir enchufe',
          cantidad: 0,
          precio_unitario_centimos: 1250,
        },
      ],
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Datos no válidos')
    expect(response.body.detalles['conceptos.0.cantidad']).toBeDefined()
    expect(Presupuesto.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 con precio negativo y no crea nada', async () => {
    const response = await postPresupuestos({
      ...presupuestoValido,
      conceptos: [
        {
          descripcion: 'Sustituir enchufe',
          cantidad: 1,
          precio_unitario_centimos: -100,
        },
      ],
    })

    expect(response.status).toBe(400)
    expect(
      response.body.detalles['conceptos.0.precio_unitario_centimos'],
    ).toBeDefined()
    expect(Presupuesto.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 sin conceptos y no crea nada', async () => {
    const response = await postPresupuestos({
      cliente_nombre: 'Cliente Ejemplo',
      cliente_telefono: '600 987 654',
      conceptos: [],
    })

    expect(response.status).toBe(400)
    expect(response.body.detalles.conceptos).toBeDefined()
    expect(Presupuesto.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 si el cliente inyecta total_centimos o estado', async () => {
    const response = await postPresupuestos({
      ...presupuestoValido,
      total_centimos: 1,
      estado: 'aceptado',
    })

    expect(response.status).toBe(400)
    expect(response.body.detalles.general).toBe(
      'La petición contiene campos no permitidos',
    )
    expect(Presupuesto.create).not.toHaveBeenCalled()
  })

  it('devuelve 403 sin la cabecera CSRF', async () => {
    const response = await request(app)
      .post('/api/presupuestos')
      .set('Cookie', cookieDe(USUARIO_ID))
      .send(presupuestoValido)

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Solicitud no permitida')
    expect(Presupuesto.create).not.toHaveBeenCalled()
  })
})

describe('GET /api/presupuestos', () => {
  it('lista solo los presupuestos del técnico autenticado, por fecha descendente', async () => {
    const findChain = {
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([
        {
          _id: PRESUPUESTO_ID,
          usuario_id: OTRO_USUARIO_ID,
          ...presupuestoValido,
          total_centimos: TOTAL_ESPERADO,
          estado: 'borrador',
          fecha_creacion: new Date('2026-12-08T12:00:00Z'),
        },
      ]),
    }
    Presupuesto.find.mockReturnValue(findChain)

    const response = await getPresupuestos(OTRO_USUARIO_ID)

    expect(response.status).toBe(200)
    // El filtro siempre usa el usuario de la cookie, nunca un parámetro.
    expect(Presupuesto.find).toHaveBeenCalledWith({
      usuario_id: OTRO_USUARIO_ID,
    })
    expect(findChain.sort).toHaveBeenCalledWith({ fecha_creacion: -1 })
    expect(findChain.limit).toHaveBeenCalledWith(MAX_PRESUPUESTOS_RESPUESTA)

    expect(response.body.presupuestos).toHaveLength(1)
    expect(response.body.presupuestos[0].id).toBe(PRESUPUESTO_ID)
    expect(response.body.presupuestos[0].usuario_id).toBe(OTRO_USUARIO_ID)
    expect(response.body.presupuestos[0]._id).toBeUndefined()
  })

  it('devuelve 401 sin cookie de sesión', async () => {
    const response = await request(app).get('/api/presupuestos')

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Presupuesto.find).not.toHaveBeenCalled()
  })

  it('devuelve 401 si el usuario de la sesión ya no existe', async () => {
    Usuario.findPublicById.mockResolvedValue(null)

    const response = await getPresupuestos()

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Presupuesto.find).not.toHaveBeenCalled()
  })
})

describe('GET /api/presupuestos/:id', () => {
  it('devuelve 200 con el presupuesto y sus tickets públicos del técnico', async () => {
    mockFindOne({
      _id: PRESUPUESTO_ID,
      usuario_id: USUARIO_ID,
      ...presupuestoValido,
      total_centimos: TOTAL_ESPERADO,
      estado: 'borrador',
      fecha_creacion: new Date('2026-12-08T12:00:00Z'),
    })

    const findChain = mockTicketFind([
      {
        _id: TICKET_ID,
        usuario_id: USUARIO_ID,
        presupuesto_id: PRESUPUESTO_ID,
        url_imagen: IMAGE_URL,
        cloudinary_public_id: PUBLIC_ID,
        fecha_subida: new Date(FECHA_SUBIDA),
      },
    ])

    const response = await getDetallePresupuesto(PRESUPUESTO_ID)

    expect(response.status).toBe(200)
    expect(Presupuesto.findOne).toHaveBeenCalledWith({
      _id: PRESUPUESTO_ID,
      usuario_id: USUARIO_ID,
    })
    expect(Ticket.find).toHaveBeenCalledWith({
      presupuesto_id: PRESUPUESTO_ID,
      usuario_id: USUARIO_ID,
    })
    expect(findChain.sort).toHaveBeenCalledWith({ fecha_subida: -1 })

    expect(response.body.presupuesto.id).toBe(PRESUPUESTO_ID)
    expect(response.body.presupuesto.total_centimos).toBe(TOTAL_ESPERADO)
    expect(response.body.presupuesto._id).toBeUndefined()
    expect(response.body.tickets).toEqual([
      {
        id: TICKET_ID,
        usuario_id: USUARIO_ID,
        presupuesto_id: PRESUPUESTO_ID,
        url_imagen: IMAGE_URL,
        fecha_subida: FECHA_SUBIDA,
      },
    ])
    expect(response.body.tickets[0].cloudinary_public_id).toBeUndefined()
  })

  it('devuelve 400 si el id no es un ObjectId', async () => {
    const response = await getDetallePresupuesto('no-es-un-id')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El presupuesto no es válido')
    expect(Presupuesto.findOne).not.toHaveBeenCalled()
    expect(Ticket.find).not.toHaveBeenCalled()
  })

  it('devuelve 404 si el presupuesto no existe', async () => {
    mockFindOne(null)

    const response = await getDetallePresupuesto(PRESUPUESTO_ID)

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Presupuesto no encontrado')
    expect(Ticket.find).not.toHaveBeenCalled()
  })

  it('devuelve 404 si el presupuesto es de otro usuario', async () => {
    mockFindOne(null)

    const response = await getDetallePresupuesto(
      PRESUPUESTO_ID,
      OTRO_USUARIO_ID,
    )

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Presupuesto no encontrado')
    expect(Presupuesto.findOne).toHaveBeenCalledWith({
      _id: PRESUPUESTO_ID,
      usuario_id: OTRO_USUARIO_ID,
    })
    expect(Ticket.find).not.toHaveBeenCalled()
  })

  it('devuelve 401 sin cookie de sesión', async () => {
    const response = await request(app).get(
      `/api/presupuestos/${PRESUPUESTO_ID}`,
    )

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Presupuesto.findOne).not.toHaveBeenCalled()
    expect(Ticket.find).not.toHaveBeenCalled()
  })
})
