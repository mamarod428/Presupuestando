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
