const MAX_ATTEMPTS = 5
const WINDOW_MS = 15 * 60 * 1000
const MAX_TRACKED_KEYS = 500

const attempts = new Map()

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function keyFor(request) {
  return `${request.ip || 'sin-ip'}|${normalizeEmail(request.body?.email)}`
}

function pruneExpired(now) {
  if (attempts.size < MAX_TRACKED_KEYS) {
    return
  }

  for (const [key, entry] of attempts) {
    if (entry.expiresAt <= now) {
      attempts.delete(key)
    }
  }
}

export function checkLoginRateLimit(request) {
  const now = Date.now()
  pruneExpired(now)

  const key = keyFor(request)
  const entry = attempts.get(key)

  if (!entry || entry.expiresAt <= now) {
    if (entry) {
      attempts.delete(key)
    }
    return { bloqueado: false }
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return {
      bloqueado: true,
      retryAfter: Math.max(1, Math.ceil((entry.expiresAt - now) / 1000)),
    }
  }

  return { bloqueado: false }
}

export function registerFailedLogin(request) {
  const now = Date.now()
  const key = keyFor(request)
  const entry = attempts.get(key)

  if (!entry || entry.expiresAt <= now) {
    attempts.set(key, { count: 1, expiresAt: now + WINDOW_MS })
    return
  }

  entry.count += 1
}

export function clearLoginAttempts(request) {
  attempts.delete(keyFor(request))
}

export function resetLoginAttempts() {
  attempts.clear()
}
