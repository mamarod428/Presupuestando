import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'

vi.mock('mongoose', () => ({
  default: {
    connection: {
      readyState: 0,
    },
  },
}))

describe('GET /api/health', () => {
  beforeEach(() => {
    mongoose.connection.readyState = 0
  })

  it('devuelve 200 cuando MongoDB está conectado', async () => {
    mongoose.connection.readyState = 1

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
