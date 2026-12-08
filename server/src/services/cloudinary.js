import { v2 as cloudinary } from 'cloudinary'

const TICKET_FOLDER = 'presupuestando/tickets'
const REQUIRED_ENV_VARS = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]

function configureCloudinary() {
  const missing = REQUIRED_ENV_VARS.filter((name) => !process.env[name])

  if (missing.length > 0) {
    throw new Error('Cloudinary no está configurado')
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  })
}

export function uploadTicketImage({ buffer, format }) {
  return new Promise((resolve, reject) => {
    try {
      configureCloudinary()
    } catch (error) {
      reject(error)
      return
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: TICKET_FOLDER,
        resource_type: 'image',
        format,
      },
      (error, result) => {
        if (error) {
          reject(error)
          return
        }

        if (!result?.secure_url || !result?.public_id) {
          reject(new Error('Cloudinary no devolvió una URL segura'))
          return
        }

        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
        })
      },
    )

    uploadStream.end(buffer)
  })
}

export function deleteTicketImage(publicId) {
  return new Promise((resolve, reject) => {
    try {
      configureCloudinary()
    } catch (error) {
      reject(error)
      return
    }

    cloudinary.uploader.destroy(
      publicId,
      { resource_type: 'image', invalidate: true },
      (error, result) => {
        if (error) {
          reject(error)
          return
        }

        resolve(result)
      },
    )
  })
}
