'use strict';

const DEFAULT_SESIONES_ASISTENCIA = 16;
const MAX_SESIONES_ASISTENCIA = 32;
const BULLET_VACIO = '○';
const BULLET_ASISTIO = '●';
const MARCA_AUSENTE = '✕';

const ESTADOS_CICLO_ASIST = ['', '1'];

const MESES_NOMBRE_ASIST = {
  '01': 'ENERO', '02': 'FEBRERO', '03': 'MARZO', '04': 'ABRIL',
  '05': 'MAYO', '06': 'JUNIO', '07': 'JULIO', '08': 'AGOSTO',
  '09': 'SEPTIEMBRE', '10': 'OCTUBRE', '11': 'NOVIEMBRE', '12': 'DICIEMBRE',
};

const DIAS_CORTO_ASIST = {
  0: 'Dom', 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb',
};

const DIAS_LARGO_ASIST = {
  0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles',
  4: 'Jueves', 5: 'Viernes', 6: 'Sábado',
};

function sanitizarCantidadSesiones(raw) {
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return DEFAULT_SESIONES_ASISTENCIA;
  if (n > MAX_SESIONES_ASISTENCIA) return MAX_SESIONES_ASISTENCIA;
  return n;
}

function formatearNombreProfesor(raw) {
  const limpio = String(raw ?? '').trim().replace(/\s+/g, ' ');
  if (!limpio) return '';

  if (limpio.includes(',')) {
    const [apeRaw, nomRaw = ''] = limpio.split(',');
    const apellido = apeRaw.trim();
    const iniciales = nomRaw
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => `${p.replace(/\.+$/, '').charAt(0).toUpperCase()}.`)
      .join(' ');
    return iniciales ? `${apellido}, ${iniciales}` : apellido;
  }

  const partes = limpio.split(' ').filter(Boolean);
  if (partes.length === 1) return partes[0];

  const apellido = partes[partes.length - 1];
  const nombres = partes.slice(0, -1);
  const iniciales = nombres
    .map((p) => `${p.replace(/\.+$/, '').charAt(0).toUpperCase()}.`)
    .join(' ');

  return `${apellido}, ${iniciales}`;
}

function parseFechaLocalAsist(isoDateStr) {
  const parts = String(isoDateStr || '').split('-').map(Number);
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  const hoy = new Date();
  return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
}

function generarFechasAsistencia(startDateStr, secondWeekdayRaw = '', totalSessionsRaw = DEFAULT_SESIONES_ASISTENCIA) {
  const totalSessions = sanitizarCantidadSesiones(totalSessionsRaw);
  const baseDate = parseFechaLocalAsist(startDateStr);
  const firstDay = baseDate.getDay();
  const hasSecond = secondWeekdayRaw !== '' && secondWeekdayRaw !== null && secondWeekdayRaw !== undefined;
  const secondDay = hasSecond ? Number(secondWeekdayRaw) : null;

  const allowedDays = new Set([firstDay]);
  if (hasSecond && Number.isInteger(secondDay) && secondDay >= 0 && secondDay <= 6) {
    allowedDays.add(secondDay);
  }

  const sesiones = [];
  const cursor = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());

  while (sesiones.length < totalSessions) {
    if (allowedDays.has(cursor.getDay())) {
      const idx = sesiones.length;
      const diaNum = String(cursor.getDate()).padStart(2, '0');
      const mesNum = String(cursor.getMonth() + 1).padStart(2, '0');
      const anioNum = String(cursor.getFullYear());

      sesiones.push({
        id: `ses_${idx + 1}`,
        numero: idx + 1,
        diaNum,
        mesNum,
        anioNum,
        mesNombre: MESES_NOMBRE_ASIST[mesNum] || mesNum,
        diaCorto: DIAS_CORTO_ASIST[cursor.getDay()],
        diaLargo: DIAS_LARGO_ASIST[cursor.getDay()],
        fechaDDMM: `${diaNum}/${mesNum}`,
        fechaCompleta: `${diaNum}/${mesNum}/${anioNum}`,
        etiqueta: `${DIAS_CORTO_ASIST[cursor.getDay()]} ${diaNum}/${mesNum}`,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return sesiones;
}

function normalizarMarcaAsistencia(raw) {
  if (raw === null || raw === undefined) return '';
  const s = String(raw).trim().toUpperCase();
  if (!s || s === '○' || s === 'NAN' || s === '-') return '';
  if (['1', '1.0', '●', 'P', '✓', '✔', 'PRESENTE', 'ASISTIO', 'ASISTIÓ'].includes(s)) return '1';
  return '';
}

function limpiarCedulaAsist(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/\.0$/, '')
    .replace(/^[VvEeJj][-\s]*/g, '')
    .trim();
}

const asistenciaState = {
  courseName: 'Materia - Sección XX',
  professorName: 'Nombre Apellido',
  totalSessions: DEFAULT_SESIONES_ASISTENCIA,
  startDate: '2026-04-06',
  secondWeekday: '',
  sessions: generarFechasAsistencia('2026-04-06', '', DEFAULT_SESIONES_ASISTENCIA),
  students: [
    { id: 'a1', cedula: '28123456', name: 'María González', marks: {} },
    { id: 'a2', cedula: '27987654', name: 'José Rodríguez', marks: {} },
    { id: 'a3', cedula: '28555111', name: 'Ana Martínez', marks: {} },
    { id: 'a4', cedula: '29222333', name: 'Carlos Pérez', marks: {} },
  ],
};