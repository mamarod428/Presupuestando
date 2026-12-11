import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './client.js'
import { eliminarTicket, listarTickets, subirTicket } from './tickets.js'

vi.mock('./client.js', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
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
})
