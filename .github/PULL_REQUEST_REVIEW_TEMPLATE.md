# Plantilla para contestar Pull Requests

> Checklist uniforme para **quien revisa** un PR: cópialo en tu revisión (Approve o Request
> changes), marca lo verificado y deja tu comentario al final. El **autor** del PR usa la
> plantilla de creación (`.github/pull_request_template.md`); esta es para **contestar**.

## Verificación automática

- [ ] CI en verde en el PR (`npm run lint` + `npm test` de los proyectos afectados,
      `client/` y/o `server/`).
- [ ] El PR incluye `Closes #<n>` y su issue queda cerrada al fusionarlo.

## Alcance

- [ ] El PR cumple **estrictamente** el objetivo de su issue, sin mezclar tareas de otras.
- [ ] El resto del proyecto sigue en verde fuera del alcance del PR.

## Pruebas

- [ ] Los tests nuevos cubren también el caso de error de la issue, no solo el camino feliz.
- [ ] He repetido en local los pasos de «Cómo comprobarlo» del PR (o indico abajo por qué no).

## Limpieza de código

- [ ] Estilo del repositorio: módulos ES, 2 espacios, comillas simples, interfaz en español.
- [ ] Sin lógica duplicada ni `console.log` de depuración; cambios enfocados y legibles.
- [ ] Sin ficheros temporales, `.env`, `node_modules/` ni `dist/` en el diff.

## Seguridad (OWASP)

- [ ] Entradas validadas en el servidor (`req.body`, `req.params`, `req.query`) con errores
      limpios en JSON, sin mensajes internos ni detalles de implementación.
- [ ] Control de propietario en cada recurso (anti-IDOR/BOLA): cada usuario solo accede a sus
      propios datos; ningún endpoint filtra respuestas de otros por descuido.
- [ ] Ausencia de secretos: sin claves, tokens ni credenciales en el código ni en
      `.env.example` (skills `secrets-scan` y `security-best-practices`).
- [ ] Dependencias nuevas justificadas y con `npm audit` revisado antes de añadirse.

## Veredicto

- [ ] **Approve** — cumple todo lo anterior.
- [ ] **Request changes** — detallo abajo qué falta o qué falla.

<!-- Comentario de revisión: qué está bien, qué cambiaría y por qué. -->
