import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App.jsx'

describe('Portada (App)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('muestra "La API responde y MongoDB también" cuando /api/health responde 200', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }))

    render(<App />)

    expect(await screen.findByText('La API responde y MongoDB también')).toBeInTheDocument()
  })

  it('muestra "La API responde, pero MongoDB no está disponible" cuando /api/health responde 503', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))

    render(<App />)

    expect(await screen.findByText('La API responde, pero MongoDB no está disponible')).toBeInTheDocument()
  })

  it('muestra "No se ha podido consultar la API" cuando la petición a /api/health falla', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('API caída')))

    render(<App />)

    expect(await screen.findByText('No se ha podido consultar la API')).toBeInTheDocument()
  })
})
