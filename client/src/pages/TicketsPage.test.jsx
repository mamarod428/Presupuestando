import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  eliminarTicket,
  listarTickets,
  subirTicket,
} from '../api/tickets.js'
import { comprimirImagen } from '../utils/compressImage.js'
import { formatearFecha } from '../utils/fechas.js'
import TicketsPage from './TicketsPage.jsx'

vi.mock('../api/tickets.js', () => ({
  listarTickets: vi.fn(),
  subirTicket: vi.fn(),
  eliminarTicket: vi.fn(),
}))

vi.mock('../utils/compressImage.js', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    comprimirImagen: vi.fn(),
  }
})

const TICKET = {
  id: 't1',
  usuario_id: 'u1',
  presupuesto_id: null,
  url_imagen:
    'https://res.cloudinary.com/demo/image/upload/v1/presupuestando/tickets/ticket.jpg',
  fecha_subida: '2026-12-06T10:00:00.000Z',
}

function renderTickets() {
  return render(
    <MemoryRouter initialEntries={['/tickets']}>
      <Routes>
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/login" element={<p>Pantalla de login</p>} />
        <Route path="/panel" element={<p>Pantalla de panel</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

function elegirArchivo(input, archivo) {
  fireEvent.change(input, { target: { files: [archivo] } })
}

beforeEach(() => {
  vi.clearAllMocks()
  listarTickets.mockResolvedValue([])
  comprimirImagen.mockResolvedValue(
    new File(['comprimida'], 'ticket.jpg', { type: 'image/jpeg' }),
  )
  subirTicket.mockResolvedValue(TICKET)
  eliminarTicket.mockResolvedValue()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('TicketsPage', () => {
  it('muestra el estado vacío cuando no hay tickets', async () => {
    renderTickets()

    expect(
      await screen.findByText('Todavía no has subido ningún ticket.'),
    ).toBeInTheDocument()
  })

  it('muestra un error visible si falla la carga', async () => {
    listarTickets.mockRejectedValue({ response: { status: 500 } })

    renderTickets()

    expect(
      await screen.findByText(
        'No se han podido cargar tus tickets. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
  })

  it('redirige al login si la sesión no es válida', async () => {
    listarTickets.mockRejectedValue({ response: { status: 401 } })

    renderTickets()

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('lista los tickets con miniatura y fecha', async () => {
    listarTickets.mockResolvedValue([TICKET])

    renderTickets()

    expect(
      await screen.findByText(formatearFecha(TICKET.fecha_subida)),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: `Ticket del ${formatearFecha(TICKET.fecha_subida)}`,
      }),
    ).toHaveAttribute('src', TICKET.url_imagen)
  })

  it('permite elegir cámara o galería sin bloquear el input', async () => {
    const { container } = renderTickets()
    await screen.findByText('Todavía no has subido ningún ticket.')

    const input = container.querySelector('input[type="file"]')

    expect(input).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp')
    expect(input).not.toHaveAttribute('capture')
  })

  it('comprime la imagen antes de subirla y añade el ticket a la lista', async () => {
    const { container } = renderTickets()
    await screen.findByText('Todavía no has subido ningún ticket.')

    const archivo = new File(['foto'], 'foto.png', { type: 'image/png' })
    elegirArchivo(container.querySelector('input[type="file"]'), archivo)

    await waitFor(() =>
      expect(comprimirImagen).toHaveBeenCalledWith(archivo),
    )
    await waitFor(() =>
      expect(subirTicket).toHaveBeenCalledWith({
        imagen: expect.any(File),
      }),
    )

    expect(
      await screen.findByText(formatearFecha(TICKET.fecha_subida)),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Ticket subido correctamente.'),
    ).toBeInTheDocument()
  })

  it('muestra un error si la imagen no se puede preparar', async () => {
    comprimirImagen.mockRejectedValue(new Error('Imagen rota'))

    const { container } = renderTickets()
    await screen.findByText('Todavía no has subido ningún ticket.')

    elegirArchivo(
      container.querySelector('input[type="file"]'),
      new File(['foto'], 'foto.gif', { type: 'image/gif' }),
    )

    expect(
      await screen.findByText(
        'No se ha podido preparar la imagen. Usa una foto JPEG, PNG o WebP.',
      ),
    ).toBeInTheDocument()
    expect(subirTicket).not.toHaveBeenCalled()
  })

  it('muestra el error del servidor si falla la subida', async () => {
    subirTicket.mockRejectedValue({
      response: { status: 500, data: { error: 'No se pudo subir la imagen' } },
    })

    const { container } = renderTickets()
    await screen.findByText('Todavía no has subido ningún ticket.')

    elegirArchivo(
      container.querySelector('input[type="file"]'),
      new File(['foto'], 'foto.jpg', { type: 'image/jpeg' }),
    )

    expect(
      await screen.findByText('No se pudo subir la imagen'),
    ).toBeInTheDocument()
  })

  it('borra un ticket tras confirmar y actualiza la lista', async () => {
    listarTickets.mockResolvedValue([TICKET])
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    renderTickets()

    const fecha = formatearFecha(TICKET.fecha_subida)
    fireEvent.click(
      await screen.findByRole('button', {
        name: `Eliminar ticket del ${fecha}`,
      }),
    )

    await waitFor(() => expect(eliminarTicket).toHaveBeenCalledWith('t1'))
    expect(
      await screen.findByText('Todavía no has subido ningún ticket.'),
    ).toBeInTheDocument()
  })

  it('no borra si se cancela la confirmación', async () => {
    listarTickets.mockResolvedValue([TICKET])
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    renderTickets()

    fireEvent.click(
      await screen.findByRole('button', {
        name: `Eliminar ticket del ${formatearFecha(TICKET.fecha_subida)}`,
      }),
    )

    expect(eliminarTicket).not.toHaveBeenCalled()
  })

  it('muestra un error visible si falla el borrado', async () => {
    listarTickets.mockResolvedValue([TICKET])
    eliminarTicket.mockRejectedValue({ response: { status: 500 } })
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    renderTickets()

    fireEvent.click(
      await screen.findByRole('button', {
        name: `Eliminar ticket del ${formatearFecha(TICKET.fecha_subida)}`,
      }),
    )

    expect(
      await screen.findByText(
        'No se ha podido borrar el ticket. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
  })

  it('redirige al login si el borrado devuelve 401', async () => {
    listarTickets.mockResolvedValue([TICKET])
    eliminarTicket.mockRejectedValue({ response: { status: 401 } })
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    renderTickets()

    fireEvent.click(
      await screen.findByRole('button', {
        name: `Eliminar ticket del ${formatearFecha(TICKET.fecha_subida)}`,
      }),
    )

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })
})
