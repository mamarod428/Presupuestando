# Presupuestando

Aplicación web *mobile-first* para que profesionales autónomos de oficios preparen presupuestos y archiven tickets de gastos desde el lugar de trabajo.

## El problema

El equipo quiere comprobar si los profesionales de oficios necesitan una forma más directa de crear y compartir presupuestos y guardar justificantes desde el móvil. La necesidad aún está pendiente de validación con entrevistas y datos de usuarios; no se presenta como un resultado de investigación ya demostrado.

## El equipo

| Persona | GitHub | Rol técnico |
|---|---|---|
| Dylan Bauti Huelva | [@dbauhue1708](https://github.com/dbauhue1708) | Frontend Lead & UX |
| Manuel Amado Rodríguez | [@mamarod428](https://github.com/mamarod428) | Backend Lead & Auth |
| José Luis Yuani Barea | [@jyuanib](https://github.com/jyuanib) | Database Manager & QA/DevOps |

## Stack

- **Frontend:** React, Vite, React Router, Zustand, Axios, React Hook Form, Lucide y CSS nativo.
- **Backend:** Node.js, Express, JWT y bcrypt.
- **Datos y archivos:** MongoDB Atlas y Cloudinary.
- **Despliegue previsto:** Vercel (frontend) y Render (API), sujeto a los límites y condiciones de sus planes.

## Cómo arrancarlo

Necesitas Node.js 24 y MongoDB arrancado en local. Cada carpeta es un paquete npm independiente: ejecuta los comandos dentro de su carpeta.

**Servidor (`server/`)**

```sh
cp .env.example .env   # rellena MONGODB_URI y JWT_SECRET (obligatoria, mínimo 32 caracteres)
npm ci
npm run dev
```

Escucha en `http://127.0.0.1:3000` y se conecta a MongoDB al arrancar.

**Cliente (`client/`)** — en otra terminal:

```sh
npm ci
npm run dev
```

Abre `http://localhost:5173`: Vite redirige `/api` al servidor. La portada muestra uno de estos tres mensajes:

- «La API responde y MongoDB también» — todo en marcha.
- «La API responde, pero MongoDB no está disponible» — MongoDB parado.
- «No se ha podido consultar la API» — Express parado.

Las comprobaciones: `npm run lint` y `npm test` en cada carpeta.

## Enlaces

- Tablero: [GitHub Projects](https://github.com/users/mamarod428/projects/7)
- Contrato de equipo: [docs/CONTRATO.md](docs/CONTRATO.md)
- Propuesta final: [docs/PROPUESTA.md](docs/PROPUESTA.md)
- Documentos de las fases: [docs/propuesta/](docs/propuesta/)
- Ficha de seguimiento: [Ficha de seguimiento](docs/SEGUIMIENTO.md)
- Despliegue en Render y Vercel: [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)