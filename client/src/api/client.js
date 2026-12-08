import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 10000,
})

api.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest'
