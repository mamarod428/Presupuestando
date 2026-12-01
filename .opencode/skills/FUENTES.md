# FUENTES.md — Procedencia de las skills del proyecto

Documentación permanente del origen de las *skills* de OpenCode instaladas en este proyecto.
El proyecto es **Presupuestando**, una aplicación **MERN**: frontend **React + Vite** (`client/`),
backend **Node.js + Express** (`server/`), **MongoDB Atlas** como base de datos, **JWT + bcrypt**
para auth (ver `README.md`).

Hay **3 skills** instaladas en `.opencode/skills/`. Este fichero no es una skill.

---

## 1. `metodo-dawfs`

- **Ruta local:** `.opencode/skills/metodo-dawfs/`
  (`SKILL.md`, `NOTICE.md`).
- **Origen (URL del repositorio):**
  `https://github.com/IES-Rafael-Alberti/DAWFS-26-27`, ruta `skills/metodo-dawfs`.
- **Versión / commit upstream:** la skill no declara campo `version`; no se indica commit upstream
  en el fichero. **Método obligatorio de DAWFS**, redactado para el módulo.
  Inspiraciones registradas en `SKILL.md`/`NOTICE.md` (no es copia literal):
  - `grilling` y `to-tickets` de **Matt Pocock**, **MIT**, `Copyright (c) 2026 Matt Pocock`,
    `https://github.com/mattpocock/skills` (`skills/productivity/grilling`,
    `skills/engineering/to-tickets`);
  - skill didáctica `testing` de **Marea Code**, **MIT**.
- **Licencia:** **MIT** (`license: MIT`). `NOTICE.md` reproduce el aviso MIT completo de Matt
  Pocock y las atribuciones MIT (Matt Pocock + Marea Code); señala que el aviso original se
  conserva en `base/LICENSE-mattpocock` del repositorio origen. Conservar copyright + permiso en
  copias.
- **Motivo de elección para nuestro proyecto MERN:** es el **método de trabajo obligatorio** del
  estudio (DAWFS) para diseñar, implementar, dividir trabajo en issues o depurar. Garantiza que
  **la persona decide, aprueba, revisa y explica** cada trozo; **nada se edita sin `[PLAN]`
  aprobado**; flujo `[PREGUNTA]` → `[ALTERNATIVAS]` → `[PLAN]` → `[COMPROBACIÓN]`; **`npm test` +
  `npm run lint`** en los proyectos afectados (`client/` y/o `server/` en MERN); prueba el **caso
  de error**; constancia en `DECISIONES.md`; habla **español**. Es independiente de la pila
  técnica y complementa `mongodb-schema-design` y `security-best-practices`; no sustituye el
  modelo de datos ni la seguridad.

## 2. `mongodb-schema-design`

- **Ruta local:** `.opencode/skills/mongodb-schema-design/`
  (`SKILL.md`, `references/` con 3 anti-patrones, 4 fundamentos, 11 patrones y 2 fuentes de
  diagnóstico; `license: Apache-2.0`).
- **Origen (URL del repositorio):** `https://github.com/mongodb/agent-skills` («MongoDB Agent
  Skills», skill oficial **mantenida por MongoDB**), ruta `skills/mongodb-schema-design`, rama
  `main`; docs `https://www.mongodb.com/docs/agent-skills/`. Instalable con
  `npx skills add mongodb/agent-skills`.
- **Versión / commit upstream:** `metadata.version: "1.1.0"`; `main`; commit
  **`967cbea1a51e6b9387304e1e88ebf57151207c70`**; `SKILL.md` local coincide con `main`.
- **Licencia:** **Apache-2.0**; `LICENSE` Apache-2.0 del repositorio `mongodb/agent-skills`;
  atribución a MongoDB; conservar avisos; marcar cambios si se redistribuye modificado. Referencia
  opcional al MongoDB MCP server `https://github.com/mongodb-js/mongodb-mcp-server` (`--readOnly`).
- **Motivo de elección para nuestro proyecto MERN:** **MongoDB es la «M» de MERN**; el proyecto
  usa **MongoDB Atlas**. Modelado de datos para backend **Express/Node** + frontend React:
  **embed vs reference**, cardinalidad, **schema validation `$jsonSchema`**, **índices** (evitar
  no usados/solapados), **límite 16 MB**, **schema versioning**, patrones (computed,
  extended-reference, document-versioning…), migración/anti-patrones; insiste en analizar
  **patrones de acceso** con datos reales. Integra **MongoDB MCP** con **sólo lectura automática;
  escrituras/destructivas con aprobación explícita**, coherente con `metodo-dawfs`. No cubre
  seguridad de API/auth (JWT/bcrypt); para eso `security-best-practices`. Skills de datos
  independiente del frontend.

## 3. `security-best-practices`

- **Ruta local:** `.opencode/skills/security-best-practices/`
  (`SKILL.md`, `LICENSE.txt`, `agents/openai.yaml`, `references/` con 10 referencias
  JS/TS/JavaScript/Go/Python).
- **Origen (URL del repositorio):** `https://github.com/openai/skills` («Skills Catalog for
  Codex»), ruta `skills/.curated/security-best-practices`, rama `main`. Incluye
  `agents/openai.yaml`. Nota upstream: repositorio `openai/skills` marcado **deprecated**;
  ejemplos actuales en `https://github.com/openai/plugins`.
- **Versión / commit upstream:** sin campo `version`; `main`; commit
  **`49f948faa9258a0c61caceaf225e179651397431`**; `SKILL.md` + `LICENSE.txt` locales coinciden
  con `main`.
- **Licencia:** **Apache-2.0**; texto completo en `LICENSE.txt` incluido; sin `NOTICE` adicional;
  conservar avisos; marcar cambios si se redistribuye modificado.
- **Motivo de elección para nuestro proyecto MERN:** **JavaScript/TypeScript full-stack**;
  exige revisar **frontend + backend**; backend **Express**
  `references/javascript-express-web-server-security.md`; frontend **React**
  `references/javascript-typescript-react-web-frontend-security.md`; general
  `references/javascript-general-web-frontend-security.md`; no relevantes Next.js/Vue/jQuery/Go/
  Python. Encaja con **JWT + bcrypt**, cookies/secretos, CORS, validación, IDs no secuenciales,
  TLS. **Sólo se activa si el usuario pide explícitamente** buenas prácticas de seguridad,
  revisión/informe de seguridad o código secure-by-default; no para code review/debugging normal.
  Origen **Codex** (`agents/openai.yaml`), usable como instrucciones en **OpenCode**; no implica
  ejecutar Codex. Respeta instrucciones del proyecto y permite *overrides*; sigue el flujo de
  git/testing del proyecto (`metodo-dawfs`). Informe opcional
  `security_best_practices_report.md`. No modela esquemas MongoDB (eso es
  `mongodb-schema-design`).
