import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login } from '../api/auth.js'
import { useUiStore } from '../store/uiStore.js'
import LoginPage from './LoginPage.jsx'

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<p>Pantalla de registro</p>} />
        <Route path="/panel" element={<p>Pantalla del panel</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

function rellenarCredenciales() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'tecnico@example.com' },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'Secreta123' },
  })
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('inicia sesión y navega al panel sin guardar el JWT en localStorage', async () => {
    login.mockResolvedValue({
      id: '1',
      email: 'tecnico@example.com',
      nombre_fiscal: 'Técnico Ejemplo',
      telefono: '600123456',
    })

    renderLogin()
    rellenarCredenciales()
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Pantalla del panel')).toBeInTheDocument()
    expect(login).toHaveBeenCalledWith({
      email: 'tecnico@example.com',
      password: 'Secreta123',
    })
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('muestra el error de credenciales incorrectas sin recargar', async () => {
    login.mockRejectedValue({
      response: {
        status: 401,
        data: { error: 'Email o contraseña incorrectos' },
      },
    })

    renderLogin()
    rellenarCredenciales()
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(
      await screen.findByText('Email o contraseña incorrectos'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('valida los campos obligatorios antes de llamar a la API', async () => {
    renderLogin()
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('El email es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it('muestra el aviso de cuenta creada que llega desde Zustand', () => {
    useUiStore.setState({ aviso: 'Cuenta creada. Ya puedes iniciar sesión.' })

    renderLogin()

    expect(screen.getByRole('status')).toHaveTextContent(
      'Cuenta creada. Ya puedes iniciar sesión.',
    )
  })
})
