# Solución Completa y Guía de Defensa Oral — Remedial de DMI (Cuadernillo A)

> **Verificación del cuadernillo:** *Remedial de DMI · Cuadernillo A (5 páginas) · 8 casos (16 incisos) · 60 puntos.*
> En la portada del examen se indica explícitamente: **«Puedes consultar apuntes y usar IA como apoyo en el escrito. En la defensa explicarás tu razonamiento.»**

---

## 1. Cómo debe verse tu Hoja de Respuestas (Página 5 del Cuadernillo A)

> **Detalles importantes antes de entregar:**
> - La instrucción pide marcar **con una `X`** una sola casilla por fila (no rellenar óvalos).
> - Revisa el campo **Grupo**: en tu hoja pusiste `"A"` (que es la letra del cuadernillo); confirma si el profe pide ahí tu grupo escolar (**`4`**) y completa la **Fecha**.
> - En **«Uso de IA, si influyó en el escrito»** (nota informativa, conforme a la regla de transparencia del curso), anota algo breve y honesto como:
>   *«Asistente de IA (Gemini / Antigravity): apoyo para contrastar restricciones de cada caso y repasar la justificación técnica para la defensa oral.»*

### Tabla exacta de marcas (`X`) — Cuadernillo A (60 / 60 pts)

| Inciso | A | B | C | | Inciso | A | B | C |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1a** *(6 pts)* | | **X** | | | **5a** *(3 pts)* | | **X** | |
| **1b** *(4 pts)* | | **X** | | | **5b** *(2 pts)* | | | **X** |
| **2a** *(6 pts)* | | | **X** | | **6a** *(3 pts)* | **X** | | |
| **2b** *(4 pts)* | **X** | | | | **6b** *(2 pts)* | | **X** | |
| **3a** *(6 pts)* | **X** | | | | **7a** *(3 pts)* | | | **X** |
| **3b** *(4 pts)* | | | **X** | | **7b** *(2 pts)* | **X** | | |
| **4a** *(6 pts)* | | | **X** | | **8a** *(3 pts)* | | **X** | |
| **4b** *(4 pts)* | **X** | | | | **8b** *(2 pts)* | | | **X** |

**Resumen rápido por fila:**
- **Columna izquierda (`1`–`4`):** `1a: B` · `1b: B` · `2a: C` · `2b: A` · `3a: A` · `3b: C` · `4a: C` · `4b: A`
- **Columna derecha (`5`–`8`):** `5a: B` · `5b: C` · `6a: A` · `6b: B` · `7a: C` · `7b: A` · `8a: B` · `8b: C`

---

## 2. Explicación Paso a Paso + Qué Decir en la Defensa Oral

### Caso 1 · CI y arquitectura (10 pts)

- **`1a` → `B`** *(Hacer obligatorio `typecheck` y conectar el puerto al adaptador fuera de la pantalla.)*
  - **Por qué gana `B`:** Hay dos desviaciones en el SHA `a17`: (1) `npm run typecheck || true` enmascara el `exit code 1` generando un falso positivo verde, y (2) `IncidentScreen` importa directamente el adaptador y su DTO violando el ADR. `B` corrige ambas: quita `|| true` para que `typecheck` sea obligatorio y mueve la conexión puerto↔adaptador afuera de la pantalla (inyección de dependencias en el arranque).
  - **Por qué fallan `A` y `C`:** `A` deja el acoplamiento HTTP en la pantalla; `C` empeora ambas (mete traducción de DTO en la UI y deja `typecheck` solo como aviso).
- **`1b` → `B`** *(Un error de tipos controlado deja CI en rojo y la pantalla funciona al inyectar el doble sin cargar HTTP.)*
  - **Por qué gana `B`:** Verifica cada corrección con evidencia determinista sobre el SHA candidato: (1) introducir un fallo de tipos controlado demuestra que CI ahora sí cae en **rojo** (`exit code ≠ 0`), y (2) correr la pantalla inyectando el doble/fake sin cargar HTTP demuestra que `IncidentScreen` depende solo del puerto.
  - **Por qué fallan `A` y `C`:** `A` cae en la trampa de cobertura + verde superficial; `C` solo imprime diagnóstico sin garantizar que el job falle ni que la pantalla esté desacoplada.
  - **Frase para defensa oral:** *«Elegí B y B porque `|| true` ocultaba el código de salida 1 de TypeScript y la pantalla violaba el ADR al importar el adaptador; se demuestra provocando un fallo controlado que ponga CI en rojo y probando la pantalla con el fake sin red.»*

---

### Caso 2 · Contrato y sesión (10 pts)

- **`2a` → `C`** *(Las dos peticiones esperan la misma renovación y cada una repite su llamada una vez si la renovación resulta válida.)*
  - **Por qué gana `C`:** El refresh token rota en el primer uso (`R0` se revoca en `t3`), así que el segundo refresh `B` en `t4` recibe `401` y cierra erróneamente la sesión. Con **Single-Flight** (`refreshInFlight`), ambas peticiones comparten la misma promesa de renovación y reintentan **una sola vez** con el token nuevo.
  - **Por qué fallan `A` y `B`:** `A` usa esperas aleatorias (parche que sigue haciendo 2 refresh); `B` miente en la UI mostrando estado vacío en vez de repetir la petición.
- **`2b` → `A`** *(Una sola renovación y un error de contrato para detalle.)*
  - **Por qué gana `A`:** Con Single-Flight ocurre **una sola renovación**. Después, al repetir `GET detalle`, aunque llega `HTTP 200`, el cuerpo trae `{"work": 42}` (número) cuando el contrato exige que `work` sea un **objeto**. Como `HTTP 200` no garantiza datos válidos, el validador de DTO rechaza la respuesta con un **error de contrato** (y NO hace otro refresh porque no es `401`).
  - **Por qué fallan `B` y `C`:** `B` acepta un DTO inválido (`42`); `C` dispara una segunda renovación inexistente e inventa un detalle vacío.
  - **Frase para defensa oral:** *«En 2a apliqué Single-Flight para compartir una sola promesa de refresh porque el refresh token es de un solo uso; en 2b, tras esa única renovación, `HTTP 200` devuelve `work: 42` en vez de objeto, lo que debe producir un error tipado de contrato sin disparar otro refresh.»*

---

### Caso 3 · Persistencia y reintento (10 pts)

- **`3a` → `A`** *(Persistir juntos la identidad y el cuerpo de la operación y reutilizarlos hasta confirmarla.)*
  - **Por qué gana `A`:** En `t2` el servidor sí hizo commit con `k17`, pero la respuesta se perdió por timeout. Al reiniciar en `t3`, la app perdió `k17` y generó `k18`, duplicando la operación en `t4`. Para evitarlo, la cola SQLite Outbox debe persistir en disco **tanto la clave `Idempotency-Key` (`k17`) como el cuerpo (`H1`)** y reutilizar exactamente ambos hasta recibir confirmación.
  - **Por qué fallan `B` y `C`:** `B` borra la cola antes de confirmar (pierde datos si no había red); `C` repite exactamente el bug de generar clave nueva + parche de espera.
- **`3b` → `C`** *(Aplicar el primer commit, perder su respuesta, reiniciar y comprobar un solo efecto y la confirmación de la misma operación.)*
  - **Por qué gana `C`:** Si no haces el primer commit o **no reinicias** la app, una implementación que guardaba `k17` solo en memoria RAM también pasaría. Solo al forzar **commit en servidor → pérdida de respuesta → reinicio del proceso → reintento** demuestras que `k17` sobrevivió en almacenamiento persistente y que el servidor deduplicó dejando **un solo efecto**.
  - **Por qué fallan `A` y `B`:** Ninguna reinicia tras un commit aplicado, por lo que no distinguen memoria vs disco.
  - **Frase para defensa oral:** *«El duplicado ocurrió porque `k17` vivía solo en memoria y tras el reinicio se generó `k18`; persistiendo clave y cuerpo juntos en SQLite y probando commit + timeout + reinicio comprobamos que el servidor aplica el efecto una sola vez.»*

---

### Caso 4 · Estado y telemetría (10 pts)

- **`4a` → `C`** *(Aplicar resultados sólo a la petición vigente y limitar la telemetría a campos autorizados antes de emitirla.)*
  - **Por qué gana `C`:** Resuelve los dos problemas de `t4`: (1) `p1` (`I-21`) ya no es la selección activa porque en `t2/t3` el usuario abrió `I-22` (`p2`), así que el `500` tardío de `p1` no debe pisar la pantalla vigente; y (2) antes de enviar a cualquier sink de log/telemetría se filtra a una lista blanca de campos autorizados (`correlationId` sintético y tipo de fallo), eliminando `token` y `ubicación`.
  - **Por qué fallan `A` y `B`:** Ambas dejan que la respuesta tardía `p1` sobrescriba la UI activa de `I-22` (y `B` solo quita la ubicación de la pantalla, dejándola junto con el token en el log).
- **`4b` → `A`** *(La UI conserva I-22 y cualquier evento de p1 contiene sólo los campos autorizados.)*
  - **Por qué gana `A`:** Verifica ambas invariantes: la pantalla sigue mostrando `I-22` sin alterarse por el fallo tardío de `p1`, y el evento de diagnóstico emitido por `p1` contiene únicamente los campos técnicos permitidos (sin token ni ubicación).
  - **Por qué fallan `B` y `C`:** `B` mete la UI en error y filtra ubicación; `C` permite guardar el cuerpo crudo con secretos en el log bajo el pretexto de que `p1` ya no está en pantalla.
  - **Frase para defensa oral:** *«Una petición obsoleta como `p1` no puede mutar el estado visual de la selección vigente `I-22`, pero su fallo sí puede registrarse siempre que pase antes por sanitización dejando solo correlación sintética y tipo, nunca token ni ubicación.»*

---

### Caso 5 · AWS — Mínimo privilegio (5 pts)

- **`5a` → `B`** *(Lectura de objetos en el prefijo indicado.)*
  - **Por qué gana `B`:** El flujo únicamente lee objetos ya identificados dentro de un prefijo específico. Mínimo privilegio exige recortar tanto las **acciones** (solo lectura, sin escritura ni borrado) como el **recurso** (solo el ARN de ese prefijo, no todo el bucket).
  - **Por qué fallan `A` y `C`:** `A` abre lectura a todo el bucket; `C` deja permiso innecesario de escritura.
- **`5b` → `C`** *(Funciona la lectura dentro del prefijo y se deniegan tanto la escritura allí como la lectura fuera.)*
  - **Por qué gana `C`:** Es la única prueba que distingue `B` de `A` y de `C` al mismo tiempo:
    - *Leer dentro del prefijo funciona* → valida el flujo requerido.
    - *Escribir dentro del prefijo se deniega* → descarta la política `C`.
    - *Leer fuera del prefijo se deniega* → descarta la política `A`.
  - **Por qué fallan `A` y `B`:** En `A` y `B` las tres políticas (`A`, `B` y `C`) pasarían igual (ninguna de las tres permite borrar).
  - **Frase para defensa oral:** *«Conservar solo lectura en ese prefijo cumple mínimo privilegio en acción y recurso; y para distinguirla de las otras dos opciones necesito una prueba positiva de lectura en el prefijo y dos pruebas negativas: que falle escribir ahí y que falle leer fuera.»*

---

### Caso 6 · AWS — Responsabilidad compartida (5 pts)

- **`6a` → `A`** *(El equipo que opera la aplicación corrige los permisos del rol.)*
  - **Por qué gana `A`:** La infraestructura de AWS funciona bien; el defecto es una política IAM demasiado permisiva en un rol de reportes. En el Modelo de Responsabilidad Compartida, la configuración de **IAM, roles y acceso a datos** es **Seguridad EN la nube**, responsabilidad del cliente (el equipo que opera la aplicación).
  - **Por qué fallan `B` y `C`:** AWS no edita políticas de negocio del cliente en hardware físico (`B`), y reinstalar la app móvil (`C`) no cambia roles IAM en la nube.
- **`6b` → `B`** *(La política efectiva del rol habilita lectura de esos objetos.)*
  - **Por qué gana `B`:** Apunta directo a la causa raíz en el control de autorización (la política efectiva de IAM concede lectura sobre recursos que el rol de reportes no necesita).
  - **Por qué fallan `A` y `C`:** El estado de salud de la región (`A`) es disponibilidad y HTTPS (`C`) es cifrado en tránsito, no control de acceso IAM.
  - **Frase para defensa oral:** *«Es Seguridad EN la nube: AWS opera el almacenamiento administrado, pero los permisos IAM del rol son responsabilidad del equipo cliente, y la evidencia directa está en la política efectiva del rol.»*

---

### Caso 7 · AI Support Engine — Contrato de salida de IA (5 pts)

- **`7a` → `C`** *(La salida válida de reglas registrando el fallo de contrato del generativo.)*
  - **Por qué gana `C`:** El contrato solo acepta prioridades enteras de `1` a `3`. El generativo respondió `HTTP 200` con `{"category":"red","priority":5}`, que es **inválida** (`5 > 3`). Siguiendo la regla del enunciado en orden exacto: (1) se registra el **error de contrato** del generativo, (2) se prueba el **motor de reglas**, y (3) como Reglas entrega `{"category":"red","priority":2}` (que **sí es válida**: `red` y `2 ∈ [1..3]`), se devuelve esa salida sin escalar a revisión manual (solo se manda a revisión manual *si reglas tampoco obtiene salida válida*).
  - **Por qué fallan `A` y `B`:** `A` altera/maquilla un dato inválido del LLM; `B` salta erróneamente el fallback válido del motor de reglas.
- **`7b` → `A`** *(El registro indica HTTP 200 y el validador identifica `priority=5` fuera de rango.)*
  - **Por qué gana `A`:** `HTTP 200` prueba que el transporte de red respondió con éxito, mientras que el rechazo del validador de esquema sobre `priority=5` prueba que la falla es estrictamente de **contrato de datos**.
  - **Por qué fallan `B` y `C`:** La latencia (`B`) o coincidir en categoría (`C`) no distinguen un error HTTP/red de un JSON fuera de esquema.
  - **Frase para defensa oral:** *«HTTP 200 confirma que no falló la red sino el contrato por `priority: 5` fuera de 1 a 3; por eso se registra el fallo de contrato del LLM y se responde con el fallback del motor de reglas, cuya salida `red / 2` sí es válida.»*

---

### Caso 8 · AI Support Engine — Comparación de motores (5 pts)

Verificación directa sobre la tabla del examen (acierto = categoría **y** prioridad exactas; fallos permanecen en el denominador `3`):

| Ticket | Esperado | Reglas | ¿Acierta Reglas? | Generativo | ¿Acierta Generativo? |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **T1** | `red/2` | `red/2` | **Sí** (1) | `red/2` | **Sí** (1) |
| **T2** | `hardware/3` | `hardware/2` | **No** *(falló prioridad)* | `hardware/3` | **Sí** (2) |
| **T3** | `red/1` | `red/1` | **Sí** (2) | `sin respuesta` | **No** *(queda en denominador)* |
| **Total** | | | **`2/3`** | | **`2/3`** |

- **`8a` → `B`** *(Ambos obtienen 2/3.)*
  - **Por qué gana `B`:** Reglas acierta `T1` y `T3` (`2/3`). Generativo acierta `T1` y `T2`, y aunque en `T3` no dio respuesta, la regla ordena que **los fallos del proveedor permanecen en el denominador**, así que también obtiene `2/3` (no `2/2`).
- **`8b` → `C`** *(T2 sólo lo acierta el generativo y T3 sólo lo acierta reglas.)*
  - **Por qué gana `C`:** Explica por qué ambos empatan en `2/3` con fortalezas distintas: `T1` lo aciertan los dos; en `T2` solo acierta el generativo (Reglas falla la prioridad `2` vs `3`); y en `T3` solo acierta Reglas (el generativo falló por disponibilidad/sin respuesta).
  - **Frase para defensa oral:** *«Ambos quedan en 2/3 porque se evalúan con el mismo denominador de 3 tickets: empatan en T1, el generativo gana en T2 con `hardware/3` y el motor de reglas gana en T3 porque no depende del proveedor externo.»*
