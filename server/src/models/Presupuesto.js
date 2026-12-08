import mongoose from 'mongoose'
import {
  MAX_CANTIDAD,
  MAX_CONCEPTOS,
  MAX_PRECIO_UNITARIO_CENTIMOS,
} from '../presupuestos/config.js'

// Mongoose valida tipos, obligatoriedad y longitud en la capa de aplicación.
// El validador $jsonSchema de colección se añadirá cuando exista un bootstrap de BD.
const conceptoSchema = new mongoose.Schema(
  {
    descripcion: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    cantidad: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_CANTIDAD,
    },
    precio_unitario_centimos: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_PRECIO_UNITARIO_CENTIMOS,
    },
  },
  { _id: false },
)

const presupuestoSchema = new mongoose.Schema(
  {
    usuario_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
    },
    cliente_nombre: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    cliente_telefono: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    conceptos: {
      type: [conceptoSchema],
      required: true,
      validate: {
        validator: (conceptos) =>
          conceptos.length >= 1 && conceptos.length <= MAX_CONCEPTOS,
        message: `El presupuesto necesita entre 1 y ${MAX_CONCEPTOS} conceptos`,
      },
    },
    // Total calculado siempre en el servidor a partir de los conceptos.
    total_centimos: {
      type: Number,
      required: true,
      min: 0,
    },
    estado: {
      type: String,
      enum: ['borrador', 'enviado', 'aceptado', 'rechazado'],
      required: true,
      default: 'borrador',
    },
    fecha_creacion: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
  },
  {
    versionKey: false,
  },
)

// Sirve al listado filtrado por propietario y ordenado por fecha descendente.
presupuestoSchema.index({ usuario_id: 1, fecha_creacion: -1 })

export const Presupuesto =
  mongoose.models.Presupuesto ||
  mongoose.model('Presupuesto', presupuestoSchema)

export function toPublicPresupuesto(presupuesto) {
  return {
    id: String(presupuesto._id ?? presupuesto.id),
    usuario_id: String(presupuesto.usuario_id),
    cliente_nombre: presupuesto.cliente_nombre,
    cliente_telefono: presupuesto.cliente_telefono,
    conceptos: presupuesto.conceptos,
    total_centimos: presupuesto.total_centimos,
    estado: presupuesto.estado,
    fecha_creacion: presupuesto.fecha_creacion,
  }
}
