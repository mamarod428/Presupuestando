import { createApp } from './app.js'
import { assertAuthConfig } from './auth/token.js'
import { connectDb } from './db.js'

const DEFAULT_PORT = 3000
const port = Number.parseInt(process.env.PORT, 10) || DEFAULT_PORT
const mongoUri = process.env.MONGODB_URI

try {
  assertAuthConfig()
} catch (error) {
  console.error(`[auth] ${error.message}`)
  process.exit(1)
}

const app = createApp()

app.listen(port, () => {
  console.log(`[server] API escuchando en http://localhost:${port}`)
})

if (!mongoUri) {
  console.error('[db] MONGODB_URI no está definida; /api/health devolverá 503')
} else {
  connectDb(mongoUri)
    .then(() => console.log('[db] conectado a MongoDB'))
    .catch((error) => {
      console.error(`[db] no se pudo conectar a MongoDB: ${error.message}`)
    })
}
