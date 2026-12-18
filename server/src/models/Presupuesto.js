import mongoose from 'mongoose'
import {
  MAX_CANTIDAD,
  MAX_CONCEPTOS,
  MAX_NOMBRE_PRESUPUESTO,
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
    // Nombre visible del presupuesto (#104). Opcional sin default: los
    // documentos anteriores no tienen el campo y Mongoose lo lee como
    // `undefined`; los serializadores lo normalizan a '' y la UI decide el
    // fallback. Nunca `required` para no romper esos documentos.
    nombre: {
      type: String,
      trim: true,
      maxlength: MAX_NOMBRE_PRESUPUESTO,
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
    // Hash SHA-256 del token del enlace público. Sin `default: null`: el
    // campo ausente queda fuera del índice `sparse` y no colisiona entre
    // presupuestos sin enlace. `select: false` lo excluye de las consultas.
    token_acceso_hash: {
      type: String,
      select: false,
      maxlength: 64,
    },
    // Caducidad del enlace público; solo existe cuando hay enlace.
    expira_en: {
      type: Date,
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

// Lookup del enlace público por hash. `sparse`: los documentos sin campo no
// entran en el índice, así el `unique` no colisiona entre ellos.
presupuestoSchema.index(
  { token_acceso_hash: 1 },
  { unique: true, sparse: true },
)

export const Presupuesto =
  mongoose.models.Presupuesto ||
  mongoose.model('Presupuesto', presupuestoSchema)

export function toPublicPresupuesto(presupuesto) {
  return {
    id: String(presupuesto._id ?? presupuesto.id),
    usuario_id: String(presupuesto.usuario_id),
    // '' si el documento es anterior a #104 y no trae nombre.
    nombre: presupuesto.nombre?.trim() || '',
    cliente_nombre: presupuesto.cliente_nombre,
    cliente_telefono: presupuesto.cliente_telefono,
    conceptos: presupuesto.conceptos,
    total_centimos: presupuesto.total_centimos,
    estado: presupuesto.estado,
    fecha_creacion: presupuesto.fecha_creacion,
  }
}

// Whitelist para la ruta pública (sin sesión): solo lo que el cliente necesita
// ver. Nunca `usuario_id`, `cliente_telefono`, el hash del token ni datos del
// técnico (nombre y teléfono viajan en su propio campo `tecnico`).
export function toPublicPresupuestoPublica(presupuesto) {
  return {
    id: String(presupuesto._id ?? presupuesto.id),
    // El nombre es el título visible del documento compartido (#90/#104).
    nombre: presupuesto.nombre?.trim() || '',
    cliente_nombre: presupuesto.cliente_nombre,
    conceptos: presupuesto.conceptos,
    total_centimos: presupuesto.total_centimos,
    estado: presupuesto.estado,
    fecha_creacion: presupuesto.fecha_creacion,
    expira_en: presupuesto.expira_en,
  }
}
