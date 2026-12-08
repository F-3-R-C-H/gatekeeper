# Manual del Detective: Patrones, Palabras Trampa y Protocolo de Emergencia (Exámenes del Profesor)

Análisis forense construido directamente a partir de los **3 instrumentos reales del profesor** (Examen Final Parcial 2 CampusOps, Quiz 9B PWA y Quiz 8B Pruebas/CI) y sus **10 reactivos de recuperación (`R1`–`R10`)**, listo para usar si te bloqueas en una pregunta o necesitas desempatar entre dos opciones casi idénticas.

---

## 1. El Método de los 30 Segundos (Si no sabes la respuesta)

Cuando leas un reactivo y dudes, **no leas las 4 opciones de corrido**. Ejecuta este protocolo en orden:

1. **Subraya las restricciones del enunciado (Principio de Chéjov):** El profesor **nunca** escribe un dato de relleno. Si el caso menciona *"sin red"*, *"incluida la ubicación escrita"*, *"conserva operaciones pendientes en `v3`"*, *"sin tráfico entrante"* o *"sólo texto"*, **cada restricción mata al menos a un distractor**.
2. **Tacha lo que se repite en las 4 opciones:** En sus casos largos (8 pts), las 4 opciones suelen empezar y terminar casi igual. Lo que se repite no decide nada; enfócate **solo en el fragmento donde divergen**.
3. **Aplica la Regla de la Intersección (para casos largos):** Divide las opciones en cláusulas y revisa qué versión aparece en la mayoría. El profesor casi siempre construye los distractores rompiendo **un solo detalle** cada vez.
   - *Prueba real (Parcial 2, Reactivo 2):*
     - Cláusula 1: 3 opciones dicen *"conserve el error recuperable"* vs 1 que dice *"muestre `R1`"*. → Se descarta `A`.
     - Cláusula 2: 2 opciones dicen *"evento de `R2`"* vs 1 que dice *"correlación de `R1`"*. → Se descarta `B`.
     - Cláusula 3: 3 opciones dicen *"sin ubicación"* vs 1 que dice *"y la ubicación capturada"*. → Se descarta `C`.
     - **Sobreviviente única:** `D`.
4. **Elimina todos los "parches" (ver tabla abajo):** En los quizzes de 5 minutos (8B, 9B, AWS cortos), 3 de las 4 opciones casi siempre son parches cosméticos o soluciones perezosas.
5. **Nunca dejes una pregunta en blanco:** Si te quedan 15 segundos, descarta cualquier opción que confíe en la UI, aumente un `sleep` o diga que "todo quedó probado", y elige la que verifique el **estado real en el servidor** o declare una **limitación honesta**.

---

## 2. Diccionario de Palabras Trampa (Banderas Rojas — Descartar de inmediato)

Si una opción contiene alguna de estas ideas, tiene **~95 % de probabilidad de ser un distractor**:

| Familia de trampa | Frases literales o equivalentes en exámenes del profe | Por qué el profesor la reprueba siempre |
| :--- | :--- | :--- |
| **Parche de UI / Cosmético** | *"ocultar el botón"*, *"ocultar valores del selector"*, *"bloquear el botón"*, *"mostrar un mensaje junto al formulario"*, *"leer el mensaje de éxito en pantalla"*, *"revisar que el botón siga habilitado"* | Confunde presentación con seguridad o verificación. La UI orienta; el servidor decide y demuestra. |
| **Parche de fuerza bruta / tiempo** | *"aumentar la espera fija de 1 a 5 segundos"*, *"repetir automáticamente hasta que pase"*, *"saltar la prueba cuando tarde"*, *"reintentar en bucle"*, *"subir el timeout"* | No ataca la causa raíz y crea falsos positivos o pruebas frágiles (*flaky*). |
| **Solución parcial o ingenua** | *"limitar a 200 caracteres"*, *"reemplazar las comillas"*, *"mover `.env` a carpeta oculta"*, *"comprobar que la sesión esté iniciada"* (para evitar XSS) | No cierra la vulnerabilidad real (ej. XSS sigue funcionando sin comillas o en menos de 200 chars). |
| **Destruir o inventar estado** | *"archivar como descartada"*, *"sobrescribir en silencio"*, *"marcar la atención de `T2` como iniciada"*, *"reenviarla antes de pedir resolución"*, *"rellenar con `(0, 0)` o `{}`"* | Viola la integridad de los datos y la regla de no resolver conflictos en silencio. |
| **Prueba "fácil" que no prueba el caso** | *"tras una instalación limpia"*, *"que se sincroniza una operación recién creada"*, *"comprobar que la cola local quedó sin pendientes"*, *"al cubrir todas las líneas se comprobó..."* | Prueba el camino feliz o solo el cliente local, ignorando los datos pendientes o el estado real del servidor. |
| **Falso gemelo de URL / Red / AWS** | `http://` cuando la regla dice `https://`; `api.universidad.mx.ejemplo.org`; `0.0.0.0/0` en 22/3306; *NAT en subred privada*; *IGW en subred privada*; *Read Replica* para failover; *CloudWatch* para saber quién borró algo; *Instance Store* para datos persistentes; *Root User* diario | Trampa de **1 solo detalle**. Lee carácter por carácter y verifica capa y dirección del tráfico. |

---

## 3. Palabras Verdes (ADN de la Respuesta Correcta del Profe)

Cuando dudes entre dos opciones técnicas, inclínate por la que use este vocabulario de rigor:

- **Frontera correcta:** *"en el backend"*, *"en el servidor"*, *"contar en el servidor"*, *"validar también en el backend"*, *"fuente confiable del servidor"*.
- **Control explícito (cero magia silenciosa):** *"resolución explícita autorizada"*, *"conservar en conflicto y detener su envío"*, *"error tipado"*, *"estado visible"*.
- **Verificación real y acotada:** *"esperar el estado requerido con un límite"*, *"desde una instalación `2.1` realista con pendientes"*, *"prueba negativa"*, *"sin depender de Internet"*.
- **Privacidad mínima:** *"correlación sintética, tipo de fallo e intento dentro de un esquema sin ubicación"*, *"antes de todos los sinks"*, *"`[REDACTED]`"*.
- **Honestidad de cobertura / riesgo residual:** *"se ejecutó código, pero faltó verificar resultados"*, *"reduce el impacto, pero no sustituye..."*, *"demuestra salud solo en ese SHA"*.
- **Alternativa nativa y exacta:** *"`textContent`"* (no `innerHTML`), **IAM Role** (no `.env`), **Multi-AZ** (failover), **Read Replica** (lecturas), **CloudTrail** (auditoría quién/cuándo/IP), **NAT Gateway en subred pública** (salida desde privada).

---

## 4. Radiografía de los 3 Exámenes Reales (Cómo pensar igual que el profesor)

### A. Casos de 8 puntos (Parcial 2 — CampusOps)
- **Regla de oro:** El profesor evalúa **restricciones simultáneas** (3 cosas que deben cumplirse a la vez).
- **Caso 1 (`409` en `I-17 v7→v8`):** Debes cumplir 3 condiciones: (1) reflejar la verdad del servidor (`v8`), (2) NO perder la intención de `T1`, (3) NO reenviarla automáticamente ni inventar acciones de `T2`. → **B**.
- **Caso 2 (`R1` tardía tras timeout de `R2`):** Debes cumplir 3 condiciones: (1) no contaminar `I-32` con la respuesta cancelada `R1`, (2) registrar el fallo con la correlación de `R2` (no `R1`), (3) quitar PII (`ubicación`). → **D**.
- **Caso 3 (Retiro de release `2.1` con esquema `v3`):** Debes cumplir 3 condiciones: (1) retirar `2.1`, (2) leer `v3` (descarta `2.0` que solo lee `v2`), (3) probar **sobre una instalación `2.1` real con pendientes** (descarta instalación limpia y operación nueva). → **A**.

### B. Quiz 9B — Seguridad y Privacidad
- **Pregunta 1 (XSS):** `innerHTML` interpreta HTML → **`textContent`** lo trata solo como texto. (Descarta límites de longitud o comillas). → **C**.
- **Pregunta 2 (Validación):** React solo valida en cliente; una petición manual (`curl`/Postman) salta React → **validar también en el backend**. → **A**.
- **Pregunta 3 (CSP):** `connect-src 'self' https://api.universidad.mx` exige **coincidencia exacta** de esquema (`https://`) y host (`api.universidad.mx`). Descarta `http://`, otro subdominio (`api-externa.`) y dominio trampa (`...mx.ejemplo.org`). → **D**.

### C. Quiz 8B — Pruebas y CI (¡Las 3 trampas más peligrosas!)
- **Pregunta 1 (Duplicados tras reintento):** Que la UI diga *"Sincronizado"* o que la cola local esté vacía **no prueba nada** sobre el servidor → **contar en el servidor los registros con ese ID**. → **B**.
- **Pregunta 2 (Playwright lento en CI):** Subir el `sleep` de 1s a 5s es el clásico parche → **esperar el estado requerido con un límite** (timeout). → **D**.
- **Pregunta 3 (100 % cobertura sin aserciones):** Ejecutar líneas ≠ verificar comportamiento → **se ejecutó código, pero faltó verificar resultados**. → **A**.

---

## 5. Checklist Flash de Desempate para AWS y AI-SupEng (Mismo estilo del profe)

Si en el examen final vienen preguntas de AWS o `AI-SupEng-E07`, aplica exactamente los mismos detectores:

1. **¿Pregunta por "quién hizo qué, cuándo o desde qué IP"?** → **CloudTrail** (jamás CloudWatch ni Trusted Advisor).
2. **¿Pregunta por métricas, CPU > 60 % o disparar Auto Scaling?** → **CloudWatch** (jamás CloudTrail).
3. **¿Pregunta por failover automático / caída de AZ en RDS?** → **Multi-AZ** (jamás Read Replica).
4. **¿Pregunta por reportes pesados (`SELECT`) que alientan la BD?** → **Read Replica** (o **Redshift** si es analítica histórica/OLAP).
5. **¿Pregunta por salida a Internet desde subred privada sin entradas?** → **NAT Gateway en subred pública** (jamás en privada, jamás IGW directo).
6. **¿Pregunta por respuesta automática en firewall de instancia?** → **Security Group es stateful** (NACL es stateless y lleva Allow + Deny por orden numérico).
7. **¿Pregunta por credenciales desde EC2 hacia S3?** → **IAM Role** (jamás `.env`, jamás Root User, jamás hacer público S3).
8. **¿Pregunta por `Allow` en grupo + `Deny` explícito en política?** → **Siempre gana `Deny` explícito**.
9. **¿Pregunta por detener (`Stop`) una EC2 y qué sobrevive?** → **EBS sobrevive; Instance Store se borra**.
10. **¿Pregunta por frenar Prompt Injection en `AI-SupEng-E07`?** → **Capa determinista (`human-review.ts`) + mejora de ejecutarla ANTES de Gemini** (jamás confiar solo en el prompt del LLM).

---

## 6. Regla Final del Examen Escrito (4 Pasos)

Si te toca redactar un caso abierto con los 4 pasos y te falta un detalle técnico exacto, **nunca dejes un paso vacío**. Escribe siempre con esta estructura mínima garantizada:

1. **Diagnóstico:** *"El fallo real es [causa raíz / frontera violada], no solo [síntoma superficial]."*
2. **Decisión concreta:** *"Cambiar [archivo/componente/regla exacta] para [control real en la capa correcta], sin usar parches como [parche prohibido]."*
3. **Verificación sin Internet:** *"Prueba determinista con [fake / stub / fixture / reloj controlado / prueba negativa] que compruebe [resultado observable en servidor/estado/logs] en el SHA entregado."*
4. **Riesgo residual / Trade-off:** *"Este control cubre [alcance], pero no sustituye [revisión/revocación en servidor/otra capa] y añade [costo/latencia/estado]."*
