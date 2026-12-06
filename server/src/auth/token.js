import jwt from 'jsonwebtoken'

export const AUTH_COOKIE_NAME = 'presupuestando_session'
export const MIN_JWT_SECRET_LENGTH = 32

const JWT_ISSUER = 'presupuestando'
const JWT_ALGORITHM = 'HS256'
const TOKEN_TTL = '2h'
const TOKEN_TTL_MS = 2 * 60 * 60 * 1000

function getJwtSecret() {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET no está definida o tiene menos de ${MIN_JWT_SECRET_LENGTH} caracteres`,
    )
  }

  return secret
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: TOKEN_TTL_MS,
  }
}

export function assertAuthConfig() {
  getJwtSecret()
}

export function signAuthToken(userId) {
  return jwt.sign({}, getJwtSecret(), {
    subject: String(userId),
    expiresIn: TOKEN_TTL,
    algorithm: JWT_ALGORITHM,
    issuer: JWT_ISSUER,
  })
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
  })
}

export function setAuthCookie(response, token) {
  response.cookie(AUTH_COOKIE_NAME, token, getCookieOptions())
}

export function clearAuthCookie(response) {
  const { httpOnly, sameSite, secure, path } = getCookieOptions()
  response.clearCookie(AUTH_COOKIE_NAME, { httpOnly, sameSite, secure, path })
}
