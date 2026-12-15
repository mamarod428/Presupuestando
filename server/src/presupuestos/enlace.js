import { createHash, randomBytes } from 'node:crypto'

// Caducidad del enlace público de solo lectura (decisión #96).
export const DIAS_ENLACE_PUBLICO = 7

const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000
const ORIGEN_POR_DEFECTO = 'http://localhost:5173'

// Token opaco de 32 bytes aleatorios (43 caracteres `base64url`).
export function generarTokenAcceso() {
  return randomBytes(32).toString('base64url')
}

// En la base de datos solo se guarda el SHA-256 del token, nunca el token.
export function hashTokenAcceso(token) {
  return createHash('sha256').update(String(token)).digest('hex')
}

export function calcularExpiracion(desde = new Date()) {
  return new Date(
    desde.getTime() + DIAS_ENLACE_PUBLICO * MILISEGUNDOS_POR_DIA,
  )
}

// La URL pública se construye desde el origen del cliente (`CLIENT_ORIGIN`),
// nunca desde el host interno de la API (Render): al compartirla por WhatsApp
// el cliente debe llegar a Vercel. `CLIENT_ORIGIN` puede ser una lista; en
// producción es la URL única del cliente, así que se toma el primer origen.
export function construirUrlPublica(token) {
  const configurado = process.env.CLIENT_ORIGIN

  const origen = (configurado ?? '')
    .split(',')
    .map((parte) => parte.trim().replace(/\/+$/, ''))
    .filter(Boolean)[0]

  return `${origen || ORIGEN_POR_DEFECTO}/p/${token}`
}
