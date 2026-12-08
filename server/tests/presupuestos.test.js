import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { AUTH_COOKIE_NAME, signAuthToken } from '../src/auth/token.js'
import { Presupuesto } from '../src/models/Presupuesto.js'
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
    },
  }
})

const USUARIO_ID = '507f1f77bcf86cd799439011'
const OTRO_USUARIO_ID = '507f1f77bcf86cd799439099'
const PRESUPUESTO_ID = '507f1f77bcf86cd799439012'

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
