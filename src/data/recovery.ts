import type { Concept, FourStepCase, Pattern, Step } from '../types';

const c = (label: string, ...any: string[]): Concept => ({ label, any });
const S = (model: string, traps: [string, string, string], concepts: Concept[]): Step => ({ model, traps, concepts });
const P = (match: string, why: string): Pattern => ({ match, why });

/** Los 10 reactivos reales de recuperación (Parcial 1). */
export const RECOVERY: FourStepCase[] = [
  {
    id: 'R1',
    kind: 'R',
    title: 'Línea base reproducible y fallo visible',
    where: 'Semana 1',
    topic: 'ci-sha',
    gate: 'G1',
    scenario:
      'En el SHA de entrega, `npm run typecheck` termina con código 1, aunque las pruebas públicas pasan. El workflow tiene `npm run typecheck || true`, por lo que CI aparece en verde. El contrato del hito impide aprobar si falla cualquier check obligatorio.',
    evidence: `# .github/workflows/ci.yml
- run: npm test
- run: npm run typecheck || true   # <-- CI verde
# local:
$ npm run typecheck; echo $?
1`,
    steps: [
      S(
        'typecheck devolvió exit code 1 y `|| true` lo ocultó: CI en verde es un falso positivo.',
        [
          'Las pruebas públicas pasan, así que el proyecto cumple el contrato del hito.',
          'GitHub Actions tiene un bug que ignora el código de salida del typecheck.',
          'El problema es que typecheck tarda demasiado y debe ejecutarse solo localmente.',
        ],
        [c('Exit code distinto de 0', 'codigo 1', 'exit code', 'codigo de salida', 'exit 1'), c('`|| true` oculta el fallo', '|| true', 'oculta', 'enmascara'), c('Falso positivo (verde engañoso)', 'falso positivo', 'verde falso', 'verde enganoso')],
      ),
      S(
        'Quitar `|| true` para que cualquier exit code ≠ 0 falle en rojo, corregir los errores de tipos y generar un nuevo SHA.',
        [
          'Cambiar `|| true` por `continue-on-error: true` para que se vea el aviso amarillo.',
          'Ejecutar typecheck solo en la rama main para acelerar los PR.',
          'Subir el umbral de tolerancia de errores de tipo en tsconfig.',
        ],
        [c('Quitar `|| true`', 'quitar || true', 'eliminar || true', 'sin || true', 'remover || true', 'quitar el || true'), c('Falla en rojo ante exit code ≠ 0', 'rojo', 'falle', 'falla el pipeline'), c('Corregir errores de tipos', 'corregir', 'arreglar', 'errores de tipo'), c('Nuevo SHA', 'nuevo sha', 'nuevo commit')],
      ),
      S(
        'Evaluar exactamente el SHA entregado: conservar SHA, logs del workflow, comandos y exit codes (0 tras corregir).',
        [
          'Confiar en una captura de pantalla del check verde tomada ayer.',
          'Evaluar la rama main actual, que seguramente es equivalente.',
          'Ejecutar el comando en otra máquina y copiar el resultado a mano.',
        ],
        [c('Evaluar el SHA entregado', 'sha entregado', 'el sha', 'mismo sha', 'en el sha'), c('Conservar logs y comandos', 'logs', 'comandos', 'evidencia'), c('Exit code 0 al corregir', 'exit code 0', 'codigo 0', 'exit 0')],
      ),
      S(
        'Pasar los checks demuestra salud solo en ese SHA y solo para lo cubierto por las pruebas; no prueba ausencia de defectos.',
        [
          'Con CI verde queda demostrado que el sistema no tiene defectos.',
          'No hay riesgo residual porque se corrigió el workflow.',
          'El riesgo es solo que CI tarde más en ejecutarse.',
        ],
        [c('Vale solo para ese SHA / lo cubierto', 'solo en ese sha', 'solo ese sha', 'cubierto', 'solo para lo que cubren'), c('No demuestra ausencia de defectos', 'ausencia de defectos', 'no garantiza', 'no demuestra', 'no prueba ausencia')],
      ),
    ],
    patterns: [P('continue-on-error', '`continue-on-error: true` enmascara fallos igual que `|| true`: falso positivo.'), P('ignorar el error', 'Ignorar el error no corrige el defecto; el contrato exige exit code 0.')],
  },
  {
    id: 'R2',
    kind: 'R',
    title: 'Límite entre interfaz, dominio e infraestructura',
    where: 'Semana 2',
    topic: 'arch',
    gate: 'G2',
    scenario:
      'El ADR dice que la pantalla depende de un puerto de dominio y que HTTP pertenece a infraestructura. Pero `IncidentScreen` importa `CloudIncidentClient`, interpreta el DTO y decide reintentos. Ya existe un fake del puerto y debe poder probarse fake y HTTP sin modificar la pantalla.',
    evidence: `// ui/incidents/IncidentScreen.tsx
import { CloudIncidentClient } from '../../infrastructure/cloud/CloudIncidentClient';
const dto = await client.fetchAll();      // DTO crudo
if (dto.status === 429) retry(3);          // reintentos en la UI`,
    steps: [
      S(
        'Violación del ADR: `IncidentScreen` está acoplada a `CloudIncidentClient`, al DTO remoto y a la política de reintentos.',
        [
          'La pantalla es lenta porque hace demasiadas peticiones HTTP.',
          'El fake del puerto está mal implementado y por eso la pantalla importa el cliente real.',
          'No hay problema: la pantalla solo necesita datos y los obtiene directamente.',
        ],
        [c('Pantalla acoplada a infraestructura/HTTP', 'acoplad', 'importa', 'depende de cloudincidentclient', 'viola el adr', 'violacion'), c('DTO y reintentos en la UI', 'dto', 'reintentos')],
      ),
      S(
        'Crear el puerto `IncidentRepository` en Dominio, un caso de uso en Aplicación y un adaptador HTTP en Infraestructura que traduzca el DTO y maneje reintentos; inyectar el adaptador real o el Fake desde el arranque.',
        [
          'Mover `CloudIncidentClient` a la carpeta ui/ para que esté cerca de la pantalla.',
          'Crear un hook `useFetch` dentro de la pantalla que encapsule fetch y reintentos.',
          'Importar el Fake directamente en la pantalla y usar un flag para elegir el real.',
        ],
        [c('Puerto en Dominio (IncidentRepository)', 'puerto', 'incidentrepository', 'interfaz en dominio', 'repository'), c('Caso de uso en Aplicación', 'caso de uso', 'aplicacion', 'getincidents'), c('Adaptador en Infraestructura (DTO, reintentos)', 'adaptador', 'infraestructura'), c('Inyección de dependencias desde afuera', 'inyect', 'composicion', 'arranque')],
      ),
      S(
        'Regla de imports (0 imports HTTP/DTO en `IncidentScreen`) + pruebas de pantalla/caso de uso con el Fake sin red + pruebas aisladas del adaptador HTTP.',
        [
          'Revisar visualmente que la pantalla se vea igual que antes.',
          'Ejecutar la app contra el backend real y comprobar que carga.',
          'Contar el número de carpetas creadas bajo src/.',
        ],
        [c('Regla de imports / dependencias', 'imports', 'dependencies', 'dependencia', 'regla de dependencia'), c('Pruebas con Fake sin red', 'fake', 'sin red'), c('Pruebas aisladas del adaptador HTTP', 'adaptador', 'aislad')],
      ),
      S(
        'Trade-off: aumentan archivos y contratos, pero cambiar backend o transporte ya no toca la UI.',
        [
          'No hay costo: la arquitectura en capas es gratis.',
          'El costo es que la UI ya no puede mostrar estados de error.',
          'El riesgo es que el Fake y el adaptador real nunca puedan intercambiarse.',
        ],
        [c('Más archivos/contratos (costo)', 'mas archivos', 'mas contratos', 'complejidad', 'costo'), c('Cambiar backend sin tocar la UI', 'sin tocar la ui', 'no toca la ui', 'cambiar backend', 'cambiar el transporte')],
      ),
    ],
    patterns: [P('carpetas', 'Arquitectura ≠ carpetas: si el código contradice el ADR, el código gana.'), P('hook dentro de la pantalla', 'Un hook dentro de la pantalla sigue acoplando la UI a HTTP.')],
  },
  {
    id: 'R3',
    kind: 'R',
    title: 'CI con mínimo privilegio',
    where: 'Semana 3',
    topic: 'ci-sha',
    gate: 'G3',
    scenario:
      'Un repo público ejecuta en cada PR un workflow con código de la rama colaboradora; el job tiene permisos de escritura y acceso a un secreto de despliegue aunque solo corre install, lint y pruebas. El threat model dice «posible fuga de secretos» sin control ni prueba.',
    evidence: `on: pull_request
permissions: write-all
jobs:
  test:
    env:
      DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
    steps:
      - run: npm ci && npm run lint && npm test`,
    steps: [
      S(
        'Código no confiable (PR externo) cruza la frontera de confianza con privilegios excesivos: escritura y secreto de despliegue.',
        [
          'El problema es que los PR externos no deberían poder ejecutar lint.',
          'El secreto está mal nombrado y por eso se filtra en los logs.',
          'El workflow es lento porque instala dependencias en cada PR.',
        ],
        [c('Código no confiable del PR', 'no confiable', 'pr externo', 'rama colaboradora', 'untrusted'), c('Frontera de confianza', 'frontera'), c('Privilegios excesivos (escritura + secreto)', 'privilegio', 'escritura', 'secreto')],
      ),
      S(
        'Separar en dos workflows: (1) validación de PR con `permissions: contents: read`, sin escritura ni secretos; (2) despliegue aparte, solo desde rama protegida con aprobación.',
        [
          'Mantener un solo workflow y ocultar el secreto con `::add-mask::` en los logs.',
          'Exigir que los PR externos se aprueben manualmente y mantener los permisos.',
          'Cambiar el secreto de despliegue cada semana pero conservar el workflow.',
        ],
        [c('Dos workflows separados', 'dos workflows', 'separar', 'workflow separado'), c('permissions: contents: read', 'contents: read', 'contents read', 'solo lectura', 'minimo privilegio'), c('Sin secretos ni escritura en PR', 'sin secret', 'sin escritura'), c('Despliegue solo desde rama protegida', 'rama protegida', 'aprobacion', 'main protegida')],
      ),
      S(
        'Threat model: Activo (secreto/repo), Frontera (PR vs entorno privilegiado), Amenaza (exfiltración), Control (mínimo privilegio). Verificar permisos efectivos y que el deploy no corre en PR.',
        [
          'Escribir en el threat model «riesgo bajo» y cerrar la tarea.',
          'Probar que el workflow corre más rápido tras el cambio.',
          'Revisar que el secreto no aparezca en el README.',
        ],
        [c('Activo / frontera / amenaza / control', 'activo', 'amenaza', 'control'), c('Verificar permisos efectivos', 'permisos efectivos', 'permisos', 'verificar permisos'), c('Deploy no corre en PR', 'no corre en pr', 'deploy no', 'despliegue no')],
      ),
      S(
        'Riesgo residual: el mínimo privilegio reduce el impacto, pero no sustituye el code review ni la revisión de dependencias.',
        [
          'Con mínimo privilegio ya no existe ninguna amenaza.',
          'El riesgo residual es que los PR tarden más en revisarse.',
          'El mínimo privilegio sustituye el code review.',
        ],
        [c('Reduce impacto, no elimina', 'reduce', 'impacto'), c('No sustituye code review / dependencias', 'code review', 'revision', 'dependencias')],
      ),
    ],
    patterns: [P('add-mask', 'Enmascarar logs no quita el secreto del job ni los permisos de escritura.'), P('write-all', '`write-all` en un PR público viola el mínimo privilegio.')],
  },
  {
    id: 'R4',
    kind: 'R',
    title: 'Integridad de los checks de CI',
    where: 'Semana 3',
    topic: 'ci-sha',
    gate: 'G1',
    scenario:
      'CI está verde, pero `npm test` y `npm run typecheck` tienen `continue-on-error: true`, y además una prueba fue modificada para aceptar el comportamiento defectuoso.',
    evidence: `- run: npm test
  continue-on-error: true
- run: npm run typecheck
  continue-on-error: true
// total.test.ts
- expect(total(cart)).toBe(120)
+ expect(total(cart)).toBeGreaterThan(0)   // "acepta" el bug`,
    steps: [
      S(
        'Ejecutar comandos no equivale a checks confiables: el fallo no se propaga y la prueba fue debilitada para aceptar el bug.',
        [
          'Las pruebas son flaky y por eso se marcaron como opcionales.',
          'Solo hay un problema: continue-on-error; la prueba nueva es una mejora.',
          'CI está bien porque ejecuta todos los comandos.',
        ],
        [c('El fallo no se propaga (continue-on-error)', 'continue-on-error', 'no se propaga', 'oculta'), c('Prueba debilitada que acepta el bug', 'debilit', 'aserc', 'acepta el bug', 'prueba modificada')],
      ),
      S(
        'Dos controles: (1) quitar `continue-on-error: true` de test y typecheck; (2) restaurar la aserción estricta por code review y agregar una prueba de regresión.',
        [
          'Quitar solo `continue-on-error` y dejar la aserción nueva.',
          'Agregar más pruebas y mantener `continue-on-error: true` para no bloquear releases.',
          'Reintentar el job tres veces hasta que pase.',
        ],
        [c('Quitar continue-on-error', 'quitar continue-on-error', 'eliminar continue-on-error', 'sin continue-on-error', 'remover continue-on-error'), c('Restaurar aserción estricta', 'restaurar', 'asercion estricta', 'tobe(120)'), c('Prueba de regresión', 'regresion'), c('Code review', 'code review', 'revision')],
      ),
      S(
        'Provocar un fallo controlado para confirmar CI rojo (exit code ≠ 0) y auditar en el SHA: workflow, `git diff` de la prueba, logs y la prueba de regresión.',
        [
          'Confirmar que el check está verde en la pantalla de GitHub.',
          'Leer el mensaje del commit que modificó la prueba.',
          'Preguntarle al autor si la prueba sigue siendo válida.',
        ],
        [c('Fallo controlado → CI rojo', 'fallo controlado', 'rojo', 'provocar'), c('Auditar git diff de la prueba', 'git diff', 'diff'), c('Revisar workflow y logs en el SHA', 'logs', 'workflow', 'sha')],
      ),
      S(
        'Limitación: CI no detecta automáticamente pruebas mal diseñadas sin revisión humana o mutación controlada.',
        [
          'CI detecta cualquier prueba débil automáticamente.',
          'El riesgo desaparece al quitar continue-on-error.',
          'La única limitación es el tiempo de ejecución.',
        ],
        [c('CI no detecta pruebas mal diseñadas', 'no detecta', 'mal disenadas', 'pruebas debiles'), c('Revisión humana o mutación', 'revision humana', 'mutacion', 'code review')],
      ),
    ],
    patterns: [P('|| true', '`|| true` es el mismo parche que continue-on-error.'), P('reintentar', 'Reintentar hasta que pase oculta el defecto; no lo corrige.')],
  },
  {
    id: 'R5',
    kind: 'R',
    title: 'Privacidad en todos los canales de diagnóstico',
    where: 'Semana 4',
    topic: 'privacy',
    gate: 'G3',
    scenario:
      'Hay un token sintético en SecureStore y transporte TLS. `console.log(sanitize(request))` oculta `Authorization`, pero `errorSdk.capture(request)` recibe el objeto original en un timeout. La prueba actual solo inspecciona la consola y pasa.',
    evidence: `try { await send(request); }
catch (e) {
  console.log(sanitize(request));      // Authorization: [REDACTED]
  errorSdk.capture(request);           // Authorization: Bearer syn-123  <-- sin sanitizar
}`,
    steps: [
      S(
        'Control incompleto: solo se sanitiza `console.log`, mientras `errorSdk.capture(request)` recibe el objeto crudo con el token en los timeouts.',
        [
          'SecureStore no está cifrando el token correctamente.',
          'TLS está mal configurado y por eso el SDK ve el token.',
          'El token se filtra porque la consola es pública.',
        ],
        [c('Solo se sanitiza la consola', 'solo la consola', 'solo console', 'solo se sanitiza'), c('El SDK recibe el objeto crudo/token', 'errorsdk', 'sdk', 'objeto original', 'crudo')],
      ),
      S(
        'Centralizar `redactForTelemetry` (o una lista blanca de campos técnicos) antes de todos los sinks (consola y SDK), sin adjuntar objetos `request`/`response` completos.',
        [
          'Quitar el `console.log` y confiar en que el SDK no guarda headers.',
          'Cifrar el objeto request con TLS antes de pasarlo al SDK.',
          'Sanitizar solo dentro del SDK al recibir el evento.',
        ],
        [c('redactForTelemetry / lista blanca', 'redactfortelemetry', 'lista blanca', 'whitelist', 'allowlist', 'sanitiz'), c('Antes de todos los sinks', 'todos los sinks', 'todos los canales', 'consola y sdk', 'cada sink'), c('No adjuntar request/response completos', 'completos', 'sin adjuntar', 'no adjuntar')],
      ),
      S(
        'Prueba negativa con token sintético único: provocar un timeout controlado y comprobar en la consola y en un fake del SDK que el token no aparece ni en headers ni en campos anidados.',
        [
          'Revisar solo la salida de consola, que ya pasaba.',
          'Pedir al equipo que revise manualmente los reportes del SDK en producción.',
          'Probar con un token real para mayor realismo.',
        ],
        [c('Prueba negativa', 'prueba negativa', 'negativa'), c('Token sintético único', 'sintetico', 'unico'), c('Verificar consola y fake del SDK', 'fake', 'consola y'), c('Campos anidados', 'anidad', 'headers')],
      ),
      S(
        'Riesgo residual: TLS protege el tránsito y SecureStore el disco; la fuga ocurre en memoria dentro de la aplicación.',
        [
          'TLS y SecureStore ya cubren todos los canales.',
          'El riesgo residual es que el token expire.',
          'No queda ningún riesgo tras sanitizar la consola.',
        ],
        [c('TLS protege tránsito, SecureStore el disco', 'tls', 'securestore', 'disco', 'transito'), c('La fuga ocurre en memoria / en la app', 'memoria', 'dentro de la app', 'dentro de la aplicacion')],
      ),
    ],
    patterns: [P('quitar el console', 'Quitar un sink no resuelve el otro: hay que sanitizar antes de todos.'), P('token real', 'Usar un token real en pruebas expone un secreto verdadero (Gate G3).')],
  },
  {
    id: 'R6',
    kind: 'R',
    title: 'Contrato cloud: ausencia de contenido vs. respuesta inválida',
    where: 'Semana 5',
    topic: 'contracts',
    gate: 'G2',
    scenario:
      "El contrato permite `{ id: 'I-7', status: 'open', payload: null }` (la incidencia existe sin contenido aún), pero un cuerpo completo `null` es inválido. El parser actual rechaza ambas y la UI muestra «incidencia inexistente».",
    evidence: `// parseRemoteResource (actual)
if (!body || body.payload == null) throw new Error('not found');
// UI: "incidencia inexistente"
// casos:
{ id:'I-7', version:3, status:'open', payload:null }  // válido: contentPending
null                                                  // inválido: viola el contrato`,
    steps: [
      S(
        'El parser mezcla una incidencia válida sin contenido (`payload: null`) con una violación de contrato (respuesta completa `null`).',
        [
          'El backend debería dejar de enviar `payload: null`.',
          'La UI es la que decide si algo existe o no.',
          'Ambos casos significan que la incidencia no existe.',
        ],
        [c('Mezcla dos casos distintos', 'mezcla', 'confunde', 'ambos casos', 'dos casos'), c('payload: null es válido (sin contenido)', 'payload: null', 'payload null', 'sin contenido', 'contentpending'), c('Cuerpo null viola el contrato', 'cuerpo null', 'respuesta completa null', 'viola el contrato', 'cuerpo completo')],
      ),
      S(
        'Validar primero `id` y `status`; si `payload === null` mapear a un estado explícito `IncidentContentPending`; si el cuerpo es `null` o faltan campos, lanzar un error tipado de contrato sin inventar valores.',
        [
          'Tratar `payload: null` como objeto vacío `{}` para que la UI siga.',
          'Devolver una incidencia por defecto cuando llegue `null`.',
          'Ignorar el contrato y mostrar «incidencia inexistente» solo en ambos casos.',
        ],
        [c('Validar id y status primero', 'id y status', 'validar id', 'valida id'), c('Estado IncidentContentPending', 'contentpending', 'contenido pendiente', 'estado explicito'), c('Error tipado de contrato', 'error tipado', 'error de contrato'), c('No inventar valores', 'sin inventar', 'no inventar', 'no fabricar')],
      ),
      S(
        'Pruebas unitarias y de UI: (1) `payload: null` → «contenido pendiente»; (2) cuerpo `null` → error de contrato; (3) nunca fabricar datos ni mostrar «incidencia inexistente».',
        [
          'Probar contra el backend real con una incidencia vacía.',
          'Comprobar visualmente que la pantalla no se rompe.',
          'Probar solo el caso `200` con datos completos.',
        ],
        [c('payload: null → contenido pendiente', 'contenido pendiente', 'contentpending'), c('Cuerpo null → error de contrato', 'error de contrato', 'cuerpo null'), c('Nunca «incidencia inexistente»', 'inexistente', 'nunca fabricar', 'no fabricar')],
      ),
      S(
        'Consecuencia: exige un estado visual adicional en la UI, pero mantiene la honestidad y detecta fallos del backend.',
        [
          'No hay consecuencia: el cambio es transparente.',
          'El costo es que la UI ya no puede mostrar errores.',
          'El riesgo es que el backend deje de responder `200`.',
        ],
        [c('Estado visual adicional', 'estado adicional', 'estado visual', 'nuevo estado', 'un estado mas'), c('Honestidad / detecta fallos del backend', 'honest', 'detecta fallos', 'backend')],
      ),
    ],
    patterns: [P('objeto vacio', 'Convertir `null` en `{}` fabrica datos: el contrato lo prohíbe.'), P('por defecto', 'Devolver una incidencia por defecto inventa datos.')],
  },
  {
    id: 'R7',
    kind: 'R',
    title: 'Cliente cloud sin HTTP en la interfaz y con fallas distinguibles',
    where: 'Semana 5',
    topic: 'contracts',
    gate: 'G2',
    scenario:
      'Para crear una incidencia la pantalla hace `fetch` directo, interpreta `response.status` y muestra el mismo mensaje para `timeout`, `HTTP 500` y `payload corrupto`. Las pruebas usan Internet real y solo cubren `201`.',
    evidence: `// CreateIncidentScreen.tsx
try {
  const r = await fetch('/v1/incidents', { method:'POST', body });
  if (r.status !== 201) throw new Error();
} catch { setMsg('Algo salió mal'); }    // timeout, 500, JSON corrupto: igual`,
    steps: [
      S(
        'La UI está acoplada a HTTP, colapsa tres fallas distintas en un solo mensaje y las pruebas son frágiles al depender de Internet real.',
        [
          'El backend devuelve demasiados códigos distintos.',
          'El mensaje de error es muy corto y debe ser más largo.',
          'Las pruebas son lentas, solo eso.',
        ],
        [c('UI acoplada a HTTP/fetch', 'acoplad', 'fetch', 'http'), c('Tres fallas en un solo mensaje', 'mismo mensaje', 'un solo mensaje', 'tres fallas', 'no distingue', 'colapsa'), c('Pruebas con Internet real', 'internet real', 'frágil', 'fragil', 'dependen de internet')],
      ),
      S(
        'Mover `fetch`, timeout y validación a un adaptador detrás de un puerto (`IncidentCreator`) y traducir a tres errores tipados: `Timeout` (reintentable), `HTTP 500` (fallo de servidor) y `Payload corrupto` (error de contrato).',
        [
          'Añadir un `switch(response.status)` más largo dentro de la pantalla.',
          'Mostrar el mensaje técnico del servidor al usuario.',
          'Reintentar todo error tres veces sin distinguir.',
        ],
        [c('Adaptador detrás de un puerto', 'adaptador', 'puerto', 'incidentcreator'), c('Errores tipados', 'tipad'), c('Timeout reintentable', 'timeout'), c('500 y payload corrupto distintos', '500', 'corrupto', 'contrato')],
      ),
      S(
        'Stubs/fakes de transporte, fixtures (`201`, `500`, JSON corrupto) y reloj controlado para el timeout; comprobar un estado visible distinto en la UI por cada caso, sin Internet.',
        [
          'Probar contra el servidor de producción en horario de baja carga.',
          'Subir el timeout para que las pruebas no fallen.',
          'Cubrir solo el caso `201` con más aserciones.',
        ],
        [c('Stubs / fakes / fixtures', 'stub', 'fake', 'fixture'), c('Reloj controlado', 'reloj'), c('Casos 201, 500 y JSON corrupto', '201', '500', 'corrupto'), c('Sin Internet', 'sin internet', 'sin red')],
      ),
      S(
        'Limitación: los fixtures prueban el contrato acordado; cambios inesperados del servidor requieren pruebas de contrato/integración.',
        [
          'Los fixtures garantizan que el servidor nunca cambiará.',
          'No hay limitación al usar fakes.',
          'El riesgo es que el reloj controlado sea lento.',
        ],
        [c('Fixtures prueban el contrato acordado', 'contrato acordado', 'fixtures'), c('Cambios del servidor requieren pruebas de contrato/integración', 'integracion', 'prueba de contrato', 'pruebas de contrato')],
      ),
    ],
    patterns: [P('subir el timeout', 'Subir el timeout es un parche: no distingue ni prueba nada.'), P('switch', 'Un switch de status dentro de la pantalla sigue acoplando la UI a HTTP.')],
  },
  {
    id: 'R8',
    kind: 'R',
    title: 'Refresh concurrente sin carreras ni bucles',
    where: 'Semana 6',
    topic: 'session',
    gate: 'G3',
    scenario:
      'Tres solicitudes protegidas salen con `T0` y reciben `401`. El servidor permite una sola renovación con `R0`, devuelve `T1/R1` e invalida `R0`. Si un reintento con `T1` recibe otro `401`, la sesión debe terminar sin segundo refresh.',
    evidence: `GET /a  Bearer T0 -> 401
GET /b  Bearer T0 -> 401
GET /c  Bearer T0 -> 401
POST /refresh { R0 } -> { T1, R1 }   // R0 invalidado
// sin coordinación: 3 refresh con R0 -> 2 fallan -> logout falso`,
    steps: [
      S(
        'Sin coordinación, tres `401` simultáneos disparan varios refresh con `R0` de un solo uso, causando condiciones de carrera o bucles.',
        [
          'El servidor debería permitir refrescar con `R0` varias veces.',
          'El token T0 es demasiado corto y debe durar más.',
          'Los tres 401 son un `403` disfrazado.',
        ],
        [c('Varios refresh simultáneos', 'varios refresh', 'multiples refresh', 'tres refresh', 'simultane', 'concurrente'), c('R0 es de un solo uso', 'r0', 'un solo uso', 'una sola vez'), c('Condición de carrera / bucle', 'carrera', 'bucle', 'race')],
      ),
      S(
        'Single-flight (`refreshInFlight`): el primer `401` renueva con `R0` y los otros dos esperan la misma promesa. Guardar `T1/R1` atómicamente en SecureStore, liberar en `finally`, reintentar máximo 1 vez con `T1`; un segundo `401` cierra sesión y limpia tokens.',
        [
          'Poner un `sleep` aleatorio antes de cada refresh para que no choquen.',
          'Reintentar con `T1` hasta que el servidor responda 200.',
          'Hacer refresh ante `401` y también ante `403` por seguridad.',
        ],
        [c('Single-flight / refreshInFlight', 'single-flight', 'single flight', 'refreshinflight', 'una sola promesa', 'misma promesa'), c('Guardar T1/R1 atómicamente en SecureStore', 'securestore', 'atomic', 't1/r1'), c('Liberar en finally', 'finally', 'liberar'), c('Máximo 1 reintento; segundo 401 → logout', 'segundo 401', 'maximo 1', 'un reintento', 'cierra sesion', 'logout')],
      ),
      S(
        'Prueba determinista con fake de refresh pausado: 3 requests con `T0` → `401` → `refreshCount === 1` con `R0` → liberar `T1/R1` → reintentar con `T1` → forzar un segundo `401` y comprobar logout sin segundo refresh.',
        [
          'Disparar tres peticiones reales y mirar la consola.',
          'Comprobar visualmente que la sesión no se cierra.',
          'Usar `setTimeout` de 2 s y esperar que ya haya terminado.',
        ],
        [c('Fake de refresh pausado', 'fake', 'pausado', 'stub'), c('refreshCount === 1', 'refreshcount', 'una sola vez', 'un solo refresh'), c('Segundo 401 → logout sin segundo refresh', 'segundo 401', 'logout', 'sin segundo refresh')],
      ),
      S(
        'Restricción: manejar el logout concurrente durante un refresh en vuelo para que una respuesta tardía no reescriba tokens.',
        [
          'El single-flight elimina todo riesgo de sesión.',
          'El único riesgo es que el refresh tarde más.',
          'No hay restricciones si se usa SecureStore.',
        ],
        [c('Logout concurrente durante refresh', 'logout concurrente', 'logout durante', 'logout en vuelo'), c('Respuesta tardía no reescribe tokens', 'respuesta tardia', 'tardia', 'no reescrib', 'ignorar')],
      ),
    ],
    patterns: [P('sleep', 'Un `sleep` aleatorio no es coordinación: sigue habiendo carrera.'), P('403', 'Jamás hacer refresh ante un `403`: es falta de permiso, no de autenticación.')],
  },
  {
    id: 'R9',
    kind: 'R',
    title: 'Logout limpio y expiración con reloj controlado',
    where: 'Semana 6 (complementario)',
    topic: 'session',
    gate: 'G3',
    scenario:
      'Tras cerrar sesión, la app conserva tokens en SecureStore, datos sensibles en memoria y un refresh que sigue en curso. Otra persona que abre el teléfono llega a vistas protegidas. (Este reactivo falta en el PDF impreso, que salta de R8 a R10; cubre el cierre natural de la Semana 6.)',
    evidence: `function logout() {
  setUser(null);              // solo la UI
}
// SecureStore aún contiene { T1, R1 }
// refreshInFlight sigue pendiente y reescribirá tokens al volver`,
    steps: [
      S(
        'Tras el logout quedan tokens en SecureStore y datos en memoria/caché: otra persona o una navegación tardía accede a vistas protegidas.',
        [
          'El problema es que el botón de logout está mal ubicado.',
          'Los tokens expiran solos, por lo que no hay problema.',
          'La UI ya no muestra al usuario, así que el logout es correcto.',
        ],
        [c('Quedan tokens/datos tras logout', 'quedan tokens', 'tokens', 'securestore'), c('Acceso a vistas protegidas', 'protegid', 'otro usuario', 'acceso')],
      ),
      S(
        'Al ejecutar logout: borrar tokens de SecureStore, limpiar el estado sensible en memoria, invalidar cualquier refresh en curso y transicionar a «No autenticado».',
        [
          'Ocultar las pantallas protegidas con `display: none`.',
          'Borrar solo el estado de React y dejar SecureStore para el siguiente inicio.',
          'Esperar a que el token expire para limpiar.',
        ],
        [c('Borrar tokens de SecureStore', 'borrar', 'limpiar', 'securestore'), c('Limpiar memoria/estado sensible', 'memoria', 'estado'), c('Invalidar refresh en curso', 'refresh en curso', 'invalidar', 'refresh'), c('Estado No autenticado', 'no autenticado', 'unauthenticated')],
      ),
      S(
        'Prueba determinista: ejecutar logout y comprobar storage vacío, bloqueo de rutas protegidas y ausencia de tokens en logs.',
        [
          'Cerrar sesión manualmente y mirar la pantalla.',
          'Comprobar que el botón de logout responde.',
          'Esperar la expiración real del token.',
        ],
        [c('Storage vacío', 'storage vacio', 'vacio'), c('Rutas protegidas bloqueadas', 'rutas protegidas', 'bloque'), c('Sin tokens en logs', 'logs', 'sin tokens')],
      ),
      S(
        'Restricción: si el dispositivo fue comprometido antes del logout, la revocación debe aplicarse también en el servidor.',
        [
          'El logout local es suficiente en todos los casos.',
          'El riesgo es que el usuario olvide cerrar sesión.',
          'No hay riesgo porque SecureStore está cifrado.',
        ],
        [c('Dispositivo comprometido', 'comprometido'), c('Revocar también en el servidor', 'servidor', 'revoca')],
      ),
    ],
    patterns: [P('display: none', 'Ocultar la UI no borra los tokens: UI protegida ≠ datos protegidos.')],
  },
  {
    id: 'R10',
    kind: 'R',
    title: 'Autorización no es ocultar un botón',
    where: 'Semanas 3, 4 y 6',
    topic: 'session',
    gate: 'G3',
    scenario:
      'El backend didáctico permite cerrar incidencias si el cliente envía el header `X-Actor: coordinador`. La UI del reportante oculta el botón, pero una petición manual con ese header logra cerrar incidencias. No hay identidad verificada en el servidor.',
    evidence: `// backend
if (req.headers['x-actor'] === 'coordinador') closeIncident(id);   // el cliente decide su rol
// cliente (reportante): <Button hidden />
$ curl -X POST /incidents/I-9/close -H "X-Actor: coordinador"
200 OK`,
    steps: [
      S(
        'Falla de autorización en el servidor: `X-Actor` lo controla el cliente (no confiable) y ocultar botones solo afecta la UI, permitiendo elevación de privilegios.',
        [
          'Falta un botón de cerrar visible para el coordinador.',
          'El header debería llamarse `X-Role` para ser más claro.',
          'La UI no oculta bien el botón.',
        ],
        [c('Header controlado por el cliente', 'cliente', 'x-actor', 'no confiable'), c('Ocultar botones solo afecta la UI', 'ocultar', 'ui', 'boton'), c('Elevación de privilegios', 'elevacion', 'privilegios', 'autorizacion')],
      ),
      S(
        'Autenticar cada solicitud en el backend con token/sesión verificable, obtener el rol de una fuente confiable del servidor y exigir el permiso de coordinador, ignorando cualquier header de rol del cliente.',
        [
          'Cifrar el header `X-Actor` con base64.',
          'Validar el rol en el cliente antes de enviar la petición.',
          'Mantener el header pero agregar un campo secreto en la UI.',
        ],
        [c('Autenticar con token/sesión verificable', 'token', 'sesion', 'autentic'), c('Rol desde fuente confiable del servidor', 'servidor', 'fuente confiable', 'rol'), c('Ignorar headers de rol del cliente', 'ignorar', 'header')],
      ),
      S(
        'Threat model: Activo = integridad de incidencias; Frontera = cliente → backend; Control = auth/authz en servidor con denegación por defecto. Prueba negativa: como reportante, enviar `X-Actor: coordinador` y comprobar `HTTP 403` sin cambios (más prueba positiva con coordinador real).',
        [
          'Comprobar que el botón no aparece en la pantalla del reportante.',
          'Probar solo con el coordinador y verificar que puede cerrar.',
          'Esperar que el 401 aparezca al cerrar.',
        ],
        [c('Prueba negativa con X-Actor falso', 'prueba negativa', 'negativa'), c('HTTP 403 sin cambios', '403'), c('Prueba positiva con coordinador real', 'positiva', 'coordinador real'), c('Activo / frontera / control', 'activo', 'frontera', 'control')],
      ),
      S(
        'Limitación: ocultar botones mejora la UX pero nunca sustituye la validación del servidor.',
        [
          'Con ocultar el botón la seguridad queda garantizada.',
          'El riesgo es que los usuarios no encuentren el botón.',
          'No hay limitaciones si el rol se valida en la UI.',
        ],
        [c('Ocultar botones mejora la UX', 'ux'), c('No sustituye la validación del servidor', 'no sustituye', 'servidor', 'nunca')],
      ),
    ],
    patterns: [P('base64', 'Codificar el header no lo hace confiable: el cliente lo sigue controlando.'), P('validar el rol en el cliente', 'La validación en el cliente es solo orientación; el backend decide.')],
  },
];
