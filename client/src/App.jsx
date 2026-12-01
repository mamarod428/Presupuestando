import { useEffect, useState } from 'react'
import './App.css'

const CONSULTANDO = 'Consultando el estado de la API…'
const API_VIVA = 'La API responde y MongoDB también'
const API_BD_CAIDA = 'La API responde, pero MongoDB no está disponible'
const API_INACCESIBLE = 'No se ha podido consultar la API'

export default function App() {
  const [estado, setEstado] = useState(CONSULTANDO)

  useEffect(() => {
    fetch('/api/health')
      .then((respuesta) => {
        setEstado(respuesta.ok ? API_VIVA : API_BD_CAIDA)
      })
      .catch(() => {
        setEstado(API_INACCESIBLE)
      })
  }, [])

  return (
    <main className="portada">
      <h1>Presupuestando</h1>
      <p role="status">{estado}</p>
    </main>
  )
}
