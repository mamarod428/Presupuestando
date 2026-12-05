import bcrypt from 'bcrypt'

const BCRYPT_ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 12

// Hash señuelo para que un email inexistente tarde lo mismo que una contraseña incorrecta.
export const DUMMY_PASSWORD_HASH =
  '$2b$12$WkuORGrITScdXq7R5n6ZzuNlQSurSFP1tW1mNZAvew5Jgn5zRCgdS'

export function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS)
}

export function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash)
}
