import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './client.js'
import {
  generarEnlacePublico,
  obtenerPresupuestoPublico,
} from './presupuestos.js'

vi.mock('./client.js', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('API de presupuestos: enlace público', () => {
  it('genera el enlace con un POST al endpoint del presupuesto', async () => {
    const enlace = {
      token: 'token-generado',
      url_publica: 'http://localhost:5173/p/token-generado',
      expira_en: '2026-12-22T12:00:00.000Z',
    }
    api.post.mockResolvedValue({ data: enlace })

    await expect(generarEnlacePublico('p1')).resolves.toEqual(enlace)
    expect(api.post).toHaveBeenCalledWith('/presupuestos/p1/enlace')
  })

  it('obtiene el presupuesto público con el token de la URL', async () => {
    const datos = {
      presupuesto: { id: 'p1', cliente_nombre: 'Cliente Ejemplo' },
      tecnico: { nombre_fiscal: 'Técnico Ejemplo', telefono: '600 123 456' },
    }
    api.get.mockResolvedValue({ data: datos })

    await expect(obtenerPresupuestoPublico('token-x')).resolves.toEqual(datos)
    expect(api.get).toHaveBeenCalledWith('/presupuestos/public/token-x')
  })
})
