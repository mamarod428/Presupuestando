# API del servidor

API REST de **Presupuestando** con Node.js (ES Modules), Express y Mongoose.

## Requisitos

- Node.js `>= 24.22.1` (versión fijada en la documentación del proyecto).
- Una base de datos MongoDB accesible (local o MongoDB Atlas).

## Puesta en marcha

```bash
cd server
npm ci
cp .env.example .env   # ajusta PORT, MONGODB_URI y JWT_SECRET
npm start
```

Durante el desarrollo:

```bash
npm run dev   # reinicia el servidor al guardar cambios
```

Variables de entorno (ver `.env.example`):

| Variable | Por defecto | Uso |
|---|---|---|
| `NODE_ENV` | `development` | `production` activa la cookie `Secure` y el modo de producción. |
| `PORT` | `3000` | Puerto HTTP de la API. |
| `MONGODB_URI` | — | Cadena de conexión de MongoDB. Sin ella, `/api/health` responde `503`. |
| `JWT_SECRET` | — | Secreto para firmar los JWT. **Mínimo 32 caracteres.** |
| `CLIENT_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | Orígenes permitidos para peticiones que cambian estado, separados por coma. En producción, la URL de Vercel. |
| `CLOUDINARY_CLOUD_NAME` | — | Cloud name de Cloudinary. |
| `CLOUDINARY_API_KEY` | — | API key de Cloudinary. |
| `CLOUDINARY_API_SECRET` | — | API secret de Cloudinary. |

Genera un `JWT_SECRET` seguro con:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

No escribas secretos reales en `.env.example` ni en el repositorio.

## Endpoints

### `GET /api/health`

Comprueba el estado de la conexión con MongoDB.

| Situación | Código | Cuerpo |
|---|---|---|
| MongoDB conectado (`readyState === 1`) | `200` | `{ "status": "ok", "db": "connected" }` |
| MongoDB no conectado | `503` | `{ "status": "error", "db": "disconnected" }` |

### Autenticación

| Método y ruta | Cuerpo | Éxito | Errores |
|---|---|---|---|
| `POST /api/auth/register` | `{ email, password, nombre_fiscal, telefono }` | `201 { usuario }` | `400` datos inválidos, `409` email duplicado, `403` CSRF |
| `POST /api/auth/login` | `{ email, password }` | `200 { usuario }` + cookie | `400`, `401` credenciales incorrectas, `429` demasiados intentos, `403` CSRF |
| `GET /api/auth/me` | — | `200 { usuario }` | `401` sin sesión válida |
| `POST /api/auth/logout` | — | `204` y cookie borrada | `403` CSRF |

`usuario` contiene `{ id, email, nombre_fiscal, telefono }`; nunca incluye `password_hash`.

La sesión viaja en la cookie `presupuestando_session`:

- `HttpOnly`: JavaScript del navegador no puede leerla.
- `SameSite=Lax`: reduce el riesgo de CSRF.
- `Secure`: solo con `NODE_ENV=production` y HTTPS.
- `Path=/` y duración de 2 horas.

### Presupuestos

Todas las rutas exigen sesión. El propietario sale siempre de la cookie.

| Método y ruta | Cuerpo | Éxito | Errores |
|---|---|---|---|
| `POST /api/presupuestos` | `{ cliente_nombre, cliente_telefono, conceptos }` | `201 { presupuesto }` | `400` datos inválidos, `401` sin sesión, `403` CSRF |
| `GET /api/presupuestos` | — | `200 { presupuestos }` | `401` sin sesión |
| `GET /api/presupuestos/:id` | — | `200 { presupuesto, tickets }` | `400` id inválido, `401` sin sesión, `404` presupuesto ajeno o inexistente |

`GET /api/presupuestos/:id` devuelve el detalle privado: el presupuesto con
`toPublicPresupuesto` y sus tickets asociados con `toPublicTicket`. Los tickets
se consultan también por `usuario_id` de la sesión (defensa en profundidad).

### Tickets

Todas las rutas exigen sesión. El propietario sale siempre de la cookie, nunca
del cuerpo de la petición.

| Método y ruta | Cuerpo | Éxito | Errores |
|---|---|---|---|
| `POST /api/tickets` | `multipart/form-data` con `imagen` y `presupuesto_id` opcional | `201 { ticket }` | `400` datos o presupuesto inválidos, `401` sin sesión, `403` CSRF, `413` imagen > 5 MB, `502` Cloudinary |
| `GET /api/tickets` | — | `200 { tickets }` | `401` sin sesión |
| `PATCH /api/tickets/:id` | `{ presupuesto_id: "<id>" \| null }` | `200 { ticket }` | `400` id o cuerpo inválido, `401` sin sesión, `403` CSRF, `404` ticket/presupuesto ajeno o inexistente |
| `DELETE /api/tickets/:id` | — | `204` | `400` id inválido, `401` sin sesión, `403` CSRF, `404` ticket ajeno o inexistente, `502` Cloudinary |

`ticket` contiene `{ id, usuario_id, presupuesto_id, url_imagen, fecha_subida }`.
`presupuesto_id` puede ser `null`. El `cloudinary_public_id` es interno y no se
devuelve al cliente. Al borrar se elimina primero la imagen de Cloudinary y
después el documento de MongoDB.

`PATCH /api/tickets/:id` solo acepta `presupuesto_id`: un id de un presupuesto
propio para vincular, o `null` para desvincular. El ticket debe pertenecer al
técnico de la sesión; si el ticket o el presupuesto son ajenos o no existen, se
responde `404` sin revelar cuál de los dos falla. No se pueden enviar otros
campos (anti *mass assignment*).

### CSRF

Todas las peticiones `POST`, `PUT`, `PATCH` y `DELETE` deben enviar la cabecera:

```http
X-Requested-With: XMLHttpRequest
```

Si la petición incluye `Origin`, debe coincidir con uno de los valores de
`CLIENT_ORIGIN`. El cliente Axios ya envía esta cabecera.

### Límite de intentos

`POST /api/auth/login` permite 5 fallos por combinación de email e IP en una
ventana de 15 minutos. El sexto intento responde `429` con `Retry-After`. El
contador se guarda en memoria y se reinicia con el proceso; para varias
instancias en producción haría falta un almacén compartido.

## Comprobaciones

```bash
npm run lint   # ESLint (flat config)
npm test       # Vitest + Supertest
```

Las pruebas mockean los modelos y `db.js`, por lo que no necesitan una conexión
real a MongoDB ni a Cloudinary. Cubren autenticación, presupuestos y tickets:
subida, listado por propietario, detalle privado con tickets asociados,
vinculación y desvinculación, borrado con `cloudinary_public_id`, presupuesto
opcional y errores de sesión, CSRF, ids inválidos, recursos ajenos (`404`),
tamaño y servicios externos.

## Estructura

```
server/
├── src/
│   ├── app.js                 # createApp(): Express, middlewares y rutas (sin listen)
│   ├── server.js              # punto de entrada: valida JWT_SECRET, escucha y conecta
│   ├── db.js                  # conexión y estado de Mongoose
│   ├── auth/                  # bcrypt, JWT, validación y límite de login
│   ├── middleware/            # csrf y requireAuth
│   ├── models/                # Usuario, Presupuesto y Ticket
│   ├── presupuestos/          # config y validación de presupuestos
│   ├── routes/                # auth, presupuestos y tickets
│   ├── services/              # Cloudinary
│   ├── tickets/              # config, firma de imagen y subida
│   └── utils/objectId.js      # patrón compartido de ObjectId
├── tests/                     # auth, health, presupuestos, tickets y setup
├── vitest.config.js
└── eslint.config.js
```
