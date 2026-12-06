import { api } from './client.js'

export async function login(credenciales) {
  const { data } = await api.post('/auth/login', credenciales)
  return data.usuario
}

export async function register(datos) {
  const { data } = await api.post('/auth/register', datos)
  return data.usuario
}

export async function logout() {
  await api.post('/auth/logout')
}

export async function getMe() {
  const { data } = await api.get('/auth/me')
  return data.usuario
}
