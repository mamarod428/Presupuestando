# Ficha de seguimiento — Presupuestando

- **Repositorio oficial de referencia:** `https://github.com/mamarod428/Presupuestando` (confirmado como repositorio principal que mantendremos durante todo el proyecto).
- **Equipo actual (3 integrantes):** Manuel Amado (`@mamarod428`), José Luis (`@jyuanib`) y Dylan (`@dbauhue1708`).
- **Última actualización:** 01/12/2026.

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

---

## 2. Acuerdos y decisiones del equipo
- **Stack tecnológico:** MERN (MongoDB Atlas, Express, React + Vite, Node.js) con autenticación JWT + bcrypt.
- **Reorganización del equipo:** tras la salida de los antiguos integrantes (`@ibusmen` en octubre y `@Lmrocio` tras la entrega de la propuesta), el 21/11 se reajustaron los roles y el alcance para que el MVP sea asumible por los 3 miembros actuales.
- **Flujo de trabajo:** ramas `feature/<n>-<tarea>` desde `develop`, Pull Requests con revisión cruzada obligatoria (mínimo 1 aprobación), registro de sesiones de OpenCode en Langfuse únicamente dentro de este proyecto y seguimiento del método `metodo-dawfs`.

---

## 3. Aportación individual (verificable en `git log` y PRs)

### Manuel Amado (`@mamarod428`)
- **Documentación y base del repo:** creación del repositorio, `docs/CONTRATO.md` (base y Comunicación, PR `#9`), `.github/ISSUE_TEMPLATE/tarea.md`, `.gitignore`, idea en `00-brainstorming.md` (PR `#19`), análisis de competidores en `01-problema.md` (PR `#25`), requisitos de backend/BD y diagramas en `02-viabilidad-tecnica.md` (PRs `#34`, `#36`, `#38`), ajustes en `03-objetivos-y-alcance.md` y `04-recursos.md` (PR `#51`).
- **Reajuste y Sprint 1:** adaptación de la documentación a 3 integrantes (PRs `#59`, `#60`), configuración de `opencode.json` y Langfuse (PRs `#66`, `#67`), instalación de skills y redacción de `.opencode/skills/FUENTES.md` (PR `#69`), y creación de esta ficha de seguimiento.

### José Luis (`@jyuanib`)
- **Documentación y base del repo:** decisiones, votaciones y resolución de conflictos en `docs/CONTRATO.md` (PR `#7`), propuesta en `00-brainstorming.md` (PR `#17`), expansión de *user personas* y casos de uso en `01-problema.md` (PR `#23`), parte final de `02-viabilidad-tecnica.md` (PR `#41`), redacción completa de `04-recursos.md` (PRs `#45`, `#47`, `#49`) y actualización de `README.md` con introducción, enlaces y tablero (PR `#54`).
- **Sprint 1 (en curso):** inicialización del esqueleto `server/` (Express, Mongoose, `GET /api/health` con `200`/`503`, `.env.example`, ESLint y Vitest + Supertest), creación de `AGENTS.md` e issue de backlog de CI para Sprint 2.

### Dylan (`@dbauhue1708`)
- **Documentación y base del repo:** sección de calidad en `docs/CONTRATO.md` (PR `#5`), información principal en `README.md` (PR `#10`), idea inicial en `00-brainstorming.md` (PR `#13`), necesidades del problema en `01-problema.md` (PR `#21`), requisitos funcionales/MoSCoW/MVP en `02-viabilidad-tecnica.md` (PR `#30`) y creación completa de `03-objetivos-y-alcance.md` (PR `#44`).
- **Sprint 1 (en curso):** inicialización del esqueleto `client/` (React + Vite, ESLint y Vitest con prueba de error de API), plantillas `.github/` (`ISSUE_TEMPLATE/funcionalidad.md` y `pull_request_template.md`) y verificación de protección de ramas.

### Integrantes anteriores (histórico)
- **`@ibusmen`:** participó hasta el 09/10 en `docs/CONTRATO.md` (PR `#8`), `00-brainstorming.md` (PR `#20`), `01-problema.md` (PR `#27`) y `02-viabilidad-tecnica.md` (PR `#32`).
- **`@Lmrocio`:** participó hasta el 25/10 integrando la auditoría y propuesta final (`docs/PROPUESTA.md`, `arquitectura.svg`, `esquema-datos.svg`, `client/README.md` y `server/README.md`, PR `#56`).

---

## 4. Qué queda pendiente y próximos pasos (por orden de prioridad)
1. **Cierre del Sprint 1 (01/12):**
   - Completar y fusionar en `develop` los esqueletos de `server/` y `client/` pasando `npm ci`, `npm run lint` y `npm test`.
   - Añadir `AGENTS.md` en la raíz y las plantillas de GitHub (`.github/ISSUE_TEMPLATE/funcionalidad.md` y `.github/pull_request_template.md`).
   - Fusionar `develop` → `main` con etiqueta `sprint-1`.
2. **Arranque del Sprint 2:**
   - Automatizar las comprobaciones del proyecto (CI) y comenzar el primer vertical del MVP (modelado en MongoDB + endpoint en Express + vista en React).