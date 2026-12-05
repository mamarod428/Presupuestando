const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]

function getAllowedOrigins() {
  const configured = process.env.CLIENT_ORIGIN

  if (!configured) {
    return DEFAULT_ALLOWED_ORIGINS
  }

  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export function csrfProtection(request, response, next) {
  if (SAFE_METHODS.has(request.method)) {
    return next()
  }

  if (request.get('x-requested-with') !== 'XMLHttpRequest') {
    return response.status(403).json({ error: 'Solicitud no permitida' })
  }

  const origin = request.get('origin')
  if (origin && !getAllowedOrigins().includes(origin)) {
    return response.status(403).json({ error: 'Origen no permitido' })
  }

  return next()
}
