import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMe } from '../api/auth.js'
import {
  generarEnlacePublico,
  obtenerPresupuesto,
} from '../api/presupuestos.js'
import { actualizarPresupuestoTicket, listarTickets } from '../api/tickets.js'
import { formatearEuros } from '../utils/euros.js'
import DetallePresupuestoPage from './DetallePresupuestoPage.jsx'

vi.mock('../api/auth.js', () => ({
  getMe: vi.fn(),
}))

vi.mock('../api/presupuestos.js', () => ({
  generarEnlacePublico: vi.fn(),
  obtenerPresupuesto: vi.fn(),
  actualizarPresupuestoTicket: vi.fn(),
}))

vi.mock('../api/tickets.js', () => ({
  listarTickets: vi.fn(),
  actualizarPresupuestoTicket: vi.fn(),
}))

const USUARIO = { id: 'u1', nombre_fiscal: 'Técnico' }

const PRESUPUESTO = {
  id: 'p1',
  usuario_id: 'u1',
  nombre: 'Instalación de enchufes',
  cliente_nombre: 'Cliente Ejemplo',
  cliente_telefono: '600 111 222',
  conceptos: [
    { descripcion: 'Mano de obra', cantidad: 2, precio_unitario_centimos: 1500 },
    { descripcion: 'Material', cantidad: 1, precio_unitario_centimos: 500 },
  ],
  total_centimos: 3500,
  estado: 'borrador',
  fecha_creacion: '2026-12-08T12:00:00.000Z',
}

const TICKET_ASOCIADO = {
  id: 't1',
  usuario_id: 'u1',
  presupuesto_id: 'p1',
  url_imagen: 'https://example.com/t1.jpg',
  fecha_subida: '2026-12-10T10:00:00.000Z',
}

const TICKET_SIN_PRESUPUESTO = {
  id: 't2',
  usuario_id: 'u1',
  presupuesto_id: null,
  url_imagen: 'https://example.com/t2.jpg',
  fecha_subida: '2026-12-11T10:00:00.000Z',
}

const TICKET_OTRO_PRESUPUESTO = {
  id: 't3',
  usuario_id: 'u1',
  presupuesto_id: 'p9',
  url_imagen: 'https://example.com/t3.jpg',
  fecha_subida: '2026-12-12T10:00:00.000Z',
}

function renderDetalle(route = '/presupuestos/p1') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/presupuestos/:id" element={<DetallePresupuestoPage />} />
        <Route path="/panel" element={<p>Pantalla de panel</p>} />
        <Route path="/login" element={<p>Pantalla de login</p>} />
        <Route path="/tickets" element={<p>Pantalla de tickets</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  getMe.mockResolvedValue(USUARIO)
  obtenerPresupuesto.mockResolvedValue({
    presupuesto: PRESUPUESTO,
    tickets: [TICKET_ASOCIADO],
  })
  listarTickets.mockResolvedValue([
    TICKET_ASOCIADO,
    TICKET_SIN_PRESUPUESTO,
    TICKET_OTRO_PRESUPUESTO,
  ])
})

describe('DetallePresupuestoPage', () => {
  it('muestra el detalle, conceptos, total y tickets asociados', async () => {
    renderDetalle()

    expect(
      await screen.findByRole('heading', { name: 'Instalación de enchufes' }),
    ).toBeInTheDocument()
    expect(screen.getByText('600 111 222')).toBeInTheDocument()
    expect(screen.getByText('Mano de obra')).toBeInTheDocument()
    expect(screen.getByText('Material')).toBeInTheDocument()
    expect(screen.getByText(formatearEuros(3500))).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Ticket del 10 dic 2026' }),
    ).toHaveAttribute('src', TICKET_ASOCIADO.url_imagen)
  })

  it('muestra solo tickets sin presupuesto en el selector', async () => {
    renderDetalle()

    await screen.findByRole('heading', { name: 'Instalación de enchufes' })

    const selector = screen.getByLabelText('Vincular un ticket sin presupuesto')
    const opciones = Array.from(selector.querySelectorAll('option')).map(
      (o) => o.textContent,
    )

    expect(opciones).toContain('Ticket del 11 dic 2026')
    expect(opciones).not.toContain('Ticket del 10 dic 2026')
    expect(opciones).not.toContain('Ticket del 12 dic 2026')
  })

  it('vincula un ticket seleccionado y lo mueve a la lista asociada', async () => {
    actualizarPresupuestoTicket.mockResolvedValue({
      ...TICKET_SIN_PRESUPUESTO,
      presupuesto_id: 'p1',
    })

    renderDetalle()

    const selector = await screen.findByLabelText(
      'Vincular un ticket sin presupuesto',
    )
    fireEvent.change(selector, { target: { value: 't2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Vincular ticket' }))

    await waitFor(() =>
      expect(actualizarPresupuestoTicket).toHaveBeenCalledWith('t2', 'p1'),
    )

    expect(
      await screen.findByText('Ticket vinculado al presupuesto.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Ticket del 11 dic 2026' }),
    ).toBeInTheDocument()
    // Ya no debe estar en el selector
    expect(
      Array.from(selector.querySelectorAll('option')).map((o) => o.value),
    ).not.toContain('t2')
  })

  it('desvincula un ticket asociado y lo devuelve al selector', async () => {
    actualizarPresupuestoTicket.mockResolvedValue({
      ...TICKET_ASOCIADO,
      presupuesto_id: null,
    })

    renderDetalle()

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Desvincular ticket del 10 dic 2026',
      }),
    )

    await waitFor(() =>
      expect(actualizarPresupuestoTicket).toHaveBeenCalledWith('t1', null),
    )

    expect(
      await screen.findByText('Ticket desvinculado del presupuesto.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Este presupuesto todavía no tiene tickets asociados.'),
    ).toBeInTheDocument()

    const selector = screen.getByLabelText('Vincular un ticket sin presupuesto')
    expect(
      Array.from(selector.querySelectorAll('option')).map((o) => o.value),
    ).toContain('t1')
  })

  it('muestra error visible si falla la carga del presupuesto', async () => {
    obtenerPresupuesto.mockRejectedValue({ response: { status: 500 } })

    renderDetalle()

    expect(
      await screen.findByText(
        'No se ha podido cargar el presupuesto. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
  })

  it('muestra mensaje claro si el presupuesto no existe', async () => {
    obtenerPresupuesto.mockRejectedValue({ response: { status: 404 } })

    renderDetalle()

    expect(
      await screen.findByText('No se ha encontrado este presupuesto.'),
    ).toBeInTheDocument()
  })

  it('redirige al login si la sesión no es válida', async () => {
    getMe.mockRejectedValue({ response: { status: 401 } })

    renderDetalle()

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra error visible si falla la vinculación', async () => {
    actualizarPresupuestoTicket.mockRejectedValue({ response: { status: 500 } })

    renderDetalle()

    const selector = await screen.findByLabelText(
      'Vincular un ticket sin presupuesto',
    )
    fireEvent.change(selector, { target: { value: 't2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Vincular ticket' }))

    expect(
      await screen.findByText(
        'No se ha podido vincular el ticket. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
  })

  it('genera el enlace con caducidad visible y lo copia al portapapeles', async () => {
    generarEnlacePublico.mockResolvedValue({
      token: 'token-x',
      url_publica: 'http://localhost:5173/p/token-x',
      expira_en: '2026-12-22T12:00:00.000Z',
    })
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    renderDetalle()
    await screen.findByRole('heading', { name: 'Instalación de enchufes' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Generar enlace público' }),
    )

    const campo = await screen.findByLabelText('Enlace público')
    expect(campo).toHaveValue('http://localhost:5173/p/token-x')
    expect(screen.getByText(/Válido hasta el/)).toBeInTheDocument()
    expect(generarEnlacePublico).toHaveBeenCalledWith('p1')

    fireEvent.click(screen.getByRole('button', { name: 'Copiar enlace' }))

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        'http://localhost:5173/p/token-x',
      ),
    )
    expect(
      await screen.findByText('Enlace copiado al portapapeles.'),
    ).toBeInTheDocument()
  })

  it('avisa para copiar a mano si falla el portapapeles', async () => {
    generarEnlacePublico.mockResolvedValue({
      token: 'token-x',
      url_publica: 'http://localhost:5173/p/token-x',
      expira_en: '2026-12-22T12:00:00.000Z',
    })
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    })

    renderDetalle()
    await screen.findByRole('heading', { name: 'Instalación de enchufes' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Generar enlace público' }),
    )
    await screen.findByLabelText('Enlace público')
    fireEvent.click(screen.getByRole('button', { name: 'Copiar enlace' }))

    expect(
      await screen.findByText(/cópialo manualmente/),
    ).toBeInTheDocument()
  })

  it('comparte por WhatsApp generando el enlace y abriendo wa.me', async () => {
    generarEnlacePublico.mockResolvedValue({
      token: 'token-x',
      url_publica: 'http://localhost:5173/p/token-x',
      expira_en: '2026-12-22T12:00:00.000Z',
    })
    const abrirVentana = vi
      .spyOn(window, 'open')
      .mockImplementation(() => ({}))

    try {
      renderDetalle()
      await screen.findByRole('heading', { name: 'Instalación de enchufes' })

      fireEvent.click(
        screen.getByRole('button', { name: 'Compartir por WhatsApp' }),
      )

      await waitFor(() =>
        expect(generarEnlacePublico).toHaveBeenCalledWith('p1'),
      )

      const mensaje =
        'Hola Cliente Ejemplo, aquí tienes tu presupuesto (35,00 €): http://localhost:5173/p/token-x'
      expect(abrirVentana).toHaveBeenCalledWith(
        `https://wa.me/?text=${encodeURIComponent(mensaje)}`,
        '_blank',
        'noopener,noreferrer',
      )
    } finally {
      abrirVentana.mockRestore()
    }
  })

  it('deja el enlace visible si el navegador bloquea la ventana de WhatsApp', async () => {
    generarEnlacePublico.mockResolvedValue({
      token: 'token-x',
      url_publica: 'http://localhost:5173/p/token-x',
      expira_en: '2026-12-22T12:00:00.000Z',
    })
    const abrirVentana = vi
      .spyOn(window, 'open')
      .mockImplementation(() => null)

    try {
      renderDetalle()
      await screen.findByRole('heading', { name: 'Instalación de enchufes' })

      fireEvent.click(
        screen.getByRole('button', { name: 'Compartir por WhatsApp' }),
      )

      expect(
        await screen.findByText(/ha bloqueado la ventana de WhatsApp/),
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Enlace público')).toHaveValue(
        'http://localhost:5173/p/token-x',
      )
    } finally {
      abrirVentana.mockRestore()
    }
  })
})
