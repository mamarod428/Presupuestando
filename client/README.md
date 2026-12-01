# Cliente web de Presupuestando

Aplicación **React + Vite** (módulos ES) del proyecto Presupuestando. La portada muestra el nombre del proyecto y consulta el estado de la API.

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

## Comportamiento de la portada

Llama a `GET /api/health` y muestra uno de estos textos:

- `200` → `La API responde y MongoDB también`
- `503` → `La API responde, pero MongoDB no está disponible`
- Petición fallida → `No se ha podido consultar la API`
