import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { obtenerPresupuestoPublico } from '../api/presupuestos.js'
import { formatearEuros } from '../utils/euros.js'
import { formatearFecha } from '../utils/fechas.js'

const CARGANDO = 'Cargando presupuesto…'
const NO_ENCONTRADO = 'Este enlace no corresponde a ningún presupuesto.'
const CADUCADO =
  'Este enlace ha caducado. Pide al técnico que te comparta uno nuevo.'
const ERROR_CARGA =
  'No se ha podido cargar el presupuesto. Inténtalo de nuevo más tarde.'

export default function PresupuestoPublicoPage() {
  const { token } = useParams()
  const [datos, setDatos] = useState(null)
  const [estado, setEstado] = useState('cargando')

  useEffect(() => {
    let activo = true

    obtenerPresupuestoPublico(token)
      .then((respuesta) => {
        if (activo) {
          setDatos(respuesta)
          setEstado('listo')
        }
      })
      .catch((fallo) => {
        if (!activo) {
          return
        }

        const status = fallo?.response?.status

        if (status === 404) {
          setEstado('no-encontrado')
        } else if (status === 410) {
          setEstado('caducado')
        } else {
          setEstado('error')
        }
      })

    return () => {
      activo = false
    }
  }, [token])

  if (estado === 'cargando') {
    return (
      <main className="auth">
        <section
          className="auth-card presupuesto-publico"
          aria-labelledby="publico-titulo"
        >
          <h1 id="publico-titulo">Presupuesto</h1>
          <p role="status">{CARGANDO}</p>
        </section>
      </main>
    )
  }

  if (estado === 'no-encontrado' || estado === 'caducado') {
    const caducado = estado === 'caducado'

    return (
      <main className="auth">
        <section
          className="auth-card presupuesto-publico"
          aria-labelledby="publico-titulo"
        >
          <h1 id="publico-titulo">
            {caducado ? 'Enlace caducado' : 'Presupuesto no encontrado'}
          </h1>
          <p className="alerta alerta-error" role="alert">
            {caducado ? CADUCADO : NO_ENCONTRADO}
          </p>
        </section>
      </main>
    )
  }

  if (estado === 'error' || !datos) {
    return (
      <main className="auth">
        <section
          className="auth-card presupuesto-publico"
          aria-labelledby="publico-titulo"
        >
          <h1 id="publico-titulo">Presupuesto</h1>
          <p className="alerta alerta-error" role="alert">
            {ERROR_CARGA}
          </p>
        </section>
      </main>
    )
  }

  const { presupuesto, tecnico } = datos
  // Título del documento: el nombre si existe; si el presupuesto es antiguo y
  // no lo trae, un encabezado limpio sin inventar datos. El estado interno
  // («borrador», etc.) nunca se muestra al cliente final en esta vista.
  const tituloPresupuesto = presupuesto.nombre?.trim() || 'Presupuesto'

  return (
    <main className="auth">
      <section
        className="auth-card presupuesto-publico"
        aria-labelledby="publico-titulo"
      >
        <div className="publico-encabezado">
          <div className="publico-encabezado-texto">
            <h1 id="publico-titulo">{tituloPresupuesto}</h1>
            <p className="publico-cliente">
              Para {presupuesto.cliente_nombre}
            </p>
            <p className="publico-caducidad">
              Creado el {formatearFecha(presupuesto.fecha_creacion)} · Válido
              hasta el {formatearFecha(presupuesto.expira_en)}
            </p>
          </div>
        </div>

        <div className="publico-acciones no-print">
          <button
            type="button"
            className="boton"
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" />
            Imprimir / Guardar PDF
          </button>
        </div>

        <dl className="publico-tecnico">
          <dt>Técnico</dt>
          <dd>{tecnico.nombre_fiscal}</dd>
          <dt>Teléfono</dt>
          <dd>{tecnico.telefono}</dd>
        </dl>

        <section aria-labelledby="publico-conceptos-titulo">
          <h2 id="publico-conceptos-titulo">Conceptos</h2>
          <ul className="publico-conceptos">
            {presupuesto.conceptos.map((concepto, indice) => (
              <li
                key={`${concepto.descripcion}-${indice}`}
                className="publico-concepto"
              >
                <div>
                  <p className="publico-concepto-descripcion">
                    {concepto.descripcion}
                  </p>
                  <p className="publico-concepto-cantidad">
                    {concepto.cantidad} ×{' '}
                    {formatearEuros(concepto.precio_unitario_centimos)}
                  </p>
                </div>
                <p className="publico-concepto-importe">
                  {formatearEuros(
                    concepto.cantidad * concepto.precio_unitario_centimos,
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <p className="publico-total">
          <span>Total</span>
          <strong>{formatearEuros(presupuesto.total_centimos)}</strong>
        </p>
      </section>
    </main>
  )
}
