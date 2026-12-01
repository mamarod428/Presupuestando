# API del servidor

API REST de **Presupuestando** con Node.js (ES Modules), Express y Mongoose.

## Requisitos

- Node.js `>= 24.22.1` (versión fijada en la documentación del proyecto).
- Una base de datos MongoDB accesible (local o MongoDB Atlas).

## Puesta en marcha

```bash
cd server
npm ci
cp .env.example .env   # ajusta PORT y MONGODB_URI
npm start
```

Durante el desarrollo:

```bash
npm run dev   # reinicia el servidor al guardar cambios
```

Variables de entorno (ver `.env.example`):

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP de la API. |
| `MONGODB_URI` | — | Cadena de conexión de MongoDB. Sin ella, `/api/health` responde `503`. |

## Endpoint

### `GET /api/health`

Comprueba el estado de la conexión con MongoDB.

| Situación | Código | Cuerpo |
|---|---|---|
| MongoDB conectado (`readyState === 1`) | `200` | `{ "status": "ok", "db": "connected" }` |
| MongoDB no conectado | `503` | `{ "status": "error", "db": "disconnected" }` |

El servidor empieza a escuchar antes de conectar con la base de datos: si MongoDB no
está disponible al arrancar, el proceso sigue vivo y el endpoint informa del fallo.

## Comprobaciones

```bash
npm run lint   # ESLint (flat config)
npm test       # Vitest + Supertest
```

Las pruebas de `GET /api/health` mockean el módulo `mongoose` y simulan
`readyState` a `1` y `0`, por lo que no necesitan una conexión real a MongoDB.

## Estructura

```
server/
├── src/
│   ├── app.js       # createApp(): Express y rutas (sin listen)
│   ├── db.js        # conexión y estado de Mongoose
│   └── server.js    # punto de entrada: lee PORT, escucha y conecta
├── tests/
│   └── health.test.js
└── eslint.config.js
```
