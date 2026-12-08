import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { isDbConnected } from '../src/db.js'

vi.mock('../src/db.js', () => ({
  isDbConnected: vi.fn(),
}))

describe('GET /api/health', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isDbConnected.mockReturnValue(false)
  })

  it('devuelve 200 cuando MongoDB está conectado', async () => {
    isDbConnected.mockReturnValue(true)

    const response = await request(createApp()).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok', db: 'connected' })
  })

  it('devuelve 503 cuando MongoDB no está conectado', async () => {
    const response = await request(createApp()).get('/api/health')

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ status: 'error', db: 'disconnected' })
  })
})
