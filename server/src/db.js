import mongoose from 'mongoose'

const CONNECTED = 1

export function isDbConnected() {
  return mongoose.connection.readyState === CONNECTED
}

export async function connectDb(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI no está definida')
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  })

  return mongoose.connection
}
