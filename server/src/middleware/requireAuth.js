import { AUTH_COOKIE_NAME, verifyAuthToken } from '../auth/token.js'
import { toPublicUser, Usuario } from '../models/Usuario.js'

export async function requireAuth(request, response, next) {
  const token = request.cookies?.[AUTH_COOKIE_NAME]

  if (!token) {
    return response.status(401).json({ error: 'No autenticado' })
  }

  let payload
  try {
    payload = verifyAuthToken(token)
  } catch {
    return response.status(401).json({ error: 'No autenticado' })
  }

  try {
    const usuario = await Usuario.findPublicById(payload.sub)

    if (!usuario) {
      return response.status(401).json({ error: 'No autenticado' })
    }

    request.usuario = toPublicUser(usuario)
    return next()
  } catch (error) {
    return next(error)
  }
}
