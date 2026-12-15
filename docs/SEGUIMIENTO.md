# Ficha de seguimiento — Presupuestando

- **Repositorio oficial de referencia:** `https://github.com/mamarod428/Presupuestando` (confirmado como repositorio principal que mantendremos durante todo el proyecto).
- **Equipo actual (3 integrantes):** Manuel Amado (`@mamarod428`), José Luis (`@jyuanib`) y Dylan (`@dbauhue1708`).
- **Última actualización:** 15/12/2026.

---

## 1. Trabajo realizado y dónde comprobarlo

### Fase de definición y propuesta (25/09 – 25/10, previo al 13/11)
- **Contrato de equipo e infraestructura inicial:** `docs/CONTRATO.md` (PRs `#5`, `#7`, `#8`, `#9`), `.github/ISSUE_TEMPLATE/tarea.md`, `.gitignore` y `README.md` (PRs `#10`, `#28`, `#54`).
- **Brainstorming y análisis del problema:** `docs/propuesta/00-brainstorming.md` (PRs `#13`, `#17`, `#19`, `#20`) y `docs/propuesta/01-problema.md` (PRs `#21`, `#23`, `#25`, `#27`).
- **Viabilidad técnica y diagramas:** `docs/propuesta/02-viabilidad-tecnica.md` (PRs `#30`, `#32`, `#34`, `#41`), `docs/img/arquitectura.svg` y `docs/img/esquema-datos.svg` (PRs `#36`, `#38`, `#56`).
- **Objetivos, alcance, recursos y propuesta integrada:** `docs/propuesta/03-objetivos-y-alcance.md` (PR `#44`), `docs/propuesta/04-recursos.md` (PRs `#45`, `#47`, `#49`, `#51`), `docs/PROPUESTA.md`, `client/README.md` y `server/README.md` (PRs `#52`, `#56`, `#57`).

### Reajuste y Sprint 1 (21/11 – 01/12)
- **Reajuste del proyecto a 3 integrantes:** actualización de roles, módulos y viabilidad en `README.md`, `docs/PROPUESTA.md`, `docs/propuesta/02-viabilidad-tecnica.md` y `docs/propuesta/04-recursos.md` (PRs `#59`, `#60`, commit `2421e63`).
- **Configuración de OpenCode y observabilidad Langfuse:** `opencode.json` en la raíz guardado en UTF-8 sin BOM (PRs `#66` y `#67`, commits `f4d5877` y `b4b6506`).
- **Instalación de skills del estudio y registro de procedencia:** `.opencode/skills/metodo-dawfs/`, `.opencode/skills/mongodb-schema-design/`, `.opencode/skills/security-best-practices/` y `.opencode/skills/FUENTES.md` (PR `#69`, commit `29fd5b5`).

### Sprint 2 (02/12 – 08/12)
- **CI del repositorio:** workflow `.github/workflows/ci.yml` que ejecuta `npm run lint` y `npm test` de `client/` y `server/` en cada PR a `develop`/`main` (PR `#83`, issue `#74`).
- **Autenticación de técnicos (RF-01, RF-02):** registro e inicio de sesión con contraseñas bcrypt (12 rondas), JWT de 2 h en cookie `HttpOnly` `presupuestando_session` (`SameSite=Lax`, `Secure` solo en producción), límite de 5 intentos fallidos por email e IP cada 15 minutos, protección CSRF en `/api` (`X-Requested-With` + validación de `Origin`) y rutas `POST /api/auth/register|login|logout` y `GET /api/auth/me` con pantallas `/login`, `/registro` y `/panel` (PR `#85`, issue `#84`).
- **PoC de subida de tickets (RF-06):** modelo `Ticket` con referencias a `Usuario` y `Presupuesto`, subida con Multer en memoria (5 MB), validación de JPEG/PNG/WebP por firma de bytes y Cloudinary mockeado en pruebas; `usuario_id` temporal de la PoC marcado con `TODO` (PR `#87`, issue `#86`).
- **Skills OWASP, `AGENTS.md` y plantilla de revisión:** skills oficiales `api-security-review`, `web-security-review` y `secrets-scan` (CC-BY-4.0, procedencia en `.opencode/skills/FUENTES.md`), `AGENTS.md` exige cargar las 6 skills instaladas y nueva `.github/PULL_REQUEST_REVIEW_TEMPLATE.md` para contestar PRs de forma uniforme (PR `#88`, issue `#82`).
- **Vertical de presupuestos (RF-03):** modelo `Presupuesto` (conceptos embebidos con tope de 50, `total_centimos` calculado en el servidor, índice `{ usuario_id, fecha_creacion }`), `POST /api/presupuestos` y `GET /api/presupuestos` con `requireAuth`, zod estricto y filtrado por propietario (anti-IDOR y anti *mass assignment*), pantallas `/panel` con listado y `/nuevo-presupuesto` con total en céntimos en vivo e iconos `lucide-react` (PR `#91`, issue `#89`).
- **Gestión PO del sprint:** milestones `Sprint 2` y `Sprint 3`, issues `#84` y `#86` en el milestone `Sprint 2` y nuevas issues `#89` (presupuestos) y `#90` (PDF con `@media print`, backlog del Sprint 3).

### Sprint 3 (11/12 – 15/12) — Cierre del MVP (RF-01 a RF-07)
- **Validación exploratoria (`P-01`):** documentación de la primera entrevista real en `docs/propuesta/01-problema.md` (PR `#94`, issue `#61`).
- **Tickets con sesión real, vista móvil y despliegue base (RF-06, NF-01, R-03):** evolución de `Ticket` (`presupuesto_id` opcional y `cloudinary_public_id`), sustitución de `POC_USER_ID` por `requireAuth`, nuevos endpoints `GET /api/tickets` y `DELETE /api/tickets/:id` (borrado ordenado Cloudinary → MongoDB), pantalla móvil `/tickets` sin bloquear galería (`accept="image/jpeg,image/png,image/webp"`), compresión en cliente `< 500 KB` con `<canvas>`, `app.set('trust proxy', 1)` en producción y configuración base de Render/Vercel en `render.yaml`, `client/vercel.json` y `docs/DESPLIEGUE.md` (PR `#98`, issue `#97`).
- **Asociación ticket ↔ presupuesto y vista privada (RF-07):** `GET /api/presupuestos/:id` (detalle privado con tickets asociados) y `PATCH /api/tickets/:id` (vincular/desvincular con control anti-IDOR y sin *mass assignment*), vista `/presupuestos/:id` *mobile-first* enlazada desde `/panel` con selector limitado a tickets sin asignar (`presupuesto_id === null`) y tests en `server/` y `client/` (PR `#99`, issue `#95`).
- **Enlace público temporal y envío por WhatsApp (RF-04, RF-05):** generación de enlace temporal de solo lectura (`token_acceso_hash` SHA-256 y `expira_en`), endpoint público `GET /api/presupuestos/public/:token` (`404`/`410`), vista `/p/:token` y botón de envío por WhatsApp integrado en el panel (PR `#100`, issue `#96`).
- **Registro de decisiones y control de alcance:** decisiones técnicas documentadas en `DECISIONES.md` (borrado y proxy same-origin en `#97`, selector de tickets no asignados en `#95`, enlace público en `#96`). La issue `#90` (PDF) se pospone al Sprint 4 para priorizar los 7 *Must* del MVP.

---

## 2. Acuerdos y decisiones del equipo
- **Stack tecnológico:** MERN (MongoDB Atlas, Express, React + Vite, Node.js) con autenticación JWT + bcrypt.
- **Reorganización del equipo:** tras la salida de los antiguos integrantes (`@ibusmen` en octubre y `@Lmrocio` tras la entrega de la propuesta), el 21/11 se reajustaron los roles y el alcance para que el MVP sea asumible por los 3 miembros actuales.
- **Flujo de trabajo:** ramas `feature/<n>-<tarea>` desde `develop`, Pull Requests con revisión cruzada obligatoria (mínimo 1 aprobación), registro de sesiones de OpenCode en Langfuse únicamente dentro de este proyecto y seguimiento del método `metodo-dawfs`.
- **Coordinación de dependencias (Sprint 3):** antes de implementar las verticales de `#97` y `#95`, se detectó el cruce en `Ticket.js` y `routes/tickets.js`; se acordó fusionar primero `#98` (`#97`) para integrar `#99` (`#95`) encima sin conflictos.

---

## 3. Aportación individual (verificable en `git log` y PRs)

### Manuel Amado (`@mamarod428`)
- **Documentación y base del repo:** creación del repositorio, `docs/CONTRATO.md` (base y Comunicación, PR `#9`), `.github/ISSUE_TEMPLATE/tarea.md`, `.gitignore`, idea en `00-brainstorming.md` (PR `#19`), análisis de competidores en `01-problema.md` (PR `#25`), requisitos de backend/BD y diagramas en `02-viabilidad-tecnica.md` (PRs `#34`, `#36`, `#38`), ajustes en `03-objetivos-y-alcance.md` y `04-recursos.md` (PR `#51`).
- **Reajuste y Sprint 1:** adaptación de la documentación a 3 integrantes (PRs `#59`, `#60`), configuración de `opencode.json` y Langfuse (PRs `#66`, `#67`), instalación de skills y redacción de `.opencode/skills/FUENTES.md` (PR `#69`), y creación de esta ficha de seguimiento.
- **Sprint 2:** autenticación completa de técnicos (RF-01, RF-02): modelo `Usuario`, rutas `/api/auth` con bcrypt y JWT en cookie `HttpOnly`, limitador de intentos de login, middleware CSRF (`X-Requested-With` + `Origin`) y pantallas `/login`, `/registro` y `/panel` (issue `#84`, PR `#85`).
- **Sprint 3:** rol de Scrum Master; documentación de la entrevista exploratoria `P-01` en `01-problema.md` (issue `#61`, PR `#94`) y vertical de asociación ticket ↔ presupuesto y vista privada `/presupuestos/:id` (RF-07): `GET /api/presupuestos/:id`, `PATCH /api/tickets/:id` con control anti-IDOR y tests en `server/` y `client/` (issue `#95`, PR `#99`).

### José Luis (`@jyuanib`)
- **Documentación y base del repo:** decisiones, votaciones y resolución de conflictos en `docs/CONTRATO.md` (PR `#7`), propuesta en `00-brainstorming.md` (PR `#17`), expansión de *user personas* y casos de uso en `01-problema.md` (PR `#23`), parte final de `02-viabilidad-tecnica.md` (PR `#41`), redacción completa de `04-recursos.md` (PRs `#45`, `#47`, `#49`) y actualización de `README.md` con introducción, enlaces y tablero (PR `#54`).
- **Sprint 1:** inicialización del esqueleto `server/` (Express, Mongoose, `GET /api/health` con `200`/`503`, `.env.example`, ESLint y Vitest + Supertest), creación de `AGENTS.md` e issue de backlog de CI para Sprint 2.
- **Sprint 2:** CI de GitHub Actions (lint + test de ambos paquetes en cada PR, issue `#74`, PR `#83`) y PoC de subida de tickets a Cloudinary (RF-06): modelo `Ticket`, Multer en memoria con límite de tamaño y validación por firma de bytes, con Cloudinary mockeado en pruebas (issue `#86`, PR `#87`).
- **Sprint 3:** rol de PO; evolución de tickets a producción (`requireAuth`, `presupuesto_id` opcional, `cloudinary_public_id`, `GET`/`DELETE`), pantalla móvil `/tickets` sin bloquear galería, compresión en cliente `< 500 KB` (RF-06, NF-01) y configuración base de despliegue Render/Vercel con `trust proxy` y `docs/DESPLIEGUE.md` (issue `#97`, PR `#98`).

### Dylan (`@dbauhue1708`)
- **Documentación y base del repo:** sección de calidad en `docs/CONTRATO.md` (PR `#5`), información principal en `README.md` (PR `#10`), idea inicial en `00-brainstorming.md` (PR `#13`), necesidades del problema en `01-problema.md` (PR `#21`), requisitos funcionales/MoSCoW/MVP en `02-viabilidad-tecnica.md` (PR `#30`) y creación completa de `03-objetivos-y-alcance.md` (PR `#44`).
- **Sprint 1:** inicialización del esqueleto `client/` (React + Vite, ESLint y Vitest con prueba de error de API), plantillas `.github/` (`ISSUE_TEMPLATE/funcionalidad.md` y `pull_request_template.md`) y verificación de protección de ramas.
- **Sprint 2:** rol de PO (milestones `Sprint 2`/`Sprint 3`, issues nuevas `#89` y `#90`, reasignación de `#84`/`#86` al sprint), instalación de las skills OWASP oficiales con actualización de `AGENTS.md` y plantilla de revisión de PRs (issue `#82`, PR `#88`) y vertical completo de presupuestos (RF-03): modelo, API con `requireAuth` y pantallas `/panel` y `/nuevo-presupuesto` (issue `#89`, PR `#91`).
- **Sprint 3:** enlace público temporal de solo lectura (`token_acceso_hash` SHA-256 y `expira_en`), endpoint público `GET /api/presupuestos/public/:token` (`404`/`410`), vista `/p/:token` y botón de envío por WhatsApp integrado en el panel (RF-04, RF-05, issue `#96`, PR `#100`).

### Integrantes anteriores (histórico)
- **`@ibusmen`:** participó hasta el 09/10 en `docs/CONTRATO.md` (PR `#8`), `00-brainstorming.md` (PR `#20`), `01-problema.md` (PR `#27`) y `02-viabilidad-tecnica.md` (PR `#32`).
- **`@Lmrocio`:** participó hasta el 25/10 integrando la auditoría y propuesta final (`docs/PROPUESTA.md`, `arquitectura.svg`, `esquema-datos.svg`, `client/README.md` y `server/README.md`, PR `#56`).

---

## 4. Qué queda pendiente y próximos pasos (por orden de prioridad)
1. **Cierre del Sprint 3 y despliegue en producción (15/12):**
   - Fusionar `develop` → `main` con etiqueta `sprint-3`.
   - Sustituir el placeholder `TU-API.onrender.com` en `client/vercel.json` por la URL real de Render (acordado en la revisión del PR `#98`) y realizar prueba de humo completa en móvil real (`/tickets`, `/presupuestos/:id`, `/p/:token` y WhatsApp).
2. **Sprint 4:**
   - Descarga de presupuesto en PDF mediante impresión limpia (`@media print`) en `/p/:token` (issue `#90`).
   - Edición de presupuestos y mejoras de UX derivadas de la prueba en móvil.