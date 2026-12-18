# Decisiones

Registro breve de las decisiones con consecuencias del proyecto. Se añade conservando lo anterior.

> 2026-12-01 · #73 · Cliente HTTP del frontend  
> Dylan eligió `fetch` nativo para consultar `/api/health` porque el esqueleto inicial solo necesita un GET, evita dependencias como Axios y es más limpio de mockear en Vitest. Consideró Axios, declarado en el stack previsto del README.  
> Ayuda de la IA: planteó la elección y comparó el coste de la dependencia frente al mock en pruebas.

> 2026-12-05 · #84 · Autenticación de técnicos  
> El equipo eligió JWT de 2 horas en cookie `presupuestando_session` con `HttpOnly`, `SameSite=Lax` y `Secure` solo en producción, en lugar de guardar el token en `localStorage`. Las contraseñas se almacenan con bcrypt (12 rondas) y los intentos de login se limitan a 5 fallos por email e IP cada 15 minutos. Para las peticiones que cambian estado se exige `X-Requested-With: XMLHttpRequest` y se valida `Origin` contra `CLIENT_ORIGIN`; no se usa CORS porque el cliente y la API comparten origen a través del proxy de Vite. El límite de intentos vive en memoria: se reinicia con el proceso y no se comparte entre instancias.  
> Ayuda de la IA: comparó almacenar el JWT en el cliente frente a la cookie `HttpOnly`, propuso el esquema de validación con zod y advirtió de las limitaciones del limitador en memoria.

> 2026-12-05 · #84 · Generación de presupuestos en PDF  
> Para los sprints 3 y 4, la generación de PDF se hará desde el navegador con `window.print()` y estilos `@media print` en CSS nativo, en lugar de añadir una librería de PDF al servidor. Así se evita una dependencia pesada, se mantiene el renderizado en el cliente y el técnico puede guardar o compartir el documento con las opciones del sistema. Consecuencia: el diseño debe prepararse con una hoja de estilos de impresión y el resultado depende del navegador del usuario. No se implementa en este issue; solo se registra la decisión.  
> Ayuda de la IA: presentó alternativas (librería en servidor, librería en cliente y `window.print()`) y señaló el coste de mantenimiento de cada una.

> 2026-12-06 · #86 · Modelo y subida de tickets  
> José Luis (@jyuanib) eligió una colección `tickets` con referencias a `usuario_id` y `presupuesto_id`, guardando la `url_imagen` segura de Cloudinary y `fecha_subida`, en lugar de embeber los tickets en usuario o presupuesto, porque pueden crecer sin límite y se consultan por separado. La subida usa Multer en memoria con límite de 5 MB y valida JPEG/PNG/WebP por firma de bytes, sin confiar en la extensión ni en el `Content-Type`; los campos extra se rechazan antes del handler. Las claves de Cloudinary quedan vacías en `.env.example` y el servicio se mockea en las pruebas. Para la PoC sin autenticación se usa un `usuario_id` temporal marcado con `TODO`, que debe sustituirse por el usuario autenticado antes de producción.  
> Ayuda de la IA: comparó embeber frente a referenciar, propuso la validación por firma y el límite de tamaño, y revisó los riesgos de seguridad de la subida.

> 2026-12-08 · #89 · Conceptos y total de un presupuesto  
> Dylan (@dbauhue1708) eligió embeber los conceptos dentro del documento `Presupuesto` (tope de 50) porque la pantalla de detalle los lee siempre junto al presupuesto y así la creación es atómica; `total_centimos` lo calcula el servidor a partir de los conceptos (enteros en céntimos) y `estado` arranca en `borrador` sin aceptarse del cliente (anti *mass assignment*). Consideró una colección aparte de conceptos. Índice compuesto `{ usuario_id, fecha_creacion }` para el listado filtrado por propietario.  
> Ayuda de la IA: comparó *embed vs reference* por cardinalidad y patrones de acceso, y aplicó el patrón *computed* al total.

> 2026-12-08 · #89 · Iconos del formulario de presupuestos  
> Dylan (@dbauhue1708) eligió `lucide-react` para los iconos de añadir/quitar conceptos del formulario, en lugar de SVG propios inline u otra librería (p. ej. `react-icons`), porque importa solo los iconos usados (paquete ligero, sin dependencias extra) y mantiene un estilo visual coherente. `npm audit` en verde al instalar (0 vulnerabilidades) y `package-lock.json` versionado. Consecuencia: nueva dependencia en `client/` que revisar en `npm audit` en cada actualización.  
> Ayuda de la IA: comparó alternativas de iconos y comprobó el peso y la auditoría antes de instalar.

> 2026-12-11 · #97 · Tickets con sesión real, presupuesto opcional y borrado en Cloudinary
> José Luis (@jyuanib) eligió que `presupuesto_id` sea opcional (`default: null`) y que cada ticket guarde `cloudinary_public_id`, manteniendo la colección separada porque los tickets crecen y se consultan aparte. El propietario sale siempre de la cookie (`request.usuario.id`) y, si se asocia un presupuesto, se comprueba que sea del mismo usuario. En el borrado se elimina primero la imagen de Cloudinary y después el documento, para no dejar imágenes huérfanas; si Cloudinary falla, se responde `502`. El despliegue usa un rewrite de Vercel hacia Render para mantener el mismo origen y la cookie `SameSite=Lax`, con la URL de Vercel en `CLIENT_ORIGIN`.
> Ayuda de la IA: comparó las opciones de modelo, el orden de borrado y el proxy same-origin, y revisó los riesgos BOLA/IDOR y de cookies.

> 2026-12-14 · #95 · Vinculación de tickets desde el detalle del presupuesto  
> El equipo eligió que el selector de `/presupuestos/:id` muestre solo tickets sin presupuesto (`presupuesto_id === null`) del técnico autenticado. Así se evita reasignar por error un ticket ya ligado a otro presupuesto (clave para un usuario de baja afinidad digital); para moverlo hay que desvincularlo primero desde su presupuesto actual. La API aplica propiedad por `req.usuario.id` y devuelve `404` cuando el ticket/presupuesto no existe o es ajeno (anti-IDOR), y `400` ante ids/cuerpo no válidos.  
> Ayuda de la IA: propuso las dos opciones de selector y resumió el impacto de UX/seguridad; la elección fue del equipo.

> 2026-12-15 · #96 · Enlace público temporal de presupuestos  
> Dylan (@DylaanBH9) eligió generar un token aleatorio de 32 bytes (`base64url`) y guardar en `Presupuesto` solo su hash SHA-256 (`token_acceso_hash`, índice `unique` + `sparse` y sin `default: null` para que los presupuestos sin enlace no colisionen) junto a `expira_en` a 7 días, en lugar de guardar el token en claro. La `url_publica` se construye desde el primer origen de `CLIENT_ORIGIN` (nunca desde el host interno de la API en Render). Regenerar el enlace sobrescribe hash y caducidad, lo que revoca el enlace anterior al instante. La ruta pública expone solo los datos del presupuesto y `nombre_fiscal` + `telefono` del técnico.  
> Ayuda de la IA: comparó guardar el token en claro frente a su hash, advirtió de la colisión del índice único sin `sparse` y de registrar la ruta pública antes de `requireAuth`.

> 2026-12-18 · #104 · Fuente de diseño vigente: Fey (`DESIGN.md`) sobre «Azul Pizarra»
> Dylan (@DylaanBH9) eligió aplicar literalmente el `DESIGN.md` de la raíz (sistema Fey: fondo `#0b0b0b`, superficies `#191919`/`#131313`, acentos `#479ffa`/`#ffa16c`/`#4ebe96`, radios 16px en tarjetas y 99px en botones) en lugar de la paleta «Azul Pizarra Profesional» citada en el texto de #104, que no consta definida en el repositorio. Consecuencia: todos los colores de `client/` se unifican como tokens en `:root` (`client/src/index.css`, incluida la hoja de impresión de #90, que deberá invertir a blanco/negro en papel) y el texto de #104 queda desactualizado en ese punto. Consideró una paleta azul-pizarra clara y una reinterpretación híbrida.
> Ayuda de la IA: detectó la contradicción entre `DESIGN.md` y #104 al contrastar tokens y textos, y planteó las tres opciones con coste de contraste e impresión.

> 2026-12-18 · #104 · Skills de diseño, mobile-first y accesibilidad en el proyecto
> Dylan (@DylaanBH9) eligió instalar en `.opencode/skills/` cuatro skills —`frontend-design` (anthropics/skills, Apache-2.0), `web-design-guidelines` (vercel-labs/agent-skills, guidelines MIT), `accessibility` (addyosmani/web-quality-skills, MIT, WCAG 2.2) y `frontend-ui-engineering` (addyosmani/agent-skills, MIT)— con su procedencia en `.opencode/skills/FUENTES.md` (§7-10) y la obligación de cargarlas en `AGENTS.md` §7. Consideró `ui-ux-pro-max` (descartada por pesada y con paletas propias en conflicto con `DESIGN.md`) y `sleek-design-mobile-apps` (descartada tras inspeccionarla: es la API de sleek.design con `SLEEK_API_KEY`, no una guía vendorable).
> Ayuda de la IA: buscó candidatas en skills.sh, inspeccionó contenido/licencias/commits antes de copiarlas y propuso la sustitución de Sleek por `frontend-ui-engineering`.

> 2026-12-18 · #104 · Campo `nombre` del presupuesto y contrato para #105
> Dylan (@DylaanBH9) eligió añadir `nombre` (String, `trim`, máx. 120 vía `MAX_NOMBRE_PRESUPUESTO`) como campo **opcional** en `Presupuesto` y en el zod estricto del `POST`, sin `required` ni `default`, porque la pantalla lo lee junto al cliente y los documentos antiguos de MongoDB no lo tienen: los serializadores `toPublicPresupuesto` y `toPublicPresupuestoPublica` normalizan su ausencia a `''` y la UI aplica el fallback («Presupuesto» / «Presupuesto de {cliente}»). La UI nueva sí pide el nombre al crear, pero el backend lo tolera ausente para no romper clientes ni datos anteriores. Sigue sin aceptarse `total_centimos` ni `estado` del cliente (400 por `.strict()`). **Contrato para Manuel (#105):** el `PATCH /api/presupuestos/:id` debe aceptar `nombre?` con la misma validación (trim, máx. 120, opcional, `''` permitido para vaciarlo) dentro de su esquema estricto/parcial; `GET /`, `GET /:id` y la ruta pública ya exponen `nombre`.
> Ayuda de la IA: comparó `required` frente a opcional por compatibilidad con documentos existentes, lo alineó con los patrones `maxlength`/`trim` actuales y redactó el contrato para #105.
