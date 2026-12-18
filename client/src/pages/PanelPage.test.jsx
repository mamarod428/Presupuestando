import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMe, logout } from '../api/auth.js'
import { listarPresupuestos } from '../api/presupuestos.js'
import { formatearEuros } from '../utils/euros.js'
import PanelPage from './PanelPage.jsx'

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

vi.mock('../api/presupuestos.js', () => ({
  crearPresupuesto: vi.fn(),
  generarEnlacePublico: vi.fn(),
  listarPresupuestos: vi.fn(),
  obtenerPresupuesto: vi.fn(),
  obtenerPresupuestoPublico: vi.fn(),
}))

function renderPanel() {
  return render(
    <MemoryRouter initialEntries={['/panel']}>
      <Routes>
        <Route path="/panel" element={<PanelPage />} />
        <Route path="/login" element={<p>Pantalla de login</p>} />
        <Route
          path="/nuevo-presupuesto"
          element={<p>Pantalla de nuevo presupuesto</p>}
        />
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

const presupuesto = {
  id: 'p1',
  usuario_id: '1',
  cliente_nombre: 'Cliente Ejemplo',
  cliente_telefono: '600 987 654',
  conceptos: [
    { descripcion: 'Sustituir enchufe', cantidad: 2, precio_unitario_centimos: 1250 },
  ],
  total_centimos: 2500,
  estado: 'borrador',
  fecha_creacion: '2026-12-08T12:00:00.000Z',
}

describe('PanelPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listarPresupuestos.mockResolvedValue([])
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

  it('muestra la lista de presupuestos con el total en euros', async () => {
    getMe.mockResolvedValue(usuario)
    listarPresupuestos.mockResolvedValue([presupuesto])

    renderPanel()

    expect(await screen.findByText('Cliente Ejemplo')).toBeInTheDocument()
    expect(screen.getByText(formatearEuros(2500))).toBeInTheDocument()
    expect(screen.getByText('borrador')).toBeInTheDocument()
    expect(screen.getByText('1 conceptos')).toBeInTheDocument()
  })

  it('enlaza cada presupuesto a su página de detalle', async () => {
    getMe.mockResolvedValue(usuario)
    listarPresupuestos.mockResolvedValue([presupuesto])

    renderPanel()

    const enlace = await screen.findByRole('link', {
      name: 'Ver presupuesto de Cliente Ejemplo',
    })
    expect(enlace).toHaveAttribute('href', '/presupuestos/p1')
  })

  it('muestra el nombre del presupuesto sobre el cliente y enlaza al detalle', async () => {
    getMe.mockResolvedValue(usuario)
    listarPresupuestos.mockResolvedValue([
      { ...presupuesto, nombre: 'Reforma de cocina' },
    ])

    renderPanel()

    expect(await screen.findByText('Reforma de cocina')).toBeInTheDocument()
    expect(screen.getByText('Cliente Ejemplo')).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'Ver presupuesto Reforma de cocina de Cliente Ejemplo',
      }),
    ).toBeInTheDocument()
    // Compartir vive en el detalle (#104), no en la tarjeta del panel.
    expect(
      screen.queryByRole('button', { name: /Compartir.*WhatsApp/ }),
    ).toBeNull()
  })

  it('muestra el estado vacío si no hay presupuestos', async () => {
    getMe.mockResolvedValue(usuario)
    listarPresupuestos.mockResolvedValue([])

    renderPanel()

    expect(
      await screen.findByText('Todavía no tienes presupuestos.'),
    ).toBeInTheDocument()
  })

  it('muestra un error visible si falla la carga sin perder la sesión', async () => {
    getMe.mockResolvedValue(usuario)
    listarPresupuestos.mockRejectedValue({ response: { status: 500 } })

    renderPanel()

    expect(
      await screen.findByText(
        'No se han podido cargar tus presupuestos. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('tecnico@example.com')).toBeInTheDocument()
  })

})
