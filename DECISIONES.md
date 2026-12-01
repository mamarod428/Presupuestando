# Decisiones

Registro breve de las decisiones con consecuencias del proyecto. Se añade conservando lo anterior.

> 2026-12-01 · #73 · Cliente HTTP del frontend  
> Dylan eligió `fetch` nativo para consultar `/api/health` porque el esqueleto inicial solo necesita un GET, evita dependencias como Axios y es más limpio de mockear en Vitest. Consideró Axios, declarado en el stack previsto del README.  
> Ayuda de la IA: planteó la elección y comparó el coste de la dependencia frente al mock en pruebas.
