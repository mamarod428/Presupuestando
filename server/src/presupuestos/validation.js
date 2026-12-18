import { z } from 'zod'
import {
  MAX_CANTIDAD,
  MAX_CONCEPTOS,
  MAX_NOMBRE_PRESUPUESTO,
  MAX_PRECIO_UNITARIO_CENTIMOS,
} from './config.js'

// Opcional en backend a propósito: los presupuestos antiguos no tienen el
// campo y deben seguir creándose/leyéndose; la UI nueva sí lo pide. La misma
// regla (trim + tope) es la que debe aplicar el PATCH de #105.
const nombrePresupuestoSchema = z
  .string('El nombre del presupuesto debe ser un texto')
  .trim()
  .max(
    MAX_NOMBRE_PRESUPUESTO,
    `El nombre del presupuesto no puede superar los ${MAX_NOMBRE_PRESUPUESTO} caracteres`,
  )
  .optional()

const clienteNombreSchema = z
  .string('El nombre del cliente es obligatorio')
  .trim()
  .min(2, 'El nombre del cliente debe tener al menos 2 caracteres')
  .max(120, 'El nombre del cliente no puede superar los 120 caracteres')

const clienteTelefonoSchema = z
  .string('El teléfono del cliente es obligatorio')
  .trim()
  .regex(
    /^\+?[0-9\s-]{6,20}$/,
    'El teléfono debe tener entre 6 y 20 dígitos, espacios o guiones',
  )

const conceptoSchema = z
  .object({
    descripcion: z
      .string('La descripción es obligatoria')
      .trim()
      .min(2, 'La descripción debe tener al menos 2 caracteres')
      .max(200, 'La descripción no puede superar los 200 caracteres'),
    cantidad: z
      .number('La cantidad es obligatoria')
      .int('La cantidad debe ser un número entero')
      .min(1, 'La cantidad debe ser al menos 1')
      .max(MAX_CANTIDAD, `La cantidad no puede superar ${MAX_CANTIDAD}`),
    precio_unitario_centimos: z
      .number('El precio es obligatorio')
      .int('El precio debe ser un número entero en céntimos')
      .min(0, 'El precio no puede ser negativo')
      .max(
        MAX_PRECIO_UNITARIO_CENTIMOS,
        'El precio no puede superar 1000000 euros',
      ),
  })
  .strict()

// Solo se aceptan nombre, cliente y conceptos: el total y el estado los fija
// el servidor, nunca el cliente (anti mass assignment, OWASP API3).
export const createPresupuestoSchema = z
  .object({
    nombre: nombrePresupuestoSchema,
    cliente_nombre: clienteNombreSchema,
    cliente_telefono: clienteTelefonoSchema,
    conceptos: z
      .array(conceptoSchema)
      .min(1, 'El presupuesto necesita al menos un concepto')
      .max(
        MAX_CONCEPTOS,
        `El presupuesto no puede superar ${MAX_CONCEPTOS} conceptos`,
      ),
  })
  .strict()

export function calcularTotalCentimos(conceptos) {
  return conceptos.reduce(
    (total, concepto) =>
      total + concepto.cantidad * concepto.precio_unitario_centimos,
    0,
  )
}
