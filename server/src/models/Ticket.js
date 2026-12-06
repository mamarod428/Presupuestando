import mongoose from 'mongoose'

// Mongoose valida tipos, obligatoriedad y longitud en la capa de aplicación.
// El validador $jsonSchema de colección se añadirá cuando exista un bootstrap de BD.
const ticketSchema = new mongoose.Schema(
  {
    usuario_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
    },
    presupuesto_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Presupuesto',
      required: true,
    },
    url_imagen: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    fecha_subida: {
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

ticketSchema.index({ usuario_id: 1, fecha_subida: -1 })
ticketSchema.index({ presupuesto_id: 1, fecha_subida: -1 })

export const Ticket =
  mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema)

export function toPublicTicket(ticket) {
  return {
    id: String(ticket._id ?? ticket.id),
    usuario_id: String(ticket.usuario_id),
    presupuesto_id: String(ticket.presupuesto_id),
    url_imagen: ticket.url_imagen,
    fecha_subida: ticket.fecha_subida,
  }
}
