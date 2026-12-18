import { useEffect, useRef, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getMe } from '../api/auth.js'
import { crearPresupuesto } from '../api/presupuestos.js'
import { eurosACentimos, formatearEuros } from '../utils/euros.js'

const CARGANDO = 'Comprobando tu sesión…'
const ERROR_CARGA = 'No se ha podido cargar tu sesión. Inténtalo de nuevo.'
const ERROR_GUARDADO =
  'No se ha podido guardar el presupuesto. Inténtalo de nuevo.'

const PRECIO_PATTERN = /^\d+(?:[.,]\d{1,2})?$/

function mensajeDeError(error) {
  const status = error?.response?.status

  if (status === 400) {
    return error.response?.data?.error || 'Datos no válidos'
  }

  return error?.response?.data?.error || ERROR_GUARDADO
}

export default function NuevoPresupuestoPage() {
  const navigate = useNavigate()
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorSesion, setErrorSesion] = useState('')

  const {
    register: registerField,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onTouched',
    defaultValues: {
      nombre: '',
      cliente_nombre: '',
      cliente_telefono: '',
      conceptos: [{ descripcion: '', cantidad: 1, precio: '' }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'conceptos' })
  const conceptosVigilados = useWatch({ control, name: 'conceptos' })

  // Conceptos como páginas deslizables: el índice activo solo desplaza la
  // pista; todos los campos siguen montados para no perder valores de
  // react-hook-form. Las páginas no activas llevan `inert` (fuera del árbol
  // de accesibilidad y del orden de tabulación).
  const [paginaActiva, setPaginaActiva] = useState(0)
  const focoPendienteRef = useRef(false)
  const paginaSegura = Math.min(
    paginaActiva,
    Math.max(fields.length - 1, 0),
  )

  useEffect(() => {
    if (focoPendienteRef.current) {
      focoPendienteRef.current = false
      document
        .getElementById(`concepto-${paginaSegura}-descripcion`)
        ?.focus()
    }
  }, [paginaSegura])

  const irAConcepto = (indice) => {
    focoPendienteRef.current = true
    setPaginaActiva(indice)
  }

  const anadirConcepto = () => {
    append({ descripcion: '', cantidad: 1, precio: '' })
    // fields.length es el número actual: ese índice es la página nueva.
    irAConcepto(fields.length)
  }

  const quitarConcepto = (indice) => {
    remove(indice)
    const totalTrasQuitar = fields.length - 1
    setPaginaActiva((actual) => {
      if (actual > indice) {
        return actual - 1
      }
      return Math.min(actual, totalTrasQuitar - 1)
    })
  }

  useEffect(() => {
    let activo = true

    getMe()
      .then((datos) => {
        if (!activo) {
          return
        }

        setUsuario(datos)
        setCargando(false)
      })
      .catch((fallo) => {
        if (!activo) {
          return
        }

        if (fallo?.response?.status === 401) {
          navigate('/login', { replace: true })
          return
        }

        setErrorSesion(ERROR_CARGA)
        setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [navigate])

  // Total en céntimos calculado en vivo desde los campos vigilados.
  const totalCentimos = (conceptosVigilados ?? []).reduce((total, concepto) => {
    const centimos = eurosACentimos(concepto?.precio)
    const cantidad = Number.parseInt(concepto?.cantidad, 10)

    if (!Number.isFinite(centimos) || !Number.isInteger(cantidad)) {
      return total
    }

    return total + centimos * cantidad
  }, 0)

  const enviar = async (valores) => {
    clearErrors('root')

    // Solo nombre, cliente y conceptos: el total y el estado los fija el servidor.
    const cuerpo = {
      nombre: valores.nombre.trim(),
      cliente_nombre: valores.cliente_nombre.trim(),
      cliente_telefono: valores.cliente_telefono.trim(),
      conceptos: valores.conceptos.map((concepto) => ({
        descripcion: concepto.descripcion.trim(),
        cantidad: Number(concepto.cantidad),
        precio_unitario_centimos: eurosACentimos(concepto.precio),
      })),
    }

    try {
      const creado = await crearPresupuesto(cuerpo)
      navigate(`/presupuestos/${creado.id}`, { replace: true })
    } catch (fallo) {
      setError('root', { message: mensajeDeError(fallo) })
    }
  }

  if (cargando) {
    return (
      <main className="auth">
        <p role="status">{CARGANDO}</p>
      </main>
    )
  }

  if (!usuario) {
    return (
      <main className="auth">
        <section className="auth-card" aria-labelledby="nuevo-error-titulo">
          <h1 id="nuevo-error-titulo">Nuevo presupuesto</h1>
          <p className="alerta alerta-error" role="alert">
            {errorSesion || ERROR_CARGA}
          </p>
          <Link className="boton" to="/login">
            Volver a iniciar sesión
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="auth">
      <section className="auth-card panel" aria-labelledby="nuevo-titulo">
        <h1 id="nuevo-titulo">Nuevo presupuesto</h1>
        <p className="auth-intro">
          Rellena los datos del cliente y los conceptos del trabajo.
        </p>

        <form onSubmit={handleSubmit(enviar)} noValidate>
          {/* Datos persistentes: siempre visibles, fuera del deslizador de
              conceptos para no perderlos al cambiar de página. */}
          <div className="campo">
            <label htmlFor="nombre-presupuesto">Nombre del presupuesto</label>
            <input
              id="nombre-presupuesto"
              type="text"
              maxLength={120}
              aria-invalid={errors.nombre ? 'true' : 'false'}
              aria-describedby={
                errors.nombre ? 'nombre-presupuesto-error' : undefined
              }
              {...registerField('nombre', {
                required: 'El nombre del presupuesto es obligatorio',
                minLength: {
                  value: 2,
                  message:
                    'El nombre del presupuesto debe tener al menos 2 caracteres',
                },
                maxLength: {
                  value: 120,
                  message:
                    'El nombre del presupuesto no puede superar los 120 caracteres',
                },
              })}
            />
            {errors.nombre ? (
              <p
                className="campo-error"
                id="nombre-presupuesto-error"
                role="alert"
              >
                {errors.nombre.message}
              </p>
            ) : null}
          </div>

          <div className="campo">
            <label htmlFor="cliente-nombre">Nombre del cliente</label>
            <input
              id="cliente-nombre"
              type="text"
              maxLength={120}
              aria-invalid={errors.cliente_nombre ? 'true' : 'false'}
              aria-describedby={
                errors.cliente_nombre ? 'cliente-nombre-error' : undefined
              }
              {...registerField('cliente_nombre', {
                required: 'El nombre del cliente es obligatorio',
                minLength: {
                  value: 2,
                  message: 'El nombre debe tener al menos 2 caracteres',
                },
                maxLength: {
                  value: 120,
                  message: 'El nombre no puede superar los 120 caracteres',
                },
              })}
            />
            {errors.cliente_nombre ? (
              <p className="campo-error" id="cliente-nombre-error" role="alert">
                {errors.cliente_nombre.message}
              </p>
            ) : null}
          </div>

          <div className="campo">
            <label htmlFor="cliente-telefono">Teléfono del cliente</label>
            <input
              id="cliente-telefono"
              type="tel"
              inputMode="tel"
              maxLength={20}
              aria-invalid={errors.cliente_telefono ? 'true' : 'false'}
              aria-describedby={
                errors.cliente_telefono ? 'cliente-telefono-error' : undefined
              }
              {...registerField('cliente_telefono', {
                required: 'El teléfono del cliente es obligatorio',
                pattern: {
                  value: /^\+?[0-9\s-]{6,20}$/,
                  message:
                    'El teléfono debe tener entre 6 y 20 dígitos, espacios o guiones',
                },
              })}
            />
            {errors.cliente_telefono ? (
              <p
                className="campo-error"
                id="cliente-telefono-error"
                role="alert"
              >
                {errors.cliente_telefono.message}
              </p>
            ) : null}
          </div>

          <div className="conceptos">
            <h2>Conceptos</h2>

            <nav
              className="conceptos-indice"
              aria-label="Conceptos del presupuesto"
            >
              <ol>
                {fields.map((field, index) => (
                  <li key={field.id}>
                    <button
                      type="button"
                      className="concepto-paso"
                      aria-current={
                        index === paginaSegura ? 'step' : undefined
                      }
                      aria-label={`Ir al concepto ${index + 1}`}
                      onClick={() => irAConcepto(index)}
                    >
                      {index + 1}
                    </button>
                  </li>
                ))}
              </ol>
              <p className="conceptos-contador" role="status">
                Concepto {paginaSegura + 1} de {fields.length}
              </p>
            </nav>

            <div className="conceptos-viewport">
              <div
                className="conceptos-pista"
                style={{
                  transform: `translateX(-${paginaSegura * 100}%)`,
                }}
              >
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="concepto concepto-pagina"
                inert={index !== paginaSegura}
              >
                <div className="concepto-cabecera">
                  <p className="concepto-titulo">Concepto {index + 1}</p>
                  <button
                    type="button"
                    className="boton-icono"
                    onClick={() => quitarConcepto(index)}
                    disabled={fields.length === 1}
                    aria-label={`Quitar concepto ${index + 1}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Quitar
                  </button>
                </div>

                <div className="campo">
                  <label htmlFor={`concepto-${index}-descripcion`}>
                    Descripción
                  </label>
                  <input
                    id={`concepto-${index}-descripcion`}
                    type="text"
                    maxLength={200}
                    aria-invalid={
                      errors.conceptos?.[index]?.descripcion ? 'true' : 'false'
                    }
                    {...registerField(`conceptos.${index}.descripcion`, {
                      required: 'La descripción es obligatoria',
                      minLength: {
                        value: 2,
                        message: 'La descripción debe tener al menos 2 caracteres',
                      },
                      maxLength: {
                        value: 200,
                        message:
                          'La descripción no puede superar los 200 caracteres',
                      },
                    })}
                  />
                  {errors.conceptos?.[index]?.descripcion ? (
                    <p className="campo-error" role="alert">
                      {errors.conceptos[index].descripcion.message}
                    </p>
                  ) : null}
                </div>

                <div className="concepto-fila-numeros">
                  <div className="campo">
                    <label htmlFor={`concepto-${index}-cantidad`}>
                      Cantidad
                    </label>
                    <input
                      id={`concepto-${index}-cantidad`}
                      type="number"
                      min={1}
                      max={10000}
                      step={1}
                      inputMode="numeric"
                      aria-invalid={
                        errors.conceptos?.[index]?.cantidad ? 'true' : 'false'
                      }
                      {...registerField(`conceptos.${index}.cantidad`, {
                        required: 'La cantidad es obligatoria',
                        valueAsNumber: true,
                        min: {
                          value: 1,
                          message: 'La cantidad debe ser al menos 1',
                        },
                        max: {
                          value: 10000,
                          message: 'La cantidad no puede superar 10000',
                        },
                        validate: {
                          entero: (valor) =>
                            Number.isInteger(valor) ||
                            'La cantidad debe ser un número entero',
                        },
                      })}
                    />
                    {errors.conceptos?.[index]?.cantidad ? (
                      <p className="campo-error" role="alert">
                        {errors.conceptos[index].cantidad.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="campo">
                    <label htmlFor={`concepto-${index}-precio`}>
                      Precio (€)
                    </label>
                    <input
                      id={`concepto-${index}-precio`}
                      type="text"
                      inputMode="decimal"
                      placeholder="12,50"
                      aria-invalid={
                        errors.conceptos?.[index]?.precio ? 'true' : 'false'
                      }
                      {...registerField(`conceptos.${index}.precio`, {
                        required: 'El precio es obligatorio',
                        pattern: {
                          value: PRECIO_PATTERN,
                          message:
                            'El precio debe ser un número en euros, p. ej. 12,50',
                        },
                        validate: {
                          tope: (valor) =>
                            eurosACentimos(valor) <= 100000000 ||
                            'El precio no puede superar 1000000 euros',
                        },
                      })}
                    />
                    {errors.conceptos?.[index]?.precio ? (
                      <p className="campo-error" role="alert">
                        {errors.conceptos[index].precio.message}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
              </div>
            </div>

            <div className="conceptos-navegacion">
              <button
                type="button"
                className="boton boton-secundario"
                disabled={paginaSegura === 0}
                onClick={() => irAConcepto(paginaSegura - 1)}
              >
                Atrás
              </button>
              <button
                type="button"
                className="boton boton-secundario"
                disabled={paginaSegura >= fields.length - 1}
                onClick={() => irAConcepto(paginaSegura + 1)}
              >
                Siguiente
              </button>
            </div>

            <button
              type="button"
              className="boton boton-concepto"
              onClick={anadirConcepto}
            >
              <Plus size={16} aria-hidden="true" />
              Añadir concepto
            </button>
          </div>

          <p className="total-vivo" role="status">
            <span>Total</span>
            <strong>{formatearEuros(totalCentimos)}</strong>
          </p>

          {errors.root ? (
            <p className="alerta alerta-error" role="alert">
              {errors.root.message}
            </p>
          ) : null}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Guardar presupuesto'}
          </button>
        </form>
      </section>
    </main>
  )
}
