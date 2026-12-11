export const MAX_IMAGE_BYTES = 500 * 1024
export const MAX_IMAGE_DIMENSION = 1920
export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const INITIAL_QUALITY = 0.85
const MIN_QUALITY = 0.4
const QUALITY_STEP = 0.15
const MAX_ATTEMPTS = 8
const SCALE_STEP = 0.8

export function calcularDimensiones(
  ancho,
  alto,
  maxDimension = MAX_IMAGE_DIMENSION,
) {
  if (
    !Number.isFinite(ancho) ||
    !Number.isFinite(alto) ||
    ancho <= 0 ||
    alto <= 0
  ) {
    throw new Error('La imagen no tiene dimensiones válidas')
  }

  const escala = Math.min(1, maxDimension / Math.max(ancho, alto))

  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala)),
  }
}

function cargarImagen(archivo) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo)
    const imagen = new Image()

    imagen.onload = () => {
      URL.revokeObjectURL(url)
      resolve(imagen)
    }

    imagen.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se ha podido leer la imagen'))
    }

    imagen.src = url
  })
}

function canvasABlob(canvas, calidad) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
          return
        }

        reject(new Error('No se ha podido comprimir la imagen'))
      },
      'image/jpeg',
      calidad,
    )
  })
}

function nombreJpeg(nombre = 'ticket') {
  const base = nombre.replace(/\.[^.]+$/, '') || 'ticket'
  return `${base}.jpg`
}

export async function comprimirImagen(
  archivo,
  { maxBytes = MAX_IMAGE_BYTES } = {},
) {
  if (!archivo || !ACCEPTED_IMAGE_TYPES.includes(archivo.type)) {
    throw new Error('La imagen debe ser JPEG, PNG o WebP')
  }

  const imagen = await cargarImagen(archivo)
  let { ancho, alto } = calcularDimensiones(
    imagen.naturalWidth,
    imagen.naturalHeight,
  )
  let calidad = INITIAL_QUALITY

  for (let intento = 0; intento < MAX_ATTEMPTS; intento += 1) {
    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto

    const contexto = canvas.getContext('2d')

    if (!contexto) {
      throw new Error('No se ha podido comprimir la imagen')
    }

    // JPEG no admite transparencia: el fondo blanco evita zonas negras.
    contexto.fillStyle = '#ffffff'
    contexto.fillRect(0, 0, ancho, alto)
    contexto.drawImage(imagen, 0, 0, ancho, alto)
    const blob = await canvasABlob(canvas, calidad)

    if (blob.size <= maxBytes) {
      return new File([blob], nombreJpeg(archivo.name), {
        type: 'image/jpeg',
        lastModified: Date.now(),
      })
    }

    if (calidad > MIN_QUALITY + 0.001) {
      calidad = Math.max(MIN_QUALITY, calidad - QUALITY_STEP)
    } else {
      ancho = Math.max(1, Math.round(ancho * SCALE_STEP))
      alto = Math.max(1, Math.round(alto * SCALE_STEP))
    }
  }

  throw new Error('No se ha podido reducir la imagen por debajo de 500 KB')
}
