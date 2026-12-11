# Cliente web de Presupuestando

Aplicación **React + Vite** (módulos ES) del proyecto Presupuestando. La portada muestra el nombre del proyecto y consulta el estado de la API. Incluye registro, inicio de sesión, panel del técnico, presupuestos, tickets con cámara o galería y cierre de sesión.

## Arrancar en desarrollo

    npm ci
    npm run dev

Abre `http://localhost:5173`. Vite redirige las llamadas `/api` al backend de `server/` (`http://127.0.0.1:3000`).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en el puerto 5173 |
| `npm run lint` | ESLint |
| `npm test` | Vitest en single run (jsdom + Testing Library) |
| `npm run build` | Build de producción en `dist/` |

## Rutas

| Ruta | Pantalla |
|---|---|
| `/` | Portada con el estado de la API |
| `/login` | Inicio de sesión |
| `/registro` | Creación de cuenta |
| `/panel` | Datos del técnico autenticado y sus presupuestos |
| `/nuevo-presupuesto` | Formulario de presupuesto |
| `/tickets` | Subida y listado de tickets |

Una ruta desconocida redirige a `/`.

## Comportamiento de la portada

Llama a `GET /api/health` y muestra uno de estos textos:

- `200` → `La API responde y MongoDB también`
- `503` → `La API responde, pero MongoDB no está disponible`
- Petición fallida → `No se ha podido consultar la API`

## Autenticación

- `src/api/client.js` crea una instancia de Axios con `baseURL: '/api'`,
  `withCredentials: true` y la cabecera `X-Requested-With: XMLHttpRequest`.
- El JWT **no** se guarda en `localStorage`, `sessionStorage` ni Zustand. El
  servidor lo envía en una cookie `HttpOnly`; el navegador la adjunta sola.
- Zustand (`src/store/uiStore.js`) solo guarda un aviso de interfaz no sensible,
  como el mensaje de cuenta creada que se muestra en el login.
- Los formularios usan React Hook Form y muestran los errores del servidor sin
  recargar la página: `401` al iniciar sesión, `409` por email duplicado y `400`
  por campos no válidos.
- `/panel` consulta `GET /api/auth/me`; si responde `401`, redirige a `/login`.

## Tickets

- `/tickets` usa un `<input type="file">` con
  `accept="image/jpeg,image/png,image/webp"` y sin `capture`, para que el móvil
  ofrezca cámara o galería.
- Antes de subir, `src/utils/compressImage.js` redimensiona con `<canvas>` y
  exporta JPEG hasta dejarlo por debajo de 500 KB.
- `src/api/tickets.js` reutiliza la instancia de Axios con
  `withCredentials: true` y `X-Requested-With: XMLHttpRequest`.
- El listado muestra miniatura, fecha y un botón de borrado de al menos 44 px.
- Si el servidor responde `401`, la pantalla redirige a `/login`.

Los estilos son CSS nativo *mobile-first* con variables declaradas en
`src/index.css`; no se usa ningún framework de CSS.
