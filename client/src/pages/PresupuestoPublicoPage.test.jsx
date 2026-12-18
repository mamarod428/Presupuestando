import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { obtenerPresupuestoPublico } from '../api/presupuestos.js'
import PresupuestoPublicoPage from './PresupuestoPublicoPage.jsx'

vi.mock('../api/presupuestos.js', () => ({
  generarEnlacePublico: vi.fn(),
  obtenerPresupuestoPublico: vi.fn(),
}))

function renderPublica() {
  return render(
    <MemoryRouter initialEntries={['/p/token-x']}>
      <Routes>
        <Route path="/p/:token" element={<PresupuestoPublicoPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const datosPublicos = {
  presupuesto: {
    id: 'p1',
    cliente_nombre: 'Cliente Ejemplo',
    conceptos: [
      {
        descripcion: 'Sustituir enchufe',
        cantidad: 2,
        precio_unitario_centimos: 1250,
      },
      {
        descripcion: 'Cable 2,5 mm',
        cantidad: 1,
        precio_unitario_centimos: 990,
      },
    ],
    total_centimos: 3490,
    estado: 'enviado',
    fecha_creacion: '2026-12-08T12:00:00.000Z',
    expira_en: '2026-12-22T12:00:00.000Z',
  },
  tecnico: {
    nombre_fiscal: 'Técnico Ejemplo',
    telefono: '600 123 456',
  },
}

describe('PresupuestoPublicoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra el desglose, el total y los datos comerciales del técnico', async () => {
    obtenerPresupuestoPublico.mockResolvedValue(datosPublicos)

    renderPublica()

    // Se espera al contenido final: el estado de carga comparte el mismo h1.
    expect(await screen.findByText('Para Cliente Ejemplo')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Presupuesto' }),
    ).toBeInTheDocument()
    expect(obtenerPresupuestoPublico).toHaveBeenCalledWith('token-x')
    expect(screen.getByText(/Válido hasta el/)).toBeInTheDocument()

    expect(screen.getByText('Sustituir enchufe')).toBeInTheDocument()
    expect(screen.getByText('2 × 12,50 €')).toBeInTheDocument()
    expect(screen.getByText('25,00 €')).toBeInTheDocument()
    expect(screen.getByText('34,90 €')).toBeInTheDocument()

    expect(screen.getByText('Técnico Ejemplo')).toBeInTheDocument()
    expect(screen.getByText('600 123 456')).toBeInTheDocument()
  })

  it('usa el nombre del presupuesto como título si existe', async () => {
    obtenerPresupuestoPublico.mockResolvedValue({
      ...datosPublicos,
      presupuesto: {
        ...datosPublicos.presupuesto,
        nombre: 'Instalación de enchufes',
        estado: 'borrador',
      },
    })

    renderPublica()

    expect(
      await screen.findByRole('heading', {
        name: 'Instalación de enchufes',
      }),
    ).toBeInTheDocument()
    // El estado interno de gestión nunca llega al cliente final.
    expect(screen.queryByText(/borrador/i)).not.toBeInTheDocument()
  })

  it('llama a window.print() desde el botón de imprimir', async () => {
    obtenerPresupuestoPublico.mockResolvedValue(datosPublicos)
    window.print = vi.fn()

    renderPublica()

    fireEvent.click(
      await screen.findByRole('button', { name: /Imprimir \/ Guardar PDF/ }),
    )

    expect(window.print).toHaveBeenCalledTimes(1)
  })

  it('muestra la pantalla de no encontrado con un 404', async () => {
    obtenerPresupuestoPublico.mockRejectedValue({
      response: { status: 404 },
    })

    renderPublica()

    expect(
      await screen.findByRole('heading', { name: 'Presupuesto no encontrado' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Este enlace no corresponde a ningún presupuesto.'),
    ).toBeInTheDocument()
  })

  it('muestra la pantalla de caducado con un 410', async () => {
    obtenerPresupuestoPublico.mockRejectedValue({
      response: { status: 410 },
    })

    renderPublica()

    expect(
      await screen.findByRole('heading', { name: 'Enlace caducado' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/ha caducado\. Pide al técnico/),
    ).toBeInTheDocument()
  })

  it('muestra un error genérico si la carga falla por otro motivo', async () => {
    obtenerPresupuestoPublico.mockRejectedValue({
      response: { status: 500 },
    })

    renderPublica()

    expect(
      await screen.findByText(/No se ha podido cargar el presupuesto/),
    ).toBeInTheDocument()
  })
})
