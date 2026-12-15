import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App.jsx'

vi.mock('./pages/TicketsPage.jsx', () => ({
  default: () => <p>Pantalla de tickets</p>,
}))

function renderApp(ruta = '/') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
}

describe('Portada (App)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('muestra "La API responde y MongoDB también" cuando /api/health responde 200', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }))

    renderApp()

    expect(
      await screen.findByText('La API responde y MongoDB también'),
    ).toBeInTheDocument()
  })

  it('muestra "La API responde, pero MongoDB no está disponible" cuando /api/health responde 503', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))

    renderApp()

    expect(
      await screen.findByText(
        'La API responde, pero MongoDB no está disponible',
      ),
    ).toBeInTheDocument()
  })

  it('muestra "No se ha podido consultar la API" cuando la petición a /api/health falla', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('API caída')))

    renderApp()

    expect(
      await screen.findByText('No se ha podido consultar la API'),
    ).toBeInTheDocument()
  })

  it('muestra el formulario de inicio de sesión en /login', () => {
    renderApp('/login')

    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument()
  })

  it('muestra la pantalla de tickets en /tickets', () => {
    renderApp('/tickets')

    expect(screen.getByText('Pantalla de tickets')).toBeInTheDocument()
  })

  it('redirige una ruta desconocida a la portada', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }))

    renderApp('/ruta-inexistente')

    expect(
      await screen.findByRole('heading', { name: 'Presupuestando' }),
    ).toBeInTheDocument()
  })
})
