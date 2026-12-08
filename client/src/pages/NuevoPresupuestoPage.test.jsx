import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMe } from '../api/auth.js'
import { crearPresupuesto } from '../api/presupuestos.js'
import { formatearEuros } from '../utils/euros.js'
import NuevoPresupuestoPage from './NuevoPresupuestoPage.jsx'

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

vi.mock('../api/presupuestos.js', () => ({
  crearPresupuesto: vi.fn(),
  listarPresupuestos: vi.fn(),
}))

function renderNuevo() {
  return render(
    <MemoryRouter initialEntries={['/nuevo-presupuesto']}>
      <Routes>
        <Route path="/nuevo-presupuesto" element={<NuevoPresupuestoPage />} />
        <Route path="/login" element={<p>Pantalla de login</p>} />
        <Route path="/panel" element={<p>Pantalla del panel</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const usuario = {
  id: '1',
  email: 'tecnico@example.com',
  nombre_fiscal: 'Técnico Ejemplo',
  telefono: '600 123 456',
}

async function rellenarFormulario() {
  fireEvent.change(await screen.findByLabelText('Nombre del cliente'), {
    target: { value: 'Cliente Ejemplo' },
  })
  fireEvent.change(screen.getByLabelText('Teléfono del cliente'), {
    target: { value: '600 987 654' },
  })
  fireEvent.change(screen.getByLabelText('Descripción'), {
    target: { value: 'Sustituir enchufe' },
  })
  fireEvent.change(screen.getByLabelText('Cantidad'), {
    target: { value: '2' },
  })
  fireEvent.change(screen.getByLabelText('Precio (€)'), {
    target: { value: '12,50' },
  })
}

describe('NuevoPresupuestoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMe.mockResolvedValue(usuario)
  })

  it('guarda el presupuesto sin total ni estado y vuelve al panel', async () => {
    crearPresupuesto.mockResolvedValue({ id: 'p1' })

    renderNuevo()
    await rellenarFormulario()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar presupuesto' }))

    expect(await screen.findByText('Pantalla del panel')).toBeInTheDocument()

    expect(crearPresupuesto).toHaveBeenCalledTimes(1)
    const cuerpo = crearPresupuesto.mock.calls[0][0]
    expect(cuerpo).toEqual({
      cliente_nombre: 'Cliente Ejemplo',
      cliente_telefono: '600 987 654',
      conceptos: [
        {
          descripcion: 'Sustituir enchufe',
          cantidad: 2,
          precio_unitario_centimos: 1250,
        },
      ],
    })
    // El total y el estado no se envían: los fija el servidor.
    expect('total_centimos' in cuerpo).toBe(false)
    expect('estado' in cuerpo).toBe(false)
  })

  it('calcula el total en céntimos en vivo al añadir y quitar conceptos', async () => {
    renderNuevo()
    await rellenarFormulario()

    expect(await screen.findByText(formatearEuros(2500))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Añadir concepto' }))
    fireEvent.change(screen.getAllByLabelText('Descripción')[1], {
      target: { value: 'Cable 2,5 mm' },
    })
    fireEvent.change(screen.getAllByLabelText('Cantidad')[1], {
      target: { value: '1' },
    })
    fireEvent.change(screen.getAllByLabelText('Precio (€)')[1], {
      target: { value: '9,90' },
    })

    expect(await screen.findByText(formatearEuros(3490))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Quitar concepto 2' }))

    expect(await screen.findByText(formatearEuros(2500))).toBeInTheDocument()
    expect(screen.queryByLabelText(/Concepto 2/)).toBeNull()
  })

  it('no permite quitar el último concepto', async () => {
    renderNuevo()
    await rellenarFormulario()

    const quitar = screen.getByRole('button', { name: 'Quitar concepto 1' })
    expect(quitar).toBeDisabled()
  })

  it('muestra el error del servidor sin recargar cuando la API responde 400', async () => {
    crearPresupuesto.mockRejectedValue({
      response: {
        status: 400,
        data: { error: 'Datos no válidos' },
      },
    })

    renderNuevo()
    await rellenarFormulario()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar presupuesto' }))

    expect(await screen.findByText('Datos no válidos')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Nuevo presupuesto' }),
    ).toBeInTheDocument()
  })

  it('valida los campos obligatorios antes de llamar a la API', async () => {
    renderNuevo()
    await screen.findByLabelText('Nombre del cliente')

    fireEvent.click(screen.getByRole('button', { name: 'Guardar presupuesto' }))

    expect(
      await screen.findByText('El nombre del cliente es obligatorio'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('El teléfono del cliente es obligatorio'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('La descripción es obligatoria'),
    ).toBeInTheDocument()
    expect(screen.getByText('El precio es obligatorio')).toBeInTheDocument()
    expect(crearPresupuesto).not.toHaveBeenCalled()
  })

  it('redirige al login si no hay sesión válida', async () => {
    getMe.mockRejectedValue({ response: { status: 401 } })

    renderNuevo()

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra un error visible si no se puede comprobar la sesión', async () => {
    getMe.mockRejectedValue({ response: { status: 500 } })

    renderNuevo()

    expect(
      await screen.findByText(
        'No se ha podido cargar tu sesión. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
  })
})
