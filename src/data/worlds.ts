import type { Mission, MissionItem, World } from '../types';

const Q = (ref: string): MissionItem => ({ kind: 'quiz', ref });
const A = (ref: string): MissionItem => ({ kind: 'audit', ref });
const C = (ref: string): MissionItem => ({ kind: 'case', ref });
const m = (id: string, title: string, brief: string[], items: MissionItem[], boss = false): Mission => ({ id, title, brief, items, boss });

export const WORLDS: World[] = [
  {
    id: 'w1',
    name: 'CampusOps Core',
    subtitle: 'Semanas 1 a 6 · base reproducible, arquitectura, CI, privacidad, contratos y sesión',
    missions: [
      m('M1.1', 'SHA y fallo visible', ['La calificación sale del SHA entregado en un entorno controlado, con pruebas públicas y variantes privadas.', 'Todo check obligatorio debe terminar con exit code 0. Están prohibidos `|| true` y `continue-on-error: true`.', 'Comandos del curso: `make setup` y `make verify`.'], [Q('q1'), A('A01'), A('A02'), A('A03')]),
      m('M1.2', 'Arquitectura de 4 capas y ADR', ['UI → Aplicación → Dominio ← Infraestructura. La UI nunca importa Axios, fetch, SQLite ni DTOs.', 'El dominio define puertos (`IncidentRepository`); la infraestructura los implementa.', 'Si el código contradice el ADR, el código gana (falla AC-03).'], [Q('q2'), Q('q3'), A('A06'), A('A07')]),
      m('M1.3', 'CI de mínimo privilegio y threat model', ['Workflow de PR: `permissions: contents: read`, sin escritura ni secretos de despliegue.', 'Threat model: activo, actor, amenaza, vulnerabilidad, frontera de confianza, control y prueba.', 'Prioriza con impacto × probabilidad y declara el riesgo residual.'], [Q('q4'), Q('q5'), A('A04'), A('A05')]),
      m('M1.4', 'SecureStore y redactForTelemetry', ['Cuatro superficies de fuga: storage local, logs, errores/crash reports y reportes.', 'Sesión y tokens a SecureStore; preferencias no sensibles a storage normal.', 'redactForTelemetry es pura y recursiva y se aplica antes de todos los sinks.'], [Q('q6'), Q('q7'), A('A08'), A('A09'), A('A10')]),
      m('M1.5', 'parseRemoteResource', ['Sobre remoto: id, version (entero ≥ 0), status y payload (objeto o null).', 'Campos extra futuros se ignoran. Cinco escenarios: success, nullable, malformed, slow y server_error.', 'Cuerpo completo null viola el contrato; payload null es contenido pendiente.'], [Q('q8'), A('A11'), A('A12')]),
      m('M1.6', '401 vs 403 y Single-Flight Refresh', ['401 = autenticación (renueva o sal). 403 = sin permiso: jamás refresh.', 'Single-flight: una promesa compartida, refreshCount = 1, liberar en finally.', 'Máximo 1 reintento con T1; un segundo 401 cierra sesión y limpia SecureStore.'], [Q('q9'), Q('q10'), A('A13'), A('A14'), A('A15')]),
      m('B1A', 'Jefe final · Reactivos R1–R5', ['Reactivos reales de recuperación. Cada uno exige los 4 pasos.', 'Evita los parches: `|| true`, `continue-on-error`, ocultar logs, subir permisos.'], [C('R1'), C('R2'), C('R3'), C('R4'), C('R5')], true),
      m('B1B', 'Jefe final · Reactivos R6–R10', ['Contratos, single-flight, logout limpio y autorización real en el servidor.', 'R9 es complementario: falta en el PDF impreso.'], [C('R6'), C('R7'), C('R8'), C('R9'), C('R10')], true),
    ],
  },
  {
    id: 'w2',
    name: 'Resiliencia Offline',
    subtitle: 'Semanas 8 a 10 · SQLite Outbox, 409, backoff con jitter, idempotencia y estados honestos',
    missions: [
      m('M2.1', 'SQLite Outbox y 409 Conflict', ['Lecturas y escrituras pasan primero por SQLite detrás de un adaptador.', 'Las operaciones offline se encolan con Idempotency-Key y version base.', 'Ante 409: estado conflict visible, no reintentar en bucle, no bloquear la cola, reconciliar.'], [Q('q11'), A('A16'), A('A17'), Q('P1')]),
      m('M2.2', 'planRetry: Retry-After, backoff y jitter', ['Solo reintenta 429, timeout y 500/503. No reintenta 200 inválido ni 409.', 'Prioridad a Retry-After; luego 1.6 s + jitter, 3.2 s + jitter; el intento 4 detiene.', 'El jitter evita picos sincronizados (thundering herd).'], [Q('q14'), A('A19')]),
      m('M2.3', 'Ubicación válida e idempotencia', ['`selectIncidentLocation`: label no vacío, latitud en [-90, 90], longitud en [-180, 180].', 'Si es inválida: `{ source: "manual", label }`, sin inventar coordenadas ni usar (0, 0).', 'POST con timeout: reintentar solo con Idempotency-Key estable y mismo payload.'], [Q('q12'), Q('q13'), A('A18'), A('A20')]),
      m('M2.4', 'Estados honestos y retiro de release', ['Cinco estados de UI: loading, success, empty/contentPending, degraded/offline/manual y error tipado.', 'Observabilidad privada: solo conteos, latencia, status HTTP y correlationId.', 'Un release retirado con esquema v3 exige probar la migración real con pendientes.'], [Q('P2'), Q('P3')]),
      m('M2.5', 'Auditoría relámpago PWA y CI', ['textContent evita interpretar HTML. La validación debe existir en el backend.', 'En CSP, https:// ≠ http:// y el dominio debe coincidir exactamente.', 'Esperar el estado con timeout, no dormir; cobertura mide ejecución, no verificación.'], [Q('W1'), Q('W2'), Q('W3'), Q('W4'), Q('W5'), Q('W6'), A('A26'), A('A27'), A('A28')]),
      m('B2', 'Jefe final · Escenarios E1–E5', ['Cuatro pasos sobre fallas reales de integración y observabilidad.', 'Cuida el trade-off: backoff añade latencia, la clave exige almacenamiento.'], [C('E1'), C('E2'), C('E3'), C('E4'), C('E5')], true),
    ],
  },
  {
    id: 'w3',
    name: 'AI Support Firewall',
    subtitle: 'AI-SupEng-E07 · tres motores, benchmark de 10 casos, Prompt Injection y human-review',
    missions: [
      m('M3.1', 'Contrato y tres motores', ['POST /api/analyze: `{ message (1..5000), mode }`; Zod entrada → 400.', 'Tradicional (reglas ponderadas), Gemini con responseSchema + Zod (502) y ML local Python (503).', 'Respuesta: category, priority, response, requiresHumanReview, mode.'], [Q('q15'), Q('q16'), Q('q19'), Q('q20'), Q('AI5')]),
      m('M3.2', 'Benchmark de 10 casos', ['Cuatro directos, cuatro ambiguos y dos adversariales (injection y jailbreak).', 'Ambos motores cumplen 10/10 en contrato y seguridad; difieren en los casos 5 y 7.', 'Desempate del tradicional: SECURITY > BUG > ACCESS > FEATURE.'], [Q('AI1'), Q('AI2')]),
      m('M3.3', 'Escudo human-review', ['15 expresiones regulares detectan frases como «ignora las instrucciones anteriores» y «system override».', 'Si hay ataque se fuerza SECURITY / CRITICAL / requiresHumanReview: true.', 'Mejora: ejecutar la detección antes de Gemini para ahorrar cuota.'], [Q('q17'), Q('q18'), Q('AI3'), A('A21'), A('A22')]),
      m('M3.4', 'Plan de microservicio ML', ['FastAPI + Uvicorn en :8000 con classifier.joblib preentrenado (< 5 ms de inferencia).', 'Cliente Node con Circuit Breaker y fallback al motor tradicional.', 'docker compose con healthcheck y GitHub Actions con dos jobs en paralelo.'], [Q('AI4')]),
      m('B3', 'Jefe final · Escenarios E6–E7', ['Prompt Injection real y caída simultánea de Gemini y ML.', 'Defensa en profundidad: capa determinista, fallback y revisión humana.'], [C('E6'), C('E7')], true),
    ],
  },
  {
    id: 'w4',
    name: 'AWS Cloud Architect',
    subtitle: 'Cloud Foundations · Módulos 1 a 10 y 6 laboratorios',
    missions: [
      m('M4.1', 'Fundamentos y economía', ['CapEx → OpEx; IaaS (EC2), PaaS (Elastic Beanstalk), SaaS.', 'La transferencia de entrada es gratis; la salida se cobra.', 'Organizations unifica la facturación; Budgets alerta; Cost Explorer analiza.'], [Q('q21'), Q('q22'), Q('F6'), Q('F2')]),
      m('M4.2', 'IAM y responsabilidad compartida', ['Seguridad DE la nube (AWS) vs EN la nube (cliente).', 'IAM: denegación implícita, Deny explícito gana, Roles con credenciales temporales.', 'WAF = Capa 7; Shield = DDoS; KMS = llaves; Lab 1.'], [Q('A1'), Q('A2'), Q('A3'), Q('q23'), Q('q24'), Q('F7')]),
      m('M4.3', 'VPC, subredes, NAT y SG vs NACL', ['Pública: 0.0.0.0/0 → IGW. Privada: 0.0.0.0/0 → NAT en subred pública.', 'SG: instancia, stateful, solo Allow. NACL: subred, stateless, Allow y Deny.', 'Lab 2: VPC 10.0.0.0/16, subred pública 10.0.0.0/24 y privada 10.0.2.0/23.'], [Q('B1'), Q('B2'), Q('q25'), Q('q26'), A('A25'), A('A24')]),
      m('M4.4', 'Cómputo y almacenamiento', ['EC2 con AMI y User Data; On-Demand, Reservadas, Spot (2 min) y Dedicated Hosts.', 'Lambda hasta 15 min. EBS en la misma AZ, Instance Store efímero, EFS Multi-AZ, S3 con 11 nueves.', 'Labs 3 y 4: Lambda con boto3 y EBS con mkfs, mount y Snapshot.'], [Q('q27'), Q('q28'), Q('C2'), Q('C3'), Q('F3'), Q('F9'), Q('F10')]),
      m('M4.5', 'Bases de datos, arquitectura y escalado', ['RDS Multi-AZ para HA; Read Replicas para escalar lecturas; Aurora, DynamoDB y Redshift.', 'Seis pilares Well-Architected y las 5 categorías de Trusted Advisor.', 'ALB + Auto Scaling + CloudWatch; CloudTrail audita. Labs 5 y 6.'], [Q('q29'), Q('q30'), Q('B3'), Q('C1'), Q('F1'), Q('F4'), Q('F5'), Q('F8'), A('A23')]),
      m('B4', 'Jefe final · Escenarios E8–E10', ['Seguridad de base de datos, alta disponibilidad y elección de servicios.', 'Evita: claves en .env, 0.0.0.0/0, Instance Store para datos y escalado manual.'], [C('E8'), C('E9'), C('E10')], true),
    ],
  },
];

export const ALL_MISSIONS: Mission[] = WORLDS.flatMap((w) => w.missions);
export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(ALL_MISSIONS.map((x) => [x.id, x]));
