import bcrypt from 'bcrypt'
import request from 'supertest'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { resetLoginAttempts } from '../src/auth/loginLimiter.js'
import { Usuario } from '../src/models/Usuario.js'

vi.mock('../src/models/Usuario.js', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    Usuario: {
      create: vi.fn(),
      findByEmailWithPassword: vi.fn(),
      findPublicById: vi.fn(),
    },
  }
})

const USUARIO_ID = '507f1f77bcf86cd799439011'
const PASSWORD = 'Secreta123'

const registroValido = {
  email: 'tecnico@example.com',
  password: PASSWORD,
  nombre_fiscal: 'Técnico Ejemplo',
  telefono: '600 123 456',
}

const usuarioPublico = {
  id: USUARIO_ID,
  email: registroValido.email,
  nombre_fiscal: registroValido.nombre_fiscal,
  telefono: registroValido.telefono,
}

let passwordHash

const app = createApp()

function postAuth(ruta, cuerpo) {
  return request(app)
    .post(ruta)
    .set('X-Requested-With', 'XMLHttpRequest')
    .send(cuerpo)
}

function usuarioConHash(extra = {}) {
  return {
    _id: USUARIO_ID,
    email: registroValido.email,
    password_hash: passwordHash,
    nombre_fiscal: registroValido.nombre_fiscal,
    telefono: registroValido.telefono,
    ...extra,
  }
}

beforeAll(async () => {
  passwordHash = await bcrypt.hash(PASSWORD, 4)
})

beforeEach(() => {
  vi.clearAllMocks()
  resetLoginAttempts()
})

describe('POST /api/auth/register', () => {
  it('crea el usuario con hash bcrypt y devuelve 201 sin password_hash', async () => {
    Usuario.create.mockImplementation(async (datos) => ({
      _id: USUARIO_ID,
      ...datos,
    }))

    const response = await postAuth('/api/auth/register', registroValido)

    expect(response.status).toBe(201)
    expect(response.body.usuario).toEqual(usuarioPublico)
    expect(response.body.usuario.password_hash).toBeUndefined()

    const datosGuardados = Usuario.create.mock.calls[0][0]
    expect(datosGuardados.password_hash).not.toBe(PASSWORD)
    expect(await bcrypt.compare(PASSWORD, datosGuardados.password_hash)).toBe(
      true,
    )
  })

  it('devuelve 400 si los datos no son válidos y no llama a create', async () => {
    const response = await postAuth('/api/auth/register', {
      ...registroValido,
      email: 'no-es-un-email',
      password: 'corta',
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Datos no válidos')
    expect(response.body.detalles.email).toBeDefined()
    expect(response.body.detalles.password).toBeDefined()
    expect(Usuario.create).not.toHaveBeenCalled()
  })

  it('devuelve 400 si se envían campos no permitidos', async () => {
    const response = await postAuth('/api/auth/register', {
      ...registroValido,
      rol: 'admin',
    })

    expect(response.status).toBe(400)
    expect(response.body.detalles.general).toBe(
      'La petición contiene campos no permitidos',
    )
    expect(Usuario.create).not.toHaveBeenCalled()
  })

  it('devuelve 409 si el email ya existe', async () => {
    Usuario.create.mockRejectedValue({ code: 11000 })

    const response = await postAuth('/api/auth/register', registroValido)

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('Ya existe una cuenta con ese email')
  })

  it('devuelve 403 sin la cabecera CSRF', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(registroValido)

    expect(response.status).toBe(403)
    expect(response.body.error).toBe('Solicitud no permitida')
  })

  it('devuelve 400 si el JSON está mal formado', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('X-Requested-With', 'XMLHttpRequest')
      .set('Content-Type', 'application/json')
      .send('{"email":')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Solicitud no válida')
  })
})

describe('POST /api/auth/login', () => {
  it('valida las credenciales, establece la cookie HttpOnly y devuelve 200', async () => {
    Usuario.findByEmailWithPassword.mockResolvedValue(usuarioConHash())

    const response = await postAuth('/api/auth/login', {
      email: registroValido.email,
      password: PASSWORD,
    })

    expect(response.status).toBe(200)
    expect(response.body.usuario).toEqual(usuarioPublico)

    const cookie = response.headers['set-cookie'][0]
    expect(cookie).toContain('presupuestando_session=')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).not.toContain('Secure')
  })

  it('marca la cookie como Secure cuando NODE_ENV es production', async () => {
    const entornoAnterior = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    Usuario.findByEmailWithPassword.mockResolvedValue(usuarioConHash())

    try {
      const response = await postAuth('/api/auth/login', {
        email: registroValido.email,
        password: PASSWORD,
      })

      expect(response.status).toBe(200)
      expect(response.headers['set-cookie'][0]).toContain('Secure')
    } finally {
      process.env.NODE_ENV = entornoAnterior
    }
  })

  it('devuelve 401 genérico si la contraseña es incorrecta y no pone cookie', async () => {
    Usuario.findByEmailWithPassword.mockResolvedValue(usuarioConHash())

    const response = await postAuth('/api/auth/login', {
      email: registroValido.email,
      password: 'PasswordIncorrecta',
    })

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('Email o contraseña incorrectos')
    expect(response.headers['set-cookie']).toBeUndefined()
  })

  it('devuelve el mismo 401 si el email no existe', async () => {
    Usuario.findByEmailWithPassword.mockResolvedValue(null)

    const response = await postAuth('/api/auth/login', {
      email: 'noexiste@example.com',
      password: PASSWORD,
    })

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('Email o contraseña incorrectos')
  })

  it('devuelve 400 si faltan datos', async () => {
    const response = await postAuth('/api/auth/login', {
      email: registroValido.email,
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Datos no válidos')
    expect(Usuario.findByEmailWithPassword).not.toHaveBeenCalled()
  })

  it('devuelve 429 después de cinco intentos fallidos', async () => {
    Usuario.findByEmailWithPassword.mockResolvedValue(usuarioConHash())

    for (let intento = 0; intento < 5; intento += 1) {
      const response = await postAuth('/api/auth/login', {
        email: registroValido.email,
        password: 'PasswordIncorrecta',
      })
      expect(response.status).toBe(401)
    }

    const response = await postAuth('/api/auth/login', {
      email: registroValido.email,
      password: 'PasswordIncorrecta',
    })

    expect(response.status).toBe(429)
    expect(response.headers['retry-after']).toBeDefined()
    expect(response.body.error).toContain('Demasiados intentos')
  })
})

describe('GET /api/auth/me', () => {
  it('devuelve 401 sin cookie de sesión', async () => {
    const response = await request(app).get('/api/auth/me')

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
  })

  it('devuelve 401 con una cookie manipulada', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'presupuestando_session=token-invalido')

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('No autenticado')
  })

  it('devuelve el usuario autenticado sin password_hash', async () => {
    const agent = request.agent(app)
    Usuario.findByEmailWithPassword.mockResolvedValue(usuarioConHash())
    Usuario.findPublicById.mockResolvedValue({
      _id: USUARIO_ID,
      email: registroValido.email,
      nombre_fiscal: registroValido.nombre_fiscal,
      telefono: registroValido.telefono,
    })

    await agent
      .post('/api/auth/login')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ email: registroValido.email, password: PASSWORD })
      .expect(200)

    const response = await agent.get('/api/auth/me')

    expect(response.status).toBe(200)
    expect(response.body.usuario).toEqual(usuarioPublico)
    expect(response.body.usuario.password_hash).toBeUndefined()
  })
})

describe('POST /api/auth/logout', () => {
  it('borra la cookie y devuelve 204', async () => {
    const agent = request.agent(app)
    Usuario.findByEmailWithPassword.mockResolvedValue(usuarioConHash())

    await agent
      .post('/api/auth/login')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ email: registroValido.email, password: PASSWORD })
      .expect(200)

    const response = await agent
      .post('/api/auth/logout')
      .set('X-Requested-With', 'XMLHttpRequest')

    expect(response.status).toBe(204)
    const cookie = response.headers['set-cookie'][0]
    expect(cookie).toContain('presupuestando_session=;')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(401)
  })
})
