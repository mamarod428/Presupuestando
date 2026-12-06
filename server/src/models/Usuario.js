import mongoose from 'mongoose'

const usuarioSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password_hash: {
      type: String,
      required: true,
      select: false,
    },
    nombre_fiscal: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    telefono: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

usuarioSchema.set('toJSON', {
  transform: (_documento, objeto) => {
    objeto.id = objeto._id.toString()
    delete objeto._id
    delete objeto.password_hash
    return objeto
  },
})

usuarioSchema.statics.findByEmailWithPassword = function findByEmailWithPassword(email) {
  return this.findOne({ email }).select('+password_hash').lean()
}

usuarioSchema.statics.findPublicById = function findPublicById(id) {
  return this.findById(id).select('-password_hash').lean()
}

export const Usuario =
  mongoose.models.Usuario || mongoose.model('Usuario', usuarioSchema)

export function toPublicUser(usuario) {
  return {
    id: String(usuario._id),
    email: usuario.email,
    nombre_fiscal: usuario.nombre_fiscal,
    telefono: usuario.telefono,
  }
}
