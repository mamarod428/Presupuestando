import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMe, logout } from '../api/auth.js'
import PanelPage from './PanelPage.jsx'

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

function renderPanel() {
  return render(
    <MemoryRouter initialEntries={['/panel']}>
      <Routes>
        <Route path="/panel" element={<PanelPage />} />
        <Route path="/login" element={<p>Pantalla de login</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const usuario = {
  id: '1',
  email: 'tecnico@example.com',
  nombre_fiscal: 'Técnico Ejemplo',
  telefono: '600 123 456',
}

describe('PanelPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra los datos del técnico autenticado', async () => {
    getMe.mockResolvedValue(usuario)

    renderPanel()

    expect(
      await screen.findByRole('heading', { name: 'Hola, Técnico Ejemplo' }),
    ).toBeInTheDocument()
    expect(screen.getByText('tecnico@example.com')).toBeInTheDocument()
    expect(screen.getByText('600 123 456')).toBeInTheDocument()
    expect(localStorage.length).toBe(0)
  })

  it('redirige al login si no hay sesión válida', async () => {
    getMe.mockRejectedValue({ response: { status: 401 } })

    renderPanel()

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra un error visible si no se puede cargar la sesión', async () => {
    getMe.mockRejectedValue({ response: { status: 500 } })

    renderPanel()

    expect(
      await screen.findByText(
        'No se ha podido cargar tu sesión. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
  })

  it('cierra la sesión y vuelve al login', async () => {
    getMe.mockResolvedValue(usuario)
    logout.mockResolvedValue()

    renderPanel()

    fireEvent.click(
      await screen.findByRole('button', { name: 'Cerrar sesión' }),
    )

    expect(logout).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra un error visible si falla el cierre de sesión', async () => {
    getMe.mockResolvedValue(usuario)
    logout.mockRejectedValue(new Error('Sin red'))

    renderPanel()

    fireEvent.click(
      await screen.findByRole('button', { name: 'Cerrar sesión' }),
    )

    expect(
      await screen.findByText(
        'No se ha podido cerrar la sesión. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
  })
})
