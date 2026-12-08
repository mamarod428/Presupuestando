import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { register } from '../api/auth.js'
import { useUiStore } from '../store/uiStore.js'
import RegisterPage from './RegisterPage.jsx'

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

function LoginDestino() {
  const aviso = useUiStore((state) => state.aviso)

  return (
    <div>
      <p>Pantalla de login</p>
      {aviso ? <p role="status">{aviso}</p> : null}
    </div>
  )
}

function renderRegistro() {
  return render(
    <MemoryRouter initialEntries={['/registro']}>
      <Routes>
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/login" element={<LoginDestino />} />
      </Routes>
    </MemoryRouter>,
  )
}

function rellenarFormulario() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'nuevo@example.com' },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'Secreta123' },
  })
  fireEvent.change(screen.getByLabelText('Nombre fiscal'), {
    target: { value: 'Nuevo Técnico' },
  })
  fireEvent.change(screen.getByLabelText('Teléfono'), {
    target: { value: '600 123 456' },
  })
}

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('crea la cuenta, guarda el aviso y navega al login', async () => {
    register.mockResolvedValue({
      id: '2',
      email: 'nuevo@example.com',
      nombre_fiscal: 'Nuevo Técnico',
      telefono: '600 123 456',
    })

    renderRegistro()
    rellenarFormulario()
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    expect(register).toHaveBeenCalledWith({
      email: 'nuevo@example.com',
      password: 'Secreta123',
      nombre_fiscal: 'Nuevo Técnico',
      telefono: '600 123 456',
    })
    expect(
      screen.getByText('Cuenta creada. Ya puedes iniciar sesión.'),
    ).toBeInTheDocument()
    expect(useUiStore.getState().aviso).toBe(
      'Cuenta creada. Ya puedes iniciar sesión.',
    )
  })

  it('muestra el error de email duplicado', async () => {
    register.mockRejectedValue({
      response: {
        status: 409,
        data: { error: 'Ya existe una cuenta con ese email' },
      },
    })

    renderRegistro()
    rellenarFormulario()
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(
      await screen.findByText('Ya existe una cuenta con ese email'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument()
  })

  it('muestra los errores de campo que devuelve el servidor', async () => {
    register.mockRejectedValue({
      response: {
        status: 400,
        data: {
          error: 'Datos no válidos',
          detalles: { email: 'El email no es válido' },
        },
      },
    })

    renderRegistro()
    rellenarFormulario()
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText('El email no es válido')).toBeInTheDocument()
  })

  it('valida los campos antes de llamar a la API', async () => {
    renderRegistro()
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText('El email es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
    expect(screen.getByText('El nombre fiscal es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El teléfono es obligatorio')).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })
})
