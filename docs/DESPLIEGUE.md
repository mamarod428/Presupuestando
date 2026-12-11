# Despliegue en Render y Vercel

Arquitectura prevista:

```text
Navegador → Vercel (React + Vite)
          → rewrite /api → Render (Express)
          → MongoDB Atlas + Cloudinary
```

El navegador llama siempre a `/api` en el mismo origen de Vercel. Vercel reenvía
esas peticiones a Render, de modo que la cookie `presupuestando_session`
(`HttpOnly`, `SameSite=Lax`, `Secure` en producción) sigue funcionando sin abrir
CORS ni usar `SameSite=None`.

## 1. Requisitos previos

- Repositorio en GitHub con las ramas `main` y `develop`.
- Cuenta en [MongoDB Atlas](https://www.mongodb.com/atlas), [Cloudinary](https://cloudinary.com/)
  y [Render](https://render.com/).
- Cuenta en [Vercel](https://vercel.com/).
- Node.js 24 en local para comprobar el build antes de desplegar.

## 2. Variables de entorno

| Variable | Dónde se configura | Obligatoria | Uso |
|---|---|---|---|
| `NODE_ENV` | Render | Sí | `production` activa la cookie `Secure` y `trust proxy`. |
| `PORT` | Render | No | Render la inyecta; en local vale `3000`. |
| `MONGODB_URI` | Render | Sí | Cadena de conexión de Atlas. |
| `JWT_SECRET` | Render | Sí | Mínimo 32 caracteres; no se versiona. |
| `CLIENT_ORIGIN` | Render | Sí | URL exacta de Vercel, por ejemplo `https://presupuestando.vercel.app`. |
| `CLOUDINARY_CLOUD_NAME` | Render | Sí | Cloud name de Cloudinary. |
| `CLOUDINARY_API_KEY` | Render | Sí | API key de Cloudinary. |
| `CLOUDINARY_API_SECRET` | Render | Sí | API secret de Cloudinary. |

En Vercel **no** se configura ningún secreto. Cualquier variable `VITE_*` acaba
en el JavaScript público del navegador.

Genera el secreto JWT con:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

## 3. MongoDB Atlas

1. Crea un cluster y una base de datos `presupuestando`.
2. Crea un usuario de base de datos con permisos `readWrite` solo sobre esa base.
3. En *Network Access*, permite la salida de Render:
   - Plan gratuito: Render usa IPs de salida dinámicas; tendrás que permitir
     `0.0.0.0/0` y compensar con una contraseña larga y rotación periódica.
   - Plan con IPs estáticas: permite solo esas IPs.
4. Copia la cadena `mongodb+srv://.../presupuestando?retryWrites=true&w=majority`
   y guárdala como `MONGODB_URI` en Render.

## 4. Cloudinary

1. Copia el *cloud name*, la *API key* y el *API secret* del dashboard.
2. Configúralos solo en Render.
3. Las imágenes se guardan en la carpeta `presupuestando/tickets` y el servidor
   conserva su `cloudinary_public_id` para poder borrarlas.

## 5. Render (API)

### Opción A: Blueprint

El archivo `render.yaml` de la raíz del repositorio describe el servicio con
`rootDir: server`. En Render, crea un *Blueprint* apuntando al repositorio y
completa los valores marcados con `sync: false`.

### Opción B: manual

Crea un *Web Service* con:

| Campo | Valor |
|---|---|
| Repository | Tu repositorio de GitHub |
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Añade las variables de la tabla anterior. No fijes `PORT`: Render la asigna.

Cuando termine el despliegue, comprueba:

```text
https://TU-API.onrender.com/api/health
```

Debe responder `200 { "status": "ok", "db": "connected" }`. Si responde `503`,
revisa `MONGODB_URI` y la lista de acceso de Atlas.

## 6. Vercel (cliente)

1. Importa el repositorio y selecciona `client` como *Root Directory*.
2. Framework preset: Vite. Build: `npm run build`. Output: `dist`.
3. Sustituye `TU-API` en `client/vercel.json` por el host real de Render:

   ```json
   {
     "source": "/api/:path*",
     "destination": "https://presupuestando-api.onrender.com/api/:path*"
   }
   ```

   El destino de un rewrite no admite variables de entorno; si cambia la URL de
   Render, actualiza este archivo y vuelve a desplegar.
4. Despliega. La regla final `/(.*)` → `/index.html` permite recargar rutas como
   `/tickets` o `/panel` sin obtener un `404`.
5. Copia la URL pública de Vercel (por ejemplo,
   `https://presupuestando.vercel.app`) y úsala como `CLIENT_ORIGIN` en Render.
   Si añades un dominio propio, añade también ese origen separado por coma.

`CLIENT_ORIGIN` debe coincidir exactamente con el origen del navegador, sin
barra final. Por ejemplo:

```text
CLIENT_ORIGIN=https://presupuestando.vercel.app
```

## 7. Comprobación de humo

1. Abre la URL de Vercel y registra un usuario.
2. Inicia sesión; la cookie debe quedar en el navegador como `HttpOnly`.
3. Entra en `/tickets`, elige una foto y comprueba que se sube y aparece en la
   lista.
4. Abre la miniatura y verifica que la imagen se sirve desde Cloudinary.
5. Elimina el ticket y confirma que desaparece de la lista y de la carpeta de
   Cloudinary.
6. Cierra sesión y comprueba que `/panel` y `/tickets` redirigen a `/login`.

## 8. Seguridad y límites

- No subas `.env`, secretos ni el `dist/` generado.
- No pongas claves de Cloudinary, JWT o Atlas en variables `VITE_*`.
- El plan gratuito de Render suspende el servicio tras un periodo de inactividad;
  la primera petición puede tardar en responder.
- El limitador de intentos de login vive en memoria: con varias instancias haría
  falta un almacén compartido.
- Los archivos subidos no se guardan en disco de Render; Cloudinary es el
  almacenamiento persistente.
- Si en el futuro se llama a Render directamente desde otro origen, habrá que
  revisar CORS y la cookie `SameSite=None; Secure`; el despliegue actual evita
  ese escenario con el proxy de Vercel.
