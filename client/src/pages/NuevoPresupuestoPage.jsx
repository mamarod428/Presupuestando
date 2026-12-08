import { useEffect, useState } from 'react'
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
      cliente_nombre: '',
      cliente_telefono: '',
      conceptos: [{ descripcion: '', cantidad: 1, precio: '' }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'conceptos' })
  const conceptosVigilados = useWatch({ control, name: 'conceptos' })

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

    // Solo cliente y conceptos: el total y el estado los fija el servidor.
    const cuerpo = {
      cliente_nombre: valores.cliente_nombre.trim(),
      cliente_telefono: valores.cliente_telefono.trim(),
      conceptos: valores.conceptos.map((concepto) => ({
        descripcion: concepto.descripcion.trim(),
        cantidad: Number(concepto.cantidad),
        precio_unitario_centimos: eurosACentimos(concepto.precio),
      })),
    }

    try {
      await crearPresupuesto(cuerpo)
      navigate('/panel', { replace: true })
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

            {fields.map((field, index) => (
              <div key={field.id} className="concepto">
                <div className="concepto-cabecera">
                  <p className="concepto-titulo">Concepto {index + 1}</p>
                  <button
                    type="button"
                    className="boton-icono"
                    onClick={() => remove(index)}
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

            <button
              type="button"
              className="boton boton-concepto"
              onClick={() => append({ descripcion: '', cantidad: 1, precio: '' })}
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
