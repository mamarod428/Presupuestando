# FUENTES.md — Procedencia de las skills del proyecto

Documentación permanente del origen de las *skills* de OpenCode instaladas en este proyecto.
El proyecto es **Presupuestando**, una aplicación **MERN**: frontend **React + Vite** (`client/`),
backend **Node.js + Express** (`server/`), **MongoDB Atlas** como base de datos, **JWT + bcrypt**
para auth (ver `README.md`).

Hay **6 skills** instaladas en `.opencode/skills/`: `metodo-dawfs`, `mongodb-schema-design`,
`security-best-practices`, `api-security-review`, `web-security-review` y `secrets-scan`.
Este fichero no es una skill.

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

## 4. `api-security-review`

- **Ruta local:** `.opencode/skills/api-security-review/`
  (`SKILL.md`, `plays/api-security-review.md`, `templates/finding.md`).
- **Origen (URL del repositorio):**
  `https://github.com/OWASP/secure-agent-playbook` («OWASP Secure Agent Playbook», proyecto
  **oficial de la OWASP Foundation**), ruta `plugins/code-security-skills/skills/api-security-review`;
  los ficheros `plays/` y `templates/finding.md` provienen del mismo plugin
  (`plugins/code-security-skills/plays/` y `plugins/code-security-skills/templates/`) y se copian
  dentro de la skill para que sea autosuficiente. Rama `main`; también distribuida en
  `skills.sh` como `owasp/secure-agent-playbook/api-security-review`; instalada con `degit`
  (método pedido por la issue #82).
- **Versión / commit upstream:** sin campo `version` en el frontmatter; `main`; commit
  **`65d4efd2cd0b081d52101e9708792b944e4ddebb`**; `SKILL.md` local coincide con `main`.
- **Licencia:** **CC-BY-4.0** (`license: CC-BY-4.0`; `LICENSE.md` del repositorio,
  *SPDX-License-Identifier: CC-BY-4.0*); atribución a la OWASP Foundation; compartir/adaptar
  citando la fuente.
- **Motivo de elección para nuestro proyecto MERN:** revisar la **API Express** contra el
  **OWASP API Security Top 10 (2023)**: **BOLA/IDOR** (control de propietario `usuario_id` en
  recursos como presupuestos y tickets), autenticación JWT/cookie rota, *mass assignment*,
  consumo de recursos, errores filtrados y SSRF. Complementa a `security-best-practices`
  (código seguro por defecto, ficheros por framework) con la vista de riesgos por endpoint;
  no sustituye al modelado de datos (`mongodb-schema-design`) ni al método de trabajo
  (`metodo-dawfs`).

## 5. `web-security-review`

- **Ruta local:** `.opencode/skills/web-security-review/`
  (`SKILL.md`, `plays/owasp-top10-web-review.md`, `templates/finding.md`).
- **Origen (URL del repositorio):**
  `https://github.com/OWASP/secure-agent-playbook`, ruta
  `plugins/code-security-skills/skills/web-security-review`; `plays/` y `templates/finding.md`
  del mismo plugin, copiados dentro de la skill para que sea autosuficiente. Rama `main`;
  distribuida en `skills.sh` como `owasp/secure-agent-playbook/web-security-review`; instalada
  con `degit`.
- **Versión / commit upstream:** sin campo `version` en el frontmatter; `main`; commit
  **`65d4efd2cd0b081d52101e9708792b944e4ddebb`**; `SKILL.md` local coincide con `main`.
- **Licencia:** **CC-BY-4.0** (`license: CC-BY-4.0`; `LICENSE.md` del repositorio); atribución a
  la OWASP Foundation; compartir/adaptar citando la fuente.
- **Motivo de elección para nuestro proyecto MERN:** revisar la aplicación web completa
  (SPA React + Express) contra el **OWASP Top 10 (2021)**: control de acceso roto (IDOR,
  elevación de privilegios), fallos criptográficos, inyección (incluida NoSQL en MongoDB),
  configuración incorrecta y validación de entradas; incluye análisis específico por framework
  detectado (React, Express). Junto con `api-security-review` cubre la revisión de seguridad
  del checklist de PRs; no solapa con `mongodb-schema-design` (modelado) ni con
  `security-best-practices` (código seguro por defecto por framework).

## 6. `secrets-scan`

- **Ruta local:** `.opencode/skills/secrets-scan/`
  (`SKILL.md`, `plays/secrets-scan.md`, `templates/finding.md`).
- **Origen (URL del repositorio):**
  `https://github.com/OWASP/secure-agent-playbook`, ruta
  `plugins/code-security-skills/skills/secrets-scan`; `plays/` y `templates/finding.md` del mismo
  plugin, copiados dentro de la skill para que sea autosuficiente. Rama `main`; distribuida en
  `skills.sh` como `owasp/secure-agent-playbook/secrets-scan`; instalada con `degit`.
- **Versión / commit upstream:** sin campo `version` en el frontmatter; `main`; commit
  **`65d4efd2cd0b081d52101e9708792b944e4ddebb`**; `SKILL.md` local coincide con `main`.
- **Licencia:** **CC-BY-4.0** (`license: CC-BY-4.0`; `LICENSE.md` del repositorio); atribución a
  la OWASP Foundation; compartir/adaptar citando la fuente.
- **Motivo de elección para nuestro proyecto MERN:** detectar **secretos hardcodeados**
  (CWE-798) antes de commit/merge: claves JWT, credenciales de Cloudinary, `MONGODB_URI`,
  contraseñas en un `.env` subido por error. Encaja con la regla del estudio de que los secretos
  solo viven en `.env` (nunca versionado) y con el punto «ausencia de secretos» del checklist de
  revisión de PRs (`.github/PULL_REQUEST_REVIEW_TEMPLATE.md`). Cubre además controles
  preventivos (`.gitignore`, hooks de pre-commit, escaneo en CI).
