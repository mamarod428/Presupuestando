import { describe, expect, it } from 'vitest'
import {
  detectImageType,
  MIN_IMAGE_BYTES,
} from '../src/tickets/imageSignature.js'

const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
])

const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
])

const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x1a, 0x00, 0x00, 0x00]),
  Buffer.from('WEBPVP8 '),
])

describe('detectImageType', () => {
  it('detecta JPEG por su firma', () => {
    expect(detectImageType(JPEG)).toEqual({
      format: 'jpg',
      mimeType: 'image/jpeg',
    })
  })

  it('detecta PNG por su firma', () => {
    expect(detectImageType(PNG)).toEqual({
      format: 'png',
      mimeType: 'image/png',
    })
  })

  it('detecta WebP por su firma', () => {
    expect(detectImageType(WEBP)).toEqual({
      format: 'webp',
      mimeType: 'image/webp',
    })
  })

  it('rechaza un buffer vacío', () => {
    expect(detectImageType(Buffer.alloc(0))).toBeNull()
  })

  it('rechaza un buffer más corto que el mínimo', () => {
    expect(detectImageType(Buffer.alloc(MIN_IMAGE_BYTES - 1, 0xff))).toBeNull()
  })

  it('rechaza una firma JPEG truncada', () => {
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff]))).toBeNull()
  })

  it('rechaza contenido que no es una imagen', () => {
    expect(detectImageType(Buffer.from('esto no es una imagen'))).toBeNull()
  })

  it('rechaza un RIFF que no sea WebP', () => {
    const riff = Buffer.concat([
      Buffer.from('RIFF'),
      Buffer.from([0x1a, 0x00, 0x00, 0x00]),
      Buffer.from('WAVEfmt '),
    ])

    expect(detectImageType(riff)).toBeNull()
  })

  it('rechaza valores que no son Buffer', () => {
    expect(detectImageType('no soy un buffer')).toBeNull()
  })
})
