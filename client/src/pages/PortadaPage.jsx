import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const CONSULTANDO = 'Consultando el estado de la API…'
const API_VIVA = 'La API responde y MongoDB también'
const API_BD_CAIDA = 'La API responde, pero MongoDB no está disponible'
const API_INACCESIBLE = 'No se ha podido consultar la API'

export default function PortadaPage() {
  const [estado, setEstado] = useState(CONSULTANDO)

  useEffect(() => {
    let activo = true

    fetch('/api/health')
      .then((respuesta) => {
        if (activo) {
          setEstado(respuesta.ok ? API_VIVA : API_BD_CAIDA)
        }
      })
      .catch(() => {
        if (activo) {
          setEstado(API_INACCESIBLE)
        }
      })

    return () => {
      activo = false
    }
  }, [])

  return (
    <main className="portada">
      <h1>Presupuestando</h1>
      <p>Presupuestos y tickets desde el móvil.</p>
      <p role="status">{estado}</p>
      <nav aria-label="Acceso a la cuenta">
        <Link className="accion-principal" to="/login">
          Iniciar sesión
        </Link>
        <Link className="accion-secundaria" to="/registro">
          Crear cuenta
        </Link>
      </nav>
    </main>
  )
}
