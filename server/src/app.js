import express from 'express'
import { isDbConnected } from './db.js'

export function createApp() {
  const app = express()

  app.use(express.json())

  app.get('/api/health', (req, res) => {
    if (!isDbConnected()) {
      return res.status(503).json({ status: 'error', db: 'disconnected' })
    }

    return res.status(200).json({ status: 'ok', db: 'connected' })
  })

  return app
}
