import { Router } from 'express'
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  registerFailedLogin,
} from '../auth/loginLimiter.js'
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  verifyPassword,
} from '../auth/password.js'
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../auth/token.js'
import {
  formatValidationErrors,
  loginSchema,
  registerSchema,
} from '../auth/validation.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { toPublicUser, Usuario } from '../models/Usuario.js'

export const authRouter = Router()

authRouter.post('/register', async (request, response) => {
  const parsed = registerSchema.safeParse(request.body)

  if (!parsed.success) {
    return response.status(400).json({
      error: 'Datos no válidos',
      detalles: formatValidationErrors(parsed.error),
    })
  }

  const { email, password, nombre_fiscal, telefono } = parsed.data

  try {
    const password_hash = await hashPassword(password)
    const usuario = await Usuario.create({
      email,
      password_hash,
      nombre_fiscal,
      telefono,
    })

    return response.status(201).json({ usuario: toPublicUser(usuario) })
  } catch (error) {
    if (error?.code === 11000) {
      return response
        .status(409)
        .json({ error: 'Ya existe una cuenta con ese email' })
    }

    throw error
  }
})

authRouter.post('/login', async (request, response) => {
  const parsed = loginSchema.safeParse(request.body)

  if (!parsed.success) {
    return response.status(400).json({
      error: 'Datos no válidos',
      detalles: formatValidationErrors(parsed.error),
    })
  }

  const limite = checkLoginRateLimit(request)
  if (limite.bloqueado) {
    response.set('Retry-After', String(limite.retryAfter))
    return response.status(429).json({
      error: 'Demasiados intentos. Espera unos minutos antes de volver a probar',
    })
  }

  const { email, password } = parsed.data
  const usuario = await Usuario.findByEmailWithPassword(email)
  const passwordHash = usuario?.password_hash || DUMMY_PASSWORD_HASH
  const passwordCorrecta = await verifyPassword(password, passwordHash)

  if (!usuario || !passwordCorrecta) {
    registerFailedLogin(request)
    return response
      .status(401)
      .json({ error: 'Email o contraseña incorrectos' })
  }

  clearLoginAttempts(request)
  setAuthCookie(response, signAuthToken(usuario._id))

  return response.status(200).json({ usuario: toPublicUser(usuario) })
})

authRouter.post('/logout', (_request, response) => {
  clearAuthCookie(response)
  return response.status(204).end()
})

authRouter.get('/me', requireAuth, (request, response) => {
  return response.status(200).json({ usuario: request.usuario })
})
