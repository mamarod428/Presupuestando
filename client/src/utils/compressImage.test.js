import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  calcularDimensiones,
  comprimirImagen,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_DIMENSION,
} from './compressImage.js'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('calcularDimensiones', () => {
  it('reduce el lado mayor al máximo sin deformar la imagen', () => {
    expect(calcularDimensiones(4000, 2000)).toEqual({
      ancho: MAX_IMAGE_DIMENSION,
      alto: MAX_IMAGE_DIMENSION / 2,
    })
  })

  it('mantiene las imágenes que ya son pequeñas', () => {
    expect(calcularDimensiones(800, 600)).toEqual({ ancho: 800, alto: 600 })
  })

  it('rechaza dimensiones no válidas', () => {
    expect(() => calcularDimensiones(0, 600)).toThrow(
      'La imagen no tiene dimensiones válidas',
    )
  })
})

describe('comprimirImagen', () => {
  it('rechaza tipos que no sean JPEG, PNG o WebP', async () => {
    const archivo = new File(['gif'], 'ticket.gif', { type: 'image/gif' })

    await expect(comprimirImagen(archivo)).rejects.toThrow(
      'La imagen debe ser JPEG, PNG o WebP',
    )
  })

  it('devuelve un JPEG por debajo del límite y con el nombre .jpg', async () => {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:ticket'),
      revokeObjectURL: vi.fn(),
    })

    class ImagenFalsa {
      constructor() {
        this.naturalWidth = 4000
        this.naturalHeight = 2000
      }

      set src(valor) {
        this._src = valor
        queueMicrotask(() => this.onload?.())
      }

      get src() {
        return this._src
      }
    }

    vi.stubGlobal('Image', ImagenFalsa)

    const contexto = { drawImage: vi.fn(), fillRect: vi.fn() }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      contexto,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      (callback) => {
        callback(
          new Blob([new Uint8Array(400 * 1024)], { type: 'image/jpeg' }),
        )
      },
    )

    const archivo = new File(['png'], 'ticket.png', { type: 'image/png' })
    const comprimida = await comprimirImagen(archivo)

    expect(comprimida).toBeInstanceOf(File)
    expect(comprimida.type).toBe('image/jpeg')
    expect(comprimida.name).toBe('ticket.jpg')
    expect(comprimida.size).toBeLessThanOrEqual(MAX_IMAGE_BYTES)
    expect(contexto.drawImage).toHaveBeenCalledWith(
      expect.any(ImagenFalsa),
      0,
      0,
      MAX_IMAGE_DIMENSION,
      MAX_IMAGE_DIMENSION / 2,
    )
  })
})
