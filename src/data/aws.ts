export interface Slot {
  id: string;
  label: string;
  hint?: string;
}
export interface Chip {
  id: string;
  label: string;
  /** Slot correcto; null = distractor que NO debe colocarse. */
  slot: string | null;
  /** Razón cuando es distractor o está mal colocado. */
  why: string;
}
export interface Challenge {
  id: string;
  lab: string;
  title: string;
  goal: string;
  slots: Slot[];
  chips: Chip[];
}

export const AWS_CHALLENGES: Challenge[] = [
  { id: 'c1', lab: 'Lab 1 · IAM', title: 'Permisos mínimos y roles', goal: 'Ubica cada control de IAM donde corresponde. Un distractor es un parche prohibido.',
    slots: [{ id: 'grp', label: 'Grupo EC2-Support' }, { id: 'role', label: 'EC2 que lee S3' }, { id: 'root', label: 'Root User' }, { id: 'eval', label: 'Evaluación de políticas' }],
    chips: [
      { id: 'a', label: 'ReadOnlyAccess: lista EC2 pero no puede detenerla', slot: 'grp', why: 'Los permisos se asignan a grupos con privilegio mínimo.' },
      { id: 'b', label: 'IAM Role con credenciales temporales', slot: 'role', why: 'Una EC2 usa un Role, no claves fijas.' },
      { id: 'c', label: 'MFA activado y sin access keys', slot: 'root', why: 'El root se protege con MFA y no se usa a diario.' },
      { id: 'd', label: 'Deny explícito gana sobre cualquier Allow', slot: 'eval', why: 'Todo está denegado por defecto y un Deny explícito siempre prevalece.' },
      { id: 'e', label: 'Access Keys guardadas en .env', slot: null, why: 'Guardar claves en el código o en un .env es el parche prohibido: usa un IAM Role.' },
    ] },
  { id: 'c2', lab: 'Lab 2 · VPC', title: 'VPC con servidor web', goal: 'Arma la VPC 10.0.0.0/16: subred pública, subred privada y sus rutas.',
    slots: [{ id: 'pub', label: 'Subred pública 10.0.0.0/24' }, { id: 'priv', label: 'Subred privada 10.0.2.0/23' }, { id: 'rpub', label: 'Ruta de la subred pública' }, { id: 'rpriv', label: 'Ruta de la subred privada' }],
    chips: [
      { id: 'a', label: 'EC2 web (WebSecurityGroup, puerto 80)', slot: 'pub', why: 'El servidor web expuesto va en la subred pública.' },
      { id: 'b', label: 'NAT Gateway con Elastic IP', slot: 'pub', why: 'El NAT Gateway vive en una subred pública.' },
      { id: 'c', label: 'Instancias de aplicación sin entradas desde Internet', slot: 'priv', why: 'Lo que no debe recibir tráfico entrante va en la subred privada.' },
      { id: 'd', label: '0.0.0.0/0 → Internet Gateway', slot: 'rpub', why: 'Esa ruta es lo que hace pública a una subred.' },
      { id: 'e', label: '0.0.0.0/0 → NAT Gateway', slot: 'rpriv', why: 'La subred privada sale a Internet por el NAT.' },
      { id: 'f', label: 'Internet Gateway adjunto a la subred privada', slot: null, why: 'Un IGW en la privada la haría pública: viola la restricción.' },
    ] },
  { id: 'c3', lab: 'Lab 3 · Cómputo', title: 'EC2, Lambda y Beanstalk', goal: 'Asigna cada acción al servicio de cómputo correcto.',
    slots: [{ id: 'ec2', label: 'Amazon EC2 (IaaS)' }, { id: 'lam', label: 'AWS Lambda' }, { id: 'eb', label: 'Elastic Beanstalk (PaaS)' }, { id: 'evt', label: 'Amazon EventBridge' }],
    chips: [
      { id: 'a', label: 'Detener la instancia para pasar de t3.micro a t3.small', slot: 'ec2', why: 'Redimensionar una EC2 exige detenerla.' },
      { id: 'b', label: 'Función Python con boto3 y ec2.stop_instances + IAM Role', slot: 'lam', why: 'Código por eventos con un Role de permiso mínimo.' },
      { id: 'c', label: 'Subir un .zip o .war y dejar que AWS aprovisione', slot: 'eb', why: 'PaaS: subes el código y AWS administra la infraestructura.' },
      { id: 'd', label: 'Regla programada que invoca la función', slot: 'evt', why: 'EventBridge programa eventos y reglas.' },
      { id: 'e', label: 'Proceso de 40 minutos dentro de Lambda', slot: null, why: 'Lambda tiene un límite de 15 minutos por ejecución.' },
    ] },
  { id: 'c4', lab: 'Lab 4 · EBS', title: 'Volumen EBS y Snapshot', goal: 'Ordena el flujo del laboratorio colocando cada paso.',
    slots: [{ id: 's1', label: 'Paso 1 · Crear' }, { id: 's2', label: 'Paso 2 · Adjuntar' }, { id: 's3', label: 'Paso 3 · Formatear y montar' }, { id: 's4', label: 'Paso 4 · Respaldar' }],
    chips: [
      { id: 'a', label: 'Volumen EBS en la misma AZ que la EC2', slot: 's1', why: 'EBS solo se adjunta a una EC2 de su misma AZ.' },
      { id: 'b', label: 'Attach, SSH como ec2-user y lsblk', slot: 's2', why: 'Se adjunta y se verifica el dispositivo.' },
      { id: 'c', label: 'sudo mkfs -t ext3 /dev/sdf; mount en /mnt/data-store', slot: 's3', why: 'Se crea el sistema de archivos y se monta.' },
      { id: 'd', label: 'Snapshot (en S3) y restauración en un volumen nuevo', slot: 's4', why: 'Los snapshots son incrementales y viven en S3.' },
      { id: 'e', label: 'Crear el volumen en otra AZ', slot: null, why: 'Un volumen en otra AZ no se puede adjuntar.' },
    ] },
  { id: 'c5', lab: 'Lab 5 · RDS', title: 'RDS Multi-AZ en dos capas', goal: 'Protege la base de datos y habilita el failover.',
    slots: [{ id: 'sg', label: 'DB-Security-Group' }, { id: 'sub', label: 'DB Subnet Group' }, { id: 'rds', label: 'RDS Multi-AZ' }, { id: 'web', label: 'Capa web' }],
    chips: [
      { id: 'a', label: 'Puerto 3306 con origen = ID del SG web (sg-...)', slot: 'sg', why: 'El origen es el SG de la capa web, no Internet.' },
      { id: 'b', label: 'Dos o más subredes privadas en AZ distintas', slot: 'sub', why: 'El grupo exige subredes privadas en varias AZ.' },
      { id: 'c', label: 'Primaria + standby síncrona con failover automático', slot: 'rds', why: 'Multi-AZ da alta disponibilidad.' },
      { id: 'd', label: 'EC2 web en subred pública', slot: 'web', why: 'La capa web atiende y se conecta por el endpoint DNS.' },
      { id: 'e', label: 'Puerto 3306 abierto a 0.0.0.0/0', slot: null, why: 'Exponer la base de datos a Internet es el parche prohibido.' },
      { id: 'f', label: 'Read Replica en la misma AZ como plan de failover', slot: null, why: 'Las Read Replicas escalan lecturas; el failover es Multi-AZ.' },
    ] },
  { id: 'c6', lab: 'Lab 6 · ALB + ASG', title: 'Balanceo y escalado automático', goal: 'Construye la arquitectura que absorbe picos sin sobredimensionar.',
    slots: [{ id: 'pub', label: 'Subredes públicas (2+ AZ)' }, { id: 'priv', label: 'Subredes privadas multi-AZ' }, { id: 'pol', label: 'Política de escalado' }, { id: 'base', label: 'Plantilla de instancias' }],
    chips: [
      { id: 'a', label: 'Application Load Balancer + Target Group con health check /', slot: 'pub', why: 'El ALB recibe tráfico desde subredes públicas.' },
      { id: 'b', label: 'Auto Scaling Group con Launch Template', slot: 'priv', why: 'Las instancias escalan en subredes privadas multi-AZ.' },
      { id: 'c', label: 'Seguimiento de objetivo: CPUUtilization 60 %', slot: 'pol', why: 'CloudWatch dispara el escalado.' },
      { id: 'd', label: 'AMI con el servidor web ya configurado', slot: 'base', why: 'La AMI es la base del Launch Template.' },
      { id: 'e', label: 'Escalar manualmente antes de cada venta', slot: null, why: 'No sirve para picos impredecibles.' },
    ] },
  { id: 'c7', lab: 'Ronda rápida', title: 'Security Group vs NACL', goal: 'Clasifica cada propiedad.',
    slots: [{ id: 'sg', label: 'Security Group' }, { id: 'nacl', label: 'Network ACL' }],
    chips: [
      { id: 'a', label: 'Stateful', slot: 'sg', why: 'Permite automáticamente la respuesta.' },
      { id: 'b', label: 'Solo reglas Allow', slot: 'sg', why: 'Los SG no tienen Deny.' },
      { id: 'c', label: 'Nivel de instancia (ENI)', slot: 'sg', why: 'El SG protege la instancia.' },
      { id: 'd', label: 'Stateless: entrada y salida explícitas', slot: 'nacl', why: 'La NACL no recuerda conexiones.' },
      { id: 'e', label: 'Allow y Deny por orden numérico', slot: 'nacl', why: 'Se aplica la primera regla que coincide.' },
      { id: 'f', label: 'Nivel de subred', slot: 'nacl', why: 'La NACL protege la subred.' },
    ] },
  { id: 'c8', lab: 'Ronda rápida', title: 'EBS, EFS, S3 e Instance Store', goal: 'Elige el almacenamiento correcto para cada requisito.',
    slots: [{ id: 'ebs', label: 'Amazon EBS' }, { id: 'efs', label: 'Amazon EFS' }, { id: 's3', label: 'Amazon S3' }, { id: 'is', label: 'Instance Store' }],
    chips: [
      { id: 'a', label: 'Bloques persistentes para una EC2 en la misma AZ', slot: 'ebs', why: 'EBS es de una sola EC2 y una sola AZ.' },
      { id: 'b', label: 'NFS compartido por varias EC2 Linux en varias AZ', slot: 'efs', why: 'EFS es compartido y Multi-AZ.' },
      { id: 'c', label: 'Objetos con 11 nueves de durabilidad', slot: 's3', why: 'S3 replica en múltiples AZ.' },
      { id: 'd', label: 'Muy rápido pero se pierde al detener la instancia', slot: 'is', why: 'Es efímero.' },
    ] },
  { id: 'c9', lab: 'Ronda rápida', title: 'Multi-AZ vs Read Replica', goal: 'Distingue alta disponibilidad de escalado de lecturas.',
    slots: [{ id: 'maz', label: 'RDS Multi-AZ' }, { id: 'rr', label: 'Read Replica' }],
    chips: [
      { id: 'a', label: 'Réplica síncrona', slot: 'maz', why: 'Multi-AZ replica de forma síncrona.' },
      { id: 'b', label: 'Failover automático ante caída de AZ', slot: 'maz', why: 'Es alta disponibilidad.' },
      { id: 'c', label: 'Replicación asíncrona', slot: 'rr', why: 'Las réplicas de lectura son asíncronas.' },
      { id: 'd', label: 'Descarga reportes pesados (SELECT)', slot: 'rr', why: 'Escala lecturas.' },
    ] },
];

export interface Verdict {
  correct: number;
  total: number;
  wrong: { chip: Chip; placedIn: string | null }[];
  unplaced: Chip[];
  pass: boolean;
}

/** placement: chipId -> slotId | null (null = en la bandeja). */
export function validateChallenge(ch: Challenge, placement: Record<string, string | null>): Verdict {
  const wrong: Verdict['wrong'] = [];
  const unplaced: Chip[] = [];
  let correct = 0;
  for (const chip of ch.chips) {
    const placed = placement[chip.id] ?? null;
    if (chip.slot === null) {
      if (placed === null) correct += 1;
      else wrong.push({ chip, placedIn: placed });
    } else if (placed === null) {
      unplaced.push(chip);
    } else if (placed === chip.slot) {
      correct += 1;
    } else {
      wrong.push({ chip, placedIn: placed });
    }
  }
  return { correct, total: ch.chips.length, wrong, unplaced, pass: correct === ch.chips.length };
}
