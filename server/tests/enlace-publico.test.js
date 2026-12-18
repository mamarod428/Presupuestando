import { createHash } from 'node:crypto'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { AUTH_COOKIE_NAME, signAuthToken } from '../src/auth/token.js'
import { Presupuesto } from '../src/models/Presupuesto.js'
import { Usuario } from '../src/models/Usuario.js'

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
      findOneAndUpdate: vi.fn(),
    },
  }
})

const USUARIO_ID = '507f1f77bcf86cd799439011'
const OTRO_USUARIO_ID = '507f1f77bcf86cd799439099'
const PRESUPUESTO_ID = '507f1f77bcf86cd799439012'
const TOKEN = 'token-de-prueba-del-enlace-publico-1234567'

const presupuestoGuardado = {
  _id: PRESUPUESTO_ID,
  usuario_id: USUARIO_ID,
  nombre: 'Instalación de enchufes',
  cliente_nombre: 'Cliente Ejemplo',
  cliente_telefono: '600 987 654',
  conceptos: [
    { descripcion: 'Sustituir enchufe', cantidad: 2, precio_unitario_centimos: 1250 },
  ],
  total_centimos: 2500,
  estado: 'borrador',
  fecha_creacion: new Date('2026-12-08T12:00:00Z'),
  token_acceso_hash: createHash('sha256').update(TOKEN).digest('hex'),
  expira_en: new Date(Date.now() + 24 * 60 * 60 * 1000),
}

const app = createApp()

function cookieDe(usuarioId) {
  return `${AUTH_COOKIE_NAME}=${signAuthToken(usuarioId)}`
}

function postEnlace(id = PRESUPUESTO_ID, usuarioId = USUARIO_ID) {
  return request(app)
    .post(`/api/presupuestos/${id}/enlace`)
    .set('X-Requested-With', 'XMLHttpRequest')
    .set('Cookie', cookieDe(usuarioId))
    .send({})
}

function mockFindOne(presupuesto) {
  Presupuesto.findOne.mockReturnValue({
    lean: vi.fn().mockResolvedValue(presupuesto),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  Presupuesto.findOneAndUpdate.mockResolvedValue({ _id: PRESUPUESTO_ID })
  Usuario.findPublicById.mockImplementation(async (id) => ({
    _id: id,
    email: 'tecnico@example.com',
    nombre_fiscal: 'Técnico Ejemplo',
    telefono: '600 123 456',
    password_hash: 'hash-que-nunca-debe-salir',
  }))
})

describe('POST /api/presupuestos/:id/enlace', () => {
  it('guarda el SHA-256 del token con caducidad de 7 días y devuelve la URL pública', async () => {
    const antes = Date.now()

    const response = await postEnlace()

    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toContain('no-store')

    const { token, url_publica: urlPublica, expira_en: expiraEn } = response.body
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    // La URL sale de CLIENT_ORIGIN (primer origen), no del host de la API.
    expect(urlPublica).toBe(`http://localhost:5173/p/${token}`)
    expect(response.body.token_acceso_hash).toBeUndefined()

    const [filtro, actualizacion] = Presupuesto.findOneAndUpdate.mock.calls[0]
    expect(filtro).toEqual({ _id: PRESUPUESTO_ID, usuario_id: USUARIO_ID })

    const hashEsperado = createHash('sha256').update(token).digest('hex')
    expect(actualizacion.$set.token_acceso_hash).toBe(hashEsperado)
    expect(actualizacion.$set.token_acceso_hash).not.toBe(token)

    const sieteDias = 7 * 24 * 60 * 60 * 1000
    const expiraGuardado = actualizacion.$set.expira_en.getTime()
    expect(expiraGuardado).toBeGreaterThanOrEqual(antes + sieteDias - 5000)
    expect(expiraGuardado).toBeLessThanOrEqual(Date.now() + sieteDias + 5000)
    expect(new Date(expiraEn).getTime()).toBe(expiraGuardado)
  })

  it('devuelve 401 sin cookie de sesión y no genera nada', async () => {
    const response = await request(app)
      .post(`/api/presupuestos/${PRESUPUESTO_ID}/enlace`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({})

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
    expect(Presupuesto.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 403 sin la cabecera CSRF', async () => {
    const response = await request(app)
      .post(`/api/presupuestos/${PRESUPUESTO_ID}/enlace`)
      .set('Cookie', cookieDe(USUARIO_ID))
      .send({})

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Solicitud no permitida')
    expect(Presupuesto.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 400 si el id no es un ObjectId', async () => {
    const response = await postEnlace('no-es-un-id')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('El presupuesto no es válido')
    expect(Presupuesto.findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('devuelve 404 si el presupuesto es de otro usuario (anti-IDOR)', async () => {
    Presupuesto.findOneAndUpdate.mockResolvedValue(null)

    const response = await postEnlace(PRESUPUESTO_ID, OTRO_USUARIO_ID)

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Presupuesto no encontrado')
    expect(Presupuesto.findOneAndUpdate.mock.calls[0][0]).toEqual({
      _id: PRESUPUESTO_ID,
      usuario_id: OTRO_USUARIO_ID,
    })
  })
})

describe('GET /api/presupuestos/public/:token', () => {
  it('devuelve 200 sin sesión y solo con datos públicos del presupuesto y del técnico', async () => {
    mockFindOne(presupuestoGuardado)

    const response = await request(app).get(
      `/api/presupuestos/public/${TOKEN}`,
    )

    expect(response.status).toBe(200)
    expect(response.headers['referrer-policy']).toBe('no-referrer')
    expect(response.headers['cache-control']).toContain('no-store')

    expect(Presupuesto.findOne).toHaveBeenCalledWith({
      token_acceso_hash: createHash('sha256').update(TOKEN).digest('hex'),
    })

    expect(response.body.presupuesto).toMatchObject({
      id: PRESUPUESTO_ID,
      nombre: 'Instalación de enchufes',
      cliente_nombre: 'Cliente Ejemplo',
      total_centimos: 2500,
      estado: 'borrador',
    })
    expect(response.body.presupuesto.cliente_telefono).toBeUndefined()
    expect(response.body.presupuesto.usuario_id).toBeUndefined()
    expect(response.body.presupuesto.token_acceso_hash).toBeUndefined()
    expect(response.body.presupuesto._id).toBeUndefined()

    expect(response.body.tecnico).toEqual({
      nombre_fiscal: 'Técnico Ejemplo',
      telefono: '600 123 456',
    })

    const cuerpo = JSON.stringify(response.body)
    expect(cuerpo).not.toContain('tecnico@example.com')
    expect(cuerpo).not.toContain(presupuestoGuardado.token_acceso_hash)
    expect(cuerpo).not.toContain('600 987 654')
  })

  it('serializa nombre vacío si el documento antiguo no tiene nombre', async () => {
    mockFindOne({ ...presupuestoGuardado, nombre: undefined })

    const response = await request(app).get(
      `/api/presupuestos/public/${TOKEN}`,
    )

    expect(response.status).toBe(200)
    expect(response.body.presupuesto.nombre).toBe('')
  })

  it('devuelve 404 si el token no existe', async () => {
    mockFindOne(null)

    const response = await request(app).get(
      '/api/presupuestos/public/token-que-no-existe',
    )

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Presupuesto no encontrado')
    expect(response.headers['referrer-policy']).toBe('no-referrer')
  })

  it('devuelve 410 si el enlace ha caducado', async () => {
    mockFindOne({
      ...presupuestoGuardado,
      expira_en: new Date(Date.now() - 1000),
    })

    const response = await request(app).get(
      `/api/presupuestos/public/${TOKEN}`,
    )

    expect(response.status).toBe(410)
    expect(response.body.error).toBe('Enlace caducado')
    expect(response.body.presupuesto).toBeUndefined()
  })
})
