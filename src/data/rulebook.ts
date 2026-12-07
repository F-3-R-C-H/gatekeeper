import type { RuleCard } from '../types';

/** Manual del Auditor: consultable en cualquier misión. */
export const RULEBOOK: RuleCard[] = [
  { id: 'four', title: 'Método de los 4 Pasos', lines: [
    '1 · Diagnóstico exacto: qué falla realmente y por qué.',
    '2 · Decisión técnica concreta: el cambio exacto en código, workflow, servidor o nube.',
    '3 · Verificación reproducible sin Internet: stub, fake, reloj controlado, prueba negativa o evidencia en el SHA.',
    '4 · Restricción, trade-off o riesgo residual: lo que tu control NO resuelve.' ] },
  { id: 'gates', title: 'Quality Gates (topes, no descuentos)', lines: [
    'G1 · Sin SHA o sin reproducción → máx. 4.8/8 (automático = 0).',
    'G2 · Sin flujo central → máx. 4.8/8.',
    'G3 · Secreto o dato sensible real expuesto → seguridad = 0 y máx. 4.8/8.',
    'G4 · Sin evidencia individual → AC-05 = 0 y máx. individual 5.6/8.' ] },
  { id: 'layers', title: 'Arquitectura de 4 capas', lines: [
    'UI: renderiza loading / success / empty / error y dispara acciones. Nunca importa HTTP, SQLite ni DTOs.',
    'Aplicación: orquesta casos de uso con inyección de dependencias.',
    'Dominio: puertos y reglas puras (IncidentRepository).',
    'Infraestructura: adaptadores (ApiIncidentRepository, Fake) que traducen DTOs.',
    'Si el código contradice el ADR, el código gana.' ] },
  { id: 'ci', title: 'CI y mínimo privilegio', lines: [
    'Todo check obligatorio termina en exit code 0. Prohibido `|| true` y `continue-on-error: true`.',
    'PR público: `permissions: contents: read`, sin secretos de despliegue.',
    'Amenaza sin control = análisis incompleto; control sin prueba = promesa sin evidencia.' ] },
  { id: 'privacy', title: 'Privacidad y telemetría', lines: [
    'redactForTelemetry: función pura y recursiva, nunca muta el original.',
    'Ocultar con [REDACTED]: authorization, token, email, location, photos, evidence, internalComments.',
    'Conservar: incidentId, correlationId, status, attempt, durationMs.',
    'Aplicarla antes de TODOS los sinks. SecureStore protege disco, no logs.' ] },
  { id: 'contract', title: 'Contrato cloud', lines: [
    'Sobre remoto: id (texto), version (entero ≥ 0), status (texto), payload (objeto o null).',
    'payload: null es válido (contentPending). Cuerpo completo null viola el contrato.',
    'Un HTTP 200 nunca garantiza datos válidos.' ] },
  { id: 'session', title: 'Sesión y autorización', lines: [
    '401 = autenticación (renueva o sale). 403 = sin permiso de rol: nunca refresh.',
    'Single-flight: una promesa refreshInFlight; refreshCount = 1; liberar en finally.',
    'Máximo 1 reintento; un segundo 401 cierra sesión y limpia SecureStore.',
    'El backend decide la autorización; el frontend solo orienta.' ] },
  { id: 'offline', title: 'Offline y 409', lines: [
    'Outbox en SQLite con Idempotency-Key y version base.',
    '409 no se reintenta en bucle: estado conflict visible, no bloquea la cola, nunca sobrescribe en silencio.' ] },
  { id: 'retry', title: 'planRetry', lines: [
    'Solo transitorias: 429, timeout, 500/503. No 200 inválido ni 409.',
    'Retry-After primero; luego backoff exponencial + jitter (1.6 s, 3.2 s…).',
    'Intento 4: detener y pasar a fallback o reconciliación.',
    'POST con timeout: reintentar solo con Idempotency-Key estable y mismo payload.' ] },
  { id: 'ai', title: 'AI-SupEng-E07', lines: [
    'POST /api/analyze: Zod entrada (400), responseSchema + Zod salida (502), ML 503.',
    'Motores: Tradicional (~0 ms, $0, local), Gemini (semántica, cuota 5 req/min), ML local (TF-IDF + Logistic Regression).',
    'human-review.ts: 15 regex; fuerza SECURITY / CRITICAL / requiresHumanReview: true.',
    'Desempate del tradicional: SECURITY > BUG > ACCESS > FEATURE.' ] },
  { id: 'aws-sec', title: 'AWS: seguridad', lines: [
    'AWS = seguridad DE la nube. Cliente = EN la nube: datos, cifrado, IAM, SG, parches del SO.',
    'IAM: Deny explícito siempre gana. Roles = credenciales temporales. Root con MFA y sin access keys.',
    'WAF = Capa 7 (SQLi, XSS). Shield = DDoS. KMS = llaves. CloudTrail = auditoría de API.' ] },
  { id: 'aws-net', title: 'AWS: redes', lines: [
    'Subred = 1 AZ. Pública: 0.0.0.0/0 → IGW. Privada: 0.0.0.0/0 → NAT Gateway (NAT en subred pública).',
    'SG: instancia, stateful, solo Allow. NACL: subred, stateless, Allow y Deny por orden.',
    'CloudFront usa Edge Locations. Route 53 es DNS.' ] },
  { id: 'aws-store', title: 'AWS: cómputo y datos', lines: [
    'EBS: 1 EC2 en la misma AZ; Instance Store es efímero; EFS compartido Multi-AZ; S3 objetos 11 nueves.',
    'Lambda: máx. 15 min. Spot: hasta 90 %, aviso de 2 min. Reservadas: hasta 72 %.',
    'RDS Multi-AZ = HA síncrona; Read Replica = escalar lecturas. Redshift = OLAP. DynamoDB = NoSQL.' ] },
  { id: 'aws-ops', title: 'AWS: pilares y operación', lines: [
    '6 pilares: Excelencia operativa, Seguridad, Fiabilidad, Eficiencia de rendimiento, Optimización de costos, Sostenibilidad.',
    'Trusted Advisor: Rendimiento, Costos, Seguridad, Tolerancia a errores, Límites.',
    'ALB (Capa 7) + ASG (min/deseado/máx) + alarma CloudWatch. CloudFormation = IaC.' ] },
];
