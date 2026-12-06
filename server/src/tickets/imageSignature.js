export const MIN_IMAGE_BYTES = 12

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff]
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

function hasBytes(buffer, signature, offset = 0) {
  if (buffer.length < offset + signature.length) {
    return false
  }

  return signature.every(
    (byte, index) => buffer[offset + index] === byte,
  )
}

function isWebp(buffer) {
  return (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  )
}

export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < MIN_IMAGE_BYTES) {
    return null
  }

  if (hasBytes(buffer, JPEG_SIGNATURE)) {
    return { format: 'jpg', mimeType: 'image/jpeg' }
  }

  if (hasBytes(buffer, PNG_SIGNATURE)) {
    return { format: 'png', mimeType: 'image/png' }
  }

  if (isWebp(buffer)) {
    return { format: 'webp', mimeType: 'image/webp' }
  }

  return null
}
