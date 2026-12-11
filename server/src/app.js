import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { isDbConnected } from './db.js'
import { csrfProtection } from './middleware/csrf.js'
import { authRouter } from './routes/auth.js'
import { presupuestosRouter } from './routes/presupuestos.js'
import { ticketsRouter } from './routes/tickets.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')

  // Render termina TLS en un único proxy delante de la API. Sin esto, el
  // limitador de login vería la IP del proxy y no la del cliente.
  if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1)
  }

  app.use(helmet())
  app.use(express.json({ limit: '10kb' }))
  app.use(cookieParser())
  app.use('/api', csrfProtection)

  app.get('/api/health', (req, res) => {
    if (!isDbConnected()) {
      return res.status(503).json({ status: 'error', db: 'disconnected' })
    }

    return res.status(200).json({ status: 'ok', db: 'connected' })
  })

  app.use('/api/auth', authRouter)
  app.use('/api/presupuestos', presupuestosRouter)
  app.use('/api/tickets', ticketsRouter)

  app.use((req, res) => {
    return res.status(404).json({ error: 'Ruta no encontrada' })
  })

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error)
    }

    const status =
      Number.isInteger(error.status) && error.status >= 400 && error.status < 600
        ? error.status
        : 500

    if (status >= 500) {
      console.error(`[api] ${error.message}`)
    }

    return res.status(status).json({
      error:
        status >= 500
          ? 'Error interno del servidor'
          : 'Solicitud no válida',
    })
  })

  return app
}
