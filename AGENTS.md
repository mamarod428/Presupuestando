# AGENTS.md — Presupuestando

Documento de trabajo para cualquier persona o agente de IA que colabore en este repositorio.
Si una instrucción contradice este documento, detén el trabajo y pregunta al equipo antes de continuar.

## 1. Resumen y objetivo del proyecto

**Presupuestando** es una aplicación web *mobile-first* para profesionales autónomos de oficios.
Su objetivo es que puedan **crear presupuestos, compartirlos por WhatsApp y archivar tickets de gasto
desde el móvil**, sin depender de una oficina.

- **Stack:** MERN — MongoDB Atlas, Express, React + Vite y Node.js.
- **Autenticación prevista:** JWT de corta duración + bcrypt para las contraseñas.
- **Imágenes:** Cloudinary, siempre a través del servidor.
- **Estado actual:** esqueleto de `client/` y `server/` (Sprint 1); la autenticación y el resto del
  MVP todavía no están implementados.
- **Documentación de referencia:** `README.md`, `docs/PROPUESTA.md`, `docs/CONTRATO.md`,
  `docs/SEGUIMIENTO.md`, `DECISIONES.md` y `DESIGN.md` (sistema de diseño Fey que manda
  sobre cualquier otra paleta citada en issues antiguas).

## 2. Arquitectura y estructura de carpetas

```
Presupuestando/
├── client/                 # SPA React + Vite (paquete npm independiente)
│   ├── src/                # App.jsx, main.jsx, estilos y pruebas
│   ├── eslint.config.js
│   └── vite.config.js      # puerto 5173 y proxy /api → 127.0.0.1:3000
├── server/                 # API Express + Mongoose (paquete npm independiente)
│   ├── src/
│   │   ├── app.js          # createApp(): Express y rutas, sin listen
│   │   ├── db.js           # connectDb() e isDbConnected()
│   │   └── server.js       # punto de entrada: lee PORT, escucha y conecta
│   ├── tests/              # pruebas con Vitest + Supertest
│   ├── eslint.config.js
│   └── .env.example
├── docs/                   # propuesta, contrato, seguimiento e imágenes
│   └── propuesta/          # documentos de las fases
├── .opencode/skills/       # skills del estudio + FUENTES.md (cargarlas todas, §7)
├── .github/ISSUE_TEMPLATE/ # plantillas de issues (funcionalidad y tarea)
├── DESIGN.md               # sistema de diseño vigente (tokens Fey, #104)
├── DECISIONES.md           # registro de decisiones con consecuencias
├── AGENTS.md
└── README.md
```

- `client/` y `server/` son **paquetes npm independientes**, cada uno con su `package.json` y su
  `package-lock.json`. No hay workspaces en la raíz.
- La API expone `GET /api/health`; el cliente la consulta mediante el proxy de Vite.
- `createApp()` (rutas) está separado de `server.js` (`listen`) para poder probar la API con
  Supertest sin abrir un puerto.

## 3. Comandos de instalación, desarrollo, lint y test

Ejecuta cada comando **dentro de su carpeta** (`client/` o `server/`), no desde la raíz.
Requisito: **Node.js >= 24** (el servidor declara `>= 24.22.1`).

### `client/`

| Comando | Qué hace |
|---|---|
| `npm ci` | Instala las dependencias exactas del `package-lock.json`. |
| `npm run dev` | Servidor de desarrollo Vite en el puerto **5173**. |
| `npm run lint` | ESLint (flat config). |
| `npm test` | Vitest en modo *single run* (jsdom + Testing Library). |
| `npm run build` | Build de producción en `dist/`. |
| `npm run preview` | Sirve el build de producción. |

### `server/`

| Comando | Qué hace |
|---|---|
| `npm ci` | Instala las dependencias exactas del `package-lock.json`. |
| `npm run dev` | `node --watch` con `.env` si existe. |
| `npm start` | Arranca la API en el puerto **3000** (`PORT`). |
| `npm run lint` | ESLint (flat config). |
| `npm test` | Vitest + Supertest. |

- El cliente usa el puerto **5173** y redirige `/api` a `http://127.0.0.1:3000`.
- El servidor usa el puerto **3000** por defecto, configurable con `PORT`.
- `npm test` y `npm run lint` deben terminar en verde antes de pedir revisión de un PR.

## 4. Convenciones de código y variables de entorno

- **Módulos ES** en cliente y servidor (`"type": "module"`); usa `import`/`export`.
- **ESLint es obligatorio**: `npm run lint` sin errores. Todavía no hay Prettier configurado; no lo
  introduzcas sin acordarlo con el equipo.
- Mantén el estilo del código existente: 2 espacios, comillas simples, sin punto y coma y coma
  final en listas multilínea.
- Textos de interfaz, documentación y mensajes de producto en **español**; identificadores de
  código en inglés y consistentes con lo ya escrito.
- No dupliques lógica: si una comprobación sirve para varias rutas, extráela a un módulo.
- **Variables de entorno:**
  - `server/.env.example` documenta las variables necesarias (`PORT`, `MONGODB_URI`).
  - Copia el ejemplo a `.env` para trabajar; **`.env` nunca se sube** (está en `.gitignore`).
  - No escribas secretos reales en `.env.example`, en el código ni en la documentación.
  - En el cliente, cualquier variable de Vite debe empezar por `VITE_` y se considera **pública**:
    nunca metas ahí claves ni tokens.
  - No fijes puertos, URIs ni credenciales en el código; léelos de `process.env`.

## 5. Reglas de seguridad y datos

- Para **modelar o revisar MongoDB**, aplica la skill `mongodb-schema-design`
  (`.opencode/skills/mongodb-schema-design/SKILL.md`): parte de los patrones de acceso, decide
  *embed vs reference* según cardinalidad, justifica cada índice, evita arrays sin límite y ten en
  cuenta el límite de 16 MB y la validación con `$jsonSchema`.
- Para **autenticación, validación, secretos, CORS o revisión de seguridad**, aplica
  `security-best-practices` (`.opencode/skills/security-best-practices/SKILL.md`) con sus
  referencias de Express y React.
- Para **auditar la seguridad de la API o de la web contra OWASP** (API Top 10 2023 y Top 10
  web 2021) o **buscar secretos filtrados** antes de un commit, aplica `api-security-review`,
  `web-security-review` y `secrets-scan` (procedencia en `.opencode/skills/FUENTES.md`).
- Para **diseño e interfaz** (`DESIGN.md`, tokens `:root`, rediseño *mobile-first* de 360px a
  escritorio), aplica `frontend-design`, `frontend-ui-engineering` y
  `web-design-guidelines`; para **accesibilidad y tests de usabilidad** (WCAG 2.2 AA,
  `aria-current`, gestión de foco, targets ≥44px, `prefers-reduced-motion`), aplica además
  `accessibility`. Ningún color puede declararse fuera de `:root` en `client/`: usa siempre
  los tokens semánticos `--color-*`.
- **Valida todas las entradas en el servidor** (`req.body`, `req.params`, `req.query`); no confíes
  en lo que envía el cliente ni devuelvas mensajes internos de error.
- **JWT + bcrypt:** las contraseñas se guardan siempre con hash bcrypt, nunca en claro ni
  cifradas de forma reversible. Los tokens no se exponen a JavaScript del navegador; el diseño
  previsto usa cookie `HttpOnly`, `Secure` y `SameSite=Lax`.
- **Secretos solo en el servidor.** El cliente no debe conocer `MONGODB_URI`, claves JWT ni
  credenciales de Cloudinary.
- No registres en logs contraseñas, tokens ni datos personales.
- Mantén `package-lock.json` actualizado y revisa `npm audit` antes de añadir dependencias.

## 6. Flujo Git y GitHub

- **Ramas:** `main` contiene lo estable; `develop` es la base de integración. Cada tarea sale de
  `develop` con el formato `feature/<n>-<tarea>` o `fix/<n>-<tarea>` (por ejemplo,
  `feature/70-init-server`).
- **Commits convencionales:** `tipo(alcance): resumen` en imperativo. Tipos habituales: `feat`,
  `fix`, `docs`, `test`, `chore`, `refactor`, `perf`, `style`.
  Ejemplos: `feat(server): añadir health check`, `docs(agents): crear AGENTS.md`.
- **Pull Requests:** siempre hacia `develop`. El cuerpo debe incluir `Closes #<n>` para cerrar la
  issue, explicar qué cambia y cómo se comprueba.
- **Revisión de PRs:** al **contestar** un PR (aprobar o pedir cambios), usa el checklist de
  `.github/PULL_REQUEST_REVIEW_TEMPLATE.md` (CI, alcance, pruebas, limpieza y seguridad/OWASP)
  para responder de forma uniforme.
- **Revisión:** se exige **1 aprobación de una persona distinta del autor** y revisión en rotación
  según `docs/CONTRATO.md`. No se hace push directo a `main` ni a `develop`.
- El PR debe cumplir estrictamente el objetivo de su issue y mantener el resto del proyecto en
  verde (`npm run lint` y `npm test` en los proyectos afectados).
- Al cerrar cada sprint se abre un PR de `develop` a `main` y se etiqueta (`sprint-<n>`).
- No subas `node_modules/`, `.env`, `dist/` ni `coverage/`; los `package-lock.json` sí se versionan.
- Las issues usan las plantillas `.github/ISSUE_TEMPLATE/funcionalidad.md` (funcionalidades, de
  la pantalla a la base de datos) y `.github/ISSUE_TEMPLATE/tarea.md` (tareas: qué hay que hacer,
  cómo se sabe que está hecho y estimación).

## 7. Instrucción obligatoria: cargar todas las skills

> Al empezar cualquier sesión de trabajo, **carga todas las skills instaladas en
> `.opencode/skills/`** y aplica la que corresponda a cada tarea. Hoy son:
> `metodo-dawfs`, `mongodb-schema-design`, `security-best-practices`,
> `api-security-review`, `web-security-review`, `secrets-scan`, `frontend-design`,
> `web-design-guidelines`, `accessibility` y `frontend-ui-engineering`. Ninguna sesión deja skills
> sin cargar. La skill `metodo-dawfs` (`.opencode/skills/metodo-dawfs/SKILL.md`) es el
> **método obligatorio de DAWFS**: no edites ningún fichero sin un `[PLAN]` aprobado; usa
> `[PREGUNTA]`, `[ALTERNATIVAS]`, `[COMPROBACIÓN]` y registra en `DECISIONES.md` las
> decisiones con consecuencias. Si se instala o retira una skill, actualiza esta lista y la
> procedencia en `.opencode/skills/FUENTES.md`.

En la práctica:

1. Aclara la issue y sus criterios de aceptación, incluido un caso de error.
2. Presenta `[PREGUNTA]` y `[ALTERNATIVAS]` cuando haya una decisión con consecuencias.
3. Propón `[PLAN]` con los ficheros y la comprobación; **espera aprobación** y termina el turno.
4. Implementa solo el trozo aprobado; si aparece una contradicción o una dependencia nueva, detente
   y vuelve a pedir aprobación.
5. Cierra con `[COMPROBACIÓN]`: explica el cambio, ejecuta `npm run lint` y `npm test` en los
   proyectos afectados y prueba el caso de error.
6. Registra en `DECISIONES.md` la decisión, quién la tomó, el motivo y la ayuda de la IA.
