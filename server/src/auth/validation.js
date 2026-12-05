import { z } from 'zod'

const emailSchema = z
  .string('El email es obligatorio')
  .trim()
  .toLowerCase()
  .pipe(z.email('El email no es válido').max(254, 'El email es demasiado largo'))

const passwordSchema = z
  .string('La contraseña es obligatoria')
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede superar los 72 caracteres')

const nombreFiscalSchema = z
  .string('El nombre fiscal es obligatorio')
  .trim()
  .min(2, 'El nombre fiscal debe tener al menos 2 caracteres')
  .max(120, 'El nombre fiscal no puede superar los 120 caracteres')

const telefonoSchema = z
  .string('El teléfono es obligatorio')
  .trim()
  .regex(
    /^\+?[0-9\s-]{6,20}$/,
    'El teléfono debe tener entre 6 y 20 dígitos, espacios o guiones',
  )

export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    nombre_fiscal: nombreFiscalSchema,
    telefono: telefonoSchema,
  })
  .strict()

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string('La contraseña es obligatoria')
      .min(1, 'La contraseña es obligatoria')
      .max(72, 'La contraseña no puede superar los 72 caracteres'),
  })
  .strict()

export function formatValidationErrors(error) {
  const detalles = {}

  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys') {
      return { general: 'La petición contiene campos no permitidos' }
    }

    const campo = issue.path.join('.') || 'general'
    if (!detalles[campo]) {
      detalles[campo] = issue.message
    }
  }

  return detalles
}
