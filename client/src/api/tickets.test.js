import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './client.js'
import {
  actualizarPresupuestoTicket,
  eliminarTicket,
  listarTickets,
  subirTicket,
} from './tickets.js'

vi.mock('./client.js', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('API de tickets', () => {
  it('lista los tickets del usuario autenticado', async () => {
    api.get.mockResolvedValue({ data: { tickets: [{ id: 't1' }] } })

    await expect(listarTickets()).resolves.toEqual([{ id: 't1' }])
    expect(api.get).toHaveBeenCalledWith('/tickets')
  })

  it('sube la imagen como FormData al endpoint de tickets', async () => {
    const archivo = new File(['imagen'], 'ticket.jpg', {
      type: 'image/jpeg',
    })
    api.post.mockResolvedValue({ data: { ticket: { id: 't1' } } })

    await expect(subirTicket({ imagen: archivo })).resolves.toEqual({
      id: 't1',
    })

    expect(api.post).toHaveBeenCalledWith('/tickets', expect.any(FormData))

    const formulario = api.post.mock.calls[0][1]
    const imagen = formulario.get('imagen')

    expect(imagen).toBeInstanceOf(File)
    expect(imagen.name).toBe('ticket.jpg')
    expect(imagen.type).toBe('image/jpeg')
    expect(imagen.size).toBe(archivo.size)
  })

  it('elimina un ticket por su id', async () => {
    api.delete.mockResolvedValue({})

    await eliminarTicket('t1')

    expect(api.delete).toHaveBeenCalledWith('/tickets/t1')
  })

  it('obtiene el detalle de un presupuesto', async () => {
    api.get.mockResolvedValue({
      data: { presupuesto: { id: 'p1' }, tickets: [{ id: 't1' }] },
    })
    const { obtenerPresupuesto } = await import('./presupuestos.js')

    await expect(obtenerPresupuesto('p1')).resolves.toEqual({
      presupuesto: { id: 'p1' },
      tickets: [{ id: 't1' }],
    })
    expect(api.get).toHaveBeenCalledWith('/presupuestos/p1')
  })

  it('actualiza la vinculación de un ticket con un presupuesto', async () => {
    api.patch.mockResolvedValue({
      data: { ticket: { id: 't1', presupuesto_id: 'p1' } },
    })

    await expect(actualizarPresupuestoTicket('t1', 'p1')).resolves.toEqual({
      id: 't1',
      presupuesto_id: 'p1',
    })
    expect(api.patch).toHaveBeenCalledWith('/tickets/t1', {
      presupuesto_id: 'p1',
    })
  })

  it('desvincula un ticket enviando null', async () => {
    api.patch.mockResolvedValue({
      data: { ticket: { id: 't1', presupuesto_id: null } },
    })

    await expect(actualizarPresupuestoTicket('t1', null)).resolves.toEqual({
      id: 't1',
      presupuesto_id: null,
    })
    expect(api.patch).toHaveBeenCalledWith('/tickets/t1', {
      presupuesto_id: null,
    })
  })
})
