'use strict';

const $a = (id) => document.getElementById(id);

function escapeHtmlAsist(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function columnaExcelLetra(colIndex1Based) {
  let n = colIndex1Based;
  let letra = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letra = String.fromCharCode(65 + rem) + letra;
    n = Math.floor((n - 1) / 26);
  }
  return letra;
}

function showAsistToast(msg, isError = false) {
  const toast = $a('toast');
  if (!toast) return;
  $a('toast-message').textContent = msg;
  $a('toast-icon').textContent = isError ? '⚠' : '✔';
  $a('toast-icon').className = isError ? 'text-amber-400' : 'text-emerald-400';
  toast.classList.remove('translate-y-20', 'opacity-0', 'pointer-events-none');
  clearTimeout(showAsistToast._t);
  showAsistToast._t = setTimeout(() => {
    toast.classList.add('translate-y-20', 'opacity-0', 'pointer-events-none');
  }, 3000);
}

function aplicarTemaAsistencia(isDark) {
  document.documentElement.classList.toggle('dark', isDark);
  if (document.body) {
    document.body.classList.toggle('dark', isDark);
  }
  try {
    localStorage.setItem('asistencias_theme', isDark ? 'dark' : 'light');
  } catch (_) {}
  const label = $a('asist-theme-label');
  if (label) label.textContent = isDark ? 'Modo Claro' : 'Modo Oscuro';
}

function toggleAsistenciaTheme() {
  const nextIsDark = !document.documentElement.classList.contains('dark');
  aplicarTemaAsistencia(nextIsDark);
}

function actualizarMetaAsistencia() {
  asistenciaState.courseName = $a('asist-course-name').value;
  $a('asist-sheet-title').textContent = asistenciaState.courseName || 'Control de Asistencias';

  const profInput = $a('asist-professor-name');
  if (profInput) {
    asistenciaState.professorName = profInput.value;
    const formateado = formatearNombreProfesor(asistenciaState.professorName);
    const preview = $a('asist-prof-preview');
    if (preview) preview.textContent = formateado || '---';
  }
}

function regenerarCalendarioAsistencia() {
  const fechaInput = $a('asist-start-date').value;
  const segundoDia = $a('asist-second-day').value;
  const sesionesInput = $a('asist-total-sessions');

  let numSesiones = DEFAULT_SESIONES_ASISTENCIA;
  if (sesionesInput) {
    const rawVal = parseInt(sesionesInput.value, 10);
    if (rawVal > MAX_SESIONES_ASISTENCIA) {
      showAsistToast(`El máximo permitido es de ${MAX_SESIONES_ASISTENCIA} sesiones`, true);
    }
    numSesiones = sanitizarCantidadSesiones(rawVal);
    sesionesInput.value = numSesiones;
  }

  if (fechaInput) asistenciaState.startDate = fechaInput;
  asistenciaState.secondWeekday = segundoDia;
  asistenciaState.totalSessions = numSesiones;
  asistenciaState.sessions = generarFechasAsistencia(
    asistenciaState.startDate,
    asistenciaState.secondWeekday,
    asistenciaState.totalSessions
  );

  const badge = $a('asist-sessions-badge');
  if (badge) {
    badge.textContent = `${numSesiones} ${numSesiones === 1 ? 'sesión calculada' : 'sesiones calculadas'}`;
  }

  renderTablaAsistencia();
  showAsistToast(`${numSesiones} ${numSesiones === 1 ? 'fecha' : 'fechas'} de asistencia recalculadas`);
}

function ciclarMarcaAsistencia(studentIdx, sessionId) {
  const student = asistenciaState.students[studentIdx];
  if (!student) return;
  const actual = normalizarMarcaAsistencia(student.marks[sessionId]);
  const pos = ESTADOS_CICLO_ASIST.indexOf(actual);
  const siguiente = ESTADOS_CICLO_ASIST[(pos + 1) % ESTADOS_CICLO_ASIST.length];

  if (siguiente === '') delete student.marks[sessionId];
  else student.marks[sessionId] = siguiente;

  renderTablaAsistencia();
}

function agregarEstudianteAsistencia() {
  const n = asistenciaState.students.length + 1;
  asistenciaState.students.push({
    id: `a_${Date.now()}`,
    cedula: '',
    name: `Estudiante ${n}`,
    marks: {},
  });
  renderTablaAsistencia();
  showAsistToast('Estudiante agregado');
}

function limpiarRegistrosAsistencia() {
  asistenciaState.students.forEach((st) => {
    st.marks = {};
  });
  renderTablaAsistencia();
  showAsistToast('Asistencias vaciadas · Bullets vacíos (○)');
}

function agruparSesionesPorMes(sesiones) {
  const grupos = [];
  sesiones.forEach((ses) => {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.mesNum === ses.mesNum && ultimo.anioNum === ses.anioNum) {
      ultimo.sesiones.push(ses);
    } else {
      grupos.push({
        mesNum: ses.mesNum,
        anioNum: ses.anioNum,
        label: ses.mesNombre,
        sesiones: [ses],
      });
    }
  });
  return grupos;
}

function calcularEstadisticasAsistencia() {
  const totalInscritos = asistenciaState.students.length;
  const conteosPorSesion = {};
  const sumasValidas = [];

  asistenciaState.sessions.forEach((ses) => {
    let presentes = 0;
    let marcados = 0;
    asistenciaState.students.forEach((st) => {
      const m = normalizarMarcaAsistencia(st.marks[ses.id]);
      if (m !== '') marcados++;
      if (m === '1') presentes++;
    });

    if (marcados > 0) {
      conteosPorSesion[ses.id] = presentes;
      sumasValidas.push(presentes);
    } else {
      conteosPorSesion[ses.id] = null;
    }
  });

  if (!sumasValidas.length || totalInscritos === 0) {
    return {
      totalInscritos,
      conteosPorSesion,
      tieneDatos: false,
      promedioAsistentes: 0,
      porcentaje: 0,
      porcentajeTexto: '',
      clasificacion: '',
    };
  }

  const promedioAsistentes = Math.round(sumasValidas.reduce((a, b) => a + b, 0) / sumasValidas.length);
  const porcentaje = (promedioAsistentes / totalInscritos) * 100;
  const porcentajeTexto = Number.isInteger(porcentaje) ? `${porcentaje}%` : `${porcentaje.toFixed(1)}%`;

  let clasificacion = '(Bajo)';
  if (porcentaje >= 65) clasificacion = '(Bueno)';
  else if (porcentaje >= 50) clasificacion = '(Aceptable)';

  return {
    totalInscritos,
    conteosPorSesion,
    tieneDatos: true,
    promedioAsistentes,
    porcentaje,
    porcentajeTexto,
    clasificacion,
  };
}

function renderTablaAsistencia() {
  const thead = $a('asist-thead');
  const tbody = $a('asist-tbody');
  const tfoot = $a('asist-tfoot');
  if (!thead || !tbody || !tfoot) return;

  const sesiones = asistenciaState.sessions;
  const gruposMes = agruparSesionesPorMes(sesiones);
  const stats = calcularEstadisticasAsistencia();

  const primera = sesiones[0];
  const ultima = sesiones[sesiones.length - 1];
  if (primera && ultima) {
    $a('asist-rango-fechas').textContent = `${primera.fechaCompleta} → ${ultima.fechaCompleta} (${sesiones.length} ${sesiones.length === 1 ? 'sesión' : 'sesiones'})`;
  }

  thead.innerHTML = `
    <tr class="bg-slate-900 text-slate-200 text-[11px] font-bold tracking-wider border-b border-slate-700">
      <th rowspan="2" class="py-2 px-2 text-center w-11 border-r border-slate-700">N°</th>
      <th rowspan="2" class="py-2 px-3 text-left min-w-[115px] border-r border-slate-700">Cédula</th>
      <th rowspan="2" class="py-2 px-3 text-left min-w-[180px] border-r border-slate-700">Estudiante</th>
      ${gruposMes.map((g) => `
        <th colspan="${g.sesiones.length}" class="py-1.5 px-2 text-center border-r border-slate-700 bg-slate-800/90 text-emerald-300">
          ${escapeHtmlAsist(g.label)}
        </th>
      `).join('')}
    </tr>
    <tr class="bg-slate-800 text-white text-xs border-b border-slate-700">
      ${sesiones.map((ses) => `
        <th class="py-1.5 px-1 text-center min-w-[54px] border-r border-slate-700" title="${escapeHtmlAsist(ses.diaLargo)} ${escapeHtmlAsist(ses.fechaCompleta)}">
          <div class="text-[10px] text-slate-300">${escapeHtmlAsist(ses.diaCorto)}</div>
          <div class="font-mono text-xs">${escapeHtmlAsist(ses.diaNum)}</div>
        </th>
      `).join('')}
    </tr>
  `;

  tbody.innerHTML = asistenciaState.students.map((st, sIdx) => {
    const celdas = sesiones.map((ses) => {
      const esPresente = normalizarMarcaAsistencia(st.marks[ses.id]) === '1';
      const simbolo = esPresente ? BULLET_ASISTIO : BULLET_VACIO;
      const cls = esPresente
        ? 'text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800'
        : 'text-slate-400 dark:text-slate-500 font-normal bg-slate-50/70 dark:bg-slate-900 border-slate-200 dark:border-slate-800';

      return `
        <td class="py-1.5 px-1 text-center border-r border-slate-200 dark:border-slate-800">
          <button type="button"
            onclick="ciclarMarcaAsistencia(${sIdx}, '${ses.id}')"
            title="${escapeHtmlAsist(st.name)} · ${escapeHtmlAsist(ses.diaLargo)} ${escapeHtmlAsist(ses.fechaCompleta)}"
            class="w-7 h-7 mx-auto rounded-md border text-sm font-mono flex items-center justify-center transition cursor-pointer hover:border-emerald-500 ${cls}">
            ${simbolo}
          </button>
        </td>
      `;
    }).join('');

    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
        <td class="py-2 px-2 text-center font-mono text-xs text-slate-500 border-r border-slate-200 dark:border-slate-800">${sIdx + 1}</td>
        <td class="py-2 px-2 border-r border-slate-200 dark:border-slate-800">
          <input type="text" value="${escapeHtmlAsist(st.cedula)}" placeholder="Cédula"
            onchange="asistenciaState.students[${sIdx}].cedula = limpiarCedulaAsist(this.value); this.value = asistenciaState.students[${sIdx}].cedula;"
            class="w-full font-mono text-xs bg-transparent focus:bg-white dark:focus:bg-slate-800 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
        </td>
        <td class="py-2 px-2 border-r border-slate-200 dark:border-slate-800">
          <input type="text" value="${escapeHtmlAsist(st.name)}" placeholder="Nombre y apellido"
            onchange="asistenciaState.students[${sIdx}].name = this.value"
            class="w-full font-semibold text-xs sm:text-sm bg-transparent focus:bg-white dark:focus:bg-slate-800 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
        </td>
        ${celdas}
      </tr>
    `;
  }).join('');

  tfoot.innerHTML = `
    <tr>
      <td colspan="3" class="py-2 px-3 text-right font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">
        Total
      </td>
      ${sesiones.map((ses) => {
        const tot = stats.conteosPorSesion[ses.id];
        return `
          <td class="py-2 px-1 text-center font-mono border-r border-slate-200 dark:border-slate-800 ${tot !== null ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-400'}">
            ${tot !== null ? tot : BULLET_VACIO}
          </td>
        `;
      }).join('')}
    </tr>
  `;
}

function normalizarCabeceraAsist(h) {
  return String(h ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function detectarFilaYColumnasAsistencia(matrix) {
  const cedulaRegex = /^(cedula|ci|c\.i\.?|documento|id|identificacion|matricula|carnet|dni|rut)/;
  const nombreRegex = /^(nombre|nombres|estudiante|estudiantes|alumno|alumnos|alumna|nombre completo|nombres y apellidos|apellidos y nombres)/;
  const apellidoRegex = /^(apellido|apellidos)/;

  let bestRowIdx = -1;
  let bestScore = -1;
  let bestCedIdx = -1;
  let bestNameIdx = -1;
  let bestLastIdx = -1;

  for (let r = 0; r < Math.min(matrix.length, 40); r++) {
    const row = Array.isArray(matrix[r]) ? matrix[r] : [];
    let cedIdx = -1;
    let nameIdx = -1;
    let lastIdx = -1;
    let score = 0;

    row.forEach((cell, cIdx) => {
      const norm = normalizarCabeceraAsist(cell);
      if (!norm) return;
      if (cedIdx === -1 && cedulaRegex.test(norm)) {
        cedIdx = cIdx;
        score += 4;
      } else if (nameIdx === -1 && nombreRegex.test(norm)) {
        nameIdx = cIdx;
        score += 3;
      } else if (lastIdx === -1 && apellidoRegex.test(norm)) {
        lastIdx = cIdx;
        score += 2;
      }
    });

    if (cedIdx !== -1 && (nameIdx !== -1 || lastIdx !== -1) && score > bestScore) {
      bestScore = score;
      bestRowIdx = r;
      bestCedIdx = cedIdx;
      bestNameIdx = nameIdx;
      bestLastIdx = lastIdx;
    }
  }

  return {
    headerRowIdx: bestRowIdx,
    cedIdx: bestCedIdx,
    nameIdx: bestNameIdx,
    lastIdx: bestLastIdx,
  };
}

async function importarListaEstudiantesXlsx() {
  if (!window.XLSX) {
    showAsistToast('No se cargó la librería XLSX', true);
    return;
  }
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx';

  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

      if (!matrix.length) {
        showAsistToast('El archivo está vacío', true);
        return;
      }

      const det = detectarFilaYColumnasAsistencia(matrix);
      if (det.headerRowIdx === -1) {
        showAsistToast('No se detectaron columnas de cédula y nombre en el .xlsx', true);
        return;
      }

      const dataRows = matrix.slice(det.headerRowIdx + 1);
      const imported = [];

      dataRows.forEach((row, idx) => {
        if (!Array.isArray(row)) return;
        const cedula = det.cedIdx >= 0 ? limpiarCedulaAsist(row[det.cedIdx]) : '';
        const nom = det.nameIdx >= 0 ? String(row[det.nameIdx] ?? '').trim() : '';
        const ape = det.lastIdx >= 0 ? String(row[det.lastIdx] ?? '').trim() : '';
        const fullName = [nom, ape].filter(Boolean).join(' ').trim();

        if (!cedula && !fullName) return;
        if (/^total\b/i.test(cedula) || /^total\b/i.test(fullName)) return;

        imported.push({
          id: `imp_${idx}_${Date.now()}`,
          cedula,
          name: fullName || `Estudiante ${imported.length + 1}`,
          marks: {},
        });
      });

      if (!imported.length) {
        showAsistToast('No se encontraron filas de estudiantes válidas', true);
        return;
      }

      asistenciaState.students = imported;
      renderTablaAsistencia();
      showAsistToast(`Cargados ${imported.length} estudiantes (cédulas y nombres detectados)`);
    } catch (err) {
      console.error(err);
      showAsistToast('Error al leer el archivo .xlsx', true);
    }
  };

  input.click();
}

async function exportarAsistenciaExcel() {
  try {
    const wb = new ExcelJS.Workbook();
    const sheetTitle = (asistenciaState.courseName || 'Asistencias').substring(0, 31);
    const ws = wb.addWorksheet(sheetTitle);

    const sesiones = asistenciaState.sessions;
    const totalSesiones = sesiones.length;

    const headers = [
      'N°',
      'Cédula',
      'Estudiante',
      ...sesiones.map((s) => s.etiqueta),
      'Total Asist.',
      '% Asist.',
    ];

    const headerRow = ws.addRow(headers);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    const lastSesColLetter = columnaExcelLetra(3 + totalSesiones);
    const totalColLetter = columnaExcelLetra(4 + totalSesiones);

    asistenciaState.students.forEach((st, idx) => {
      const rowNum = idx + 2;
      const marcas = sesiones.map((ses) => {
        const m = normalizarMarcaAsistencia(st.marks[ses.id]);
        if (m === '1') return BULLET_ASISTIO;
        if (m === '0') return MARCA_AUSENTE;
        return BULLET_VACIO;
      });

      const row = ws.addRow([
        idx + 1,
        st.cedula || '',
        st.name,
        ...marcas,
        { formula: `COUNTIF(D${rowNum}:${lastSesColLetter}${rowNum},"${BULLET_ASISTIO}")` },
        { formula: `ROUND((${totalColLetter}${rowNum}/${totalSesiones})*100,1)&"%"` },
      ]);

      row.eachCell((cell, colIdx) => {
        if (colIdx !== 3) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });
    });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Asistencias_${totalSesiones}_sesiones.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showAsistToast('Archivo de asistencias exportado');
  } catch (err) {
    console.error(err);
    showAsistToast('Error al exportar asistencias', true);
  }
}

function imprimirAsistenciaPDF() {
  const sesiones = asistenciaState.sessions;
  const gruposMes = agruparSesionesPorMes(sesiones);
  const stats = calcularEstadisticasAsistencia();

  const cursoRaw = String(asistenciaState.courseName || 'Sección XX').trim();
  const partesCurso = cursoRaw.split(/[-—]/);
  const tituloPrincipal = partesCurso.length > 1
    ? `Asistencias — ${partesCurso[partesCurso.length - 1].trim()}`
    : `Asistencias — ${cursoRaw}`;

  const profesorFormateado = formatearNombreProfesor(asistenciaState.professorName);
  const anioActual = sesiones[0]?.anioNum || new Date().getFullYear();

  const esDensidadAlta = sesiones.length > 22;
  const esDensidadMaxima = sesiones.length > 30;
  const mesFontSize = esDensidadMaxima ? '7px' : (esDensidadAlta ? '8.5px' : '10.5px');
  const diaFontSize = esDensidadMaxima ? '7.5px' : (esDensidadAlta ? '8.8px' : '10.5px');
  const colNumWidth = esDensidadMaxima ? '18px' : '24px';
  const colCedWidth = esDensidadMaxima ? '52px' : '68px';

  const thMeses = gruposMes
    .map((g, idx) => {
      const esUltimoMes = idx === gruposMes.length - 1;
      const nombreMesPdf = (esDensidadMaxima && esUltimoMes)
        ? String(g.label || '').slice(0, 3)
        : g.label;
      return `<th colspan="${g.sesiones.length}" class="mes-hdr">${escapeHtmlAsist(nombreMesPdf)}</th>`;
    })
    .join('');

  const thDias = sesiones
    .map((s) => `<th class="dia-hdr">${escapeHtmlAsist(s.diaNum)}</th>`)
    .join('');

  const rowsHtml = asistenciaState.students.map((st, idx) => {
    const cedulaLimpia = limpiarCedulaAsist(st.cedula) || '---';

    const celdas = sesiones.map((ses) => {
      const m = normalizarMarcaAsistencia(st.marks[ses.id]);
      if (m === '1') {
        return `<td class="dia-cell"><span class="bullet-ok">●</span></td>`;
      }
      return `<td class="dia-cell"><span class="bullet-empty">○</span></td>`;
    }).join('');

    return `
      <tr>
        <td class="col-num">${idx + 1}</td>
        <td class="col-ced">${escapeHtmlAsist(cedulaLimpia)}</td>
        ${celdas}
      </tr>
    `;
  }).join('');

  const totalRowHtml = stats.tieneDatos
    ? `
      <tr class="fila-total">
        <td></td>
        <td class="col-ced" style="font-weight: bold;">Total</td>
        ${sesiones.map((ses) => {
          const tot = stats.conteosPorSesion[ses.id];
          return `<td class="dia-cell" style="font-weight: bold; color: #000000;">${tot !== null ? tot : ''}</td>`;
        }).join('')}
      </tr>
    `
    : '';

  const bloqueEstadisticas = stats.tieneDatos
    ? `
      <div class="pdf-asist-stats">
        Total de inscritos: <b>${stats.totalInscritos}</b>
        &nbsp;|&nbsp;
        Promedio de asistentes: <b>${stats.promedioAsistentes}</b>
        &nbsp;|&nbsp;
        Porcentaje de asistentes: <b>${stats.porcentajeTexto} ${stats.clasificacion}</b>
      </div>
    `
    : '';

  const lineaProfesor = profesorFormateado
    ? `<strong>${escapeHtmlAsist(profesorFormateado)} (${anioActual}). ${escapeHtmlAsist(cursoRaw)}</strong>`
    : `<strong>(${anioActual}). ${escapeHtmlAsist(cursoRaw)}</strong>`;

  const areaImpresion = $a('print-area');
  areaImpresion.innerHTML = `
    <style>
      .pdf-asist-box {
        width: 100%;
        background: #ffffff;
        color: #111111;
        font-family: "Times New Roman", Times, serif;
      }
      .pdf-asist-table {
        width: 100%;
        table-layout: fixed;
        border-collapse: collapse;
        border-top: 2px solid #cbd5e1;
        border-bottom: 2px solid #cbd5e1;
        font-family: "Times New Roman", Times, serif;
        font-size: ${diaFontSize};
      }
      .pdf-asist-title th {
        background: #ffffff !important;
        color: #1e293b;
        font-size: 17px;
        font-weight: 400;
        text-align: center;
        padding: 6px 4px;
        border-bottom: 1px solid #cbd5e1;
      }
      .pdf-asist-table thead th {
        background: #f1f5f9 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        color: #1e293b;
        font-weight: 700;
        text-align: center;
        padding: 2.5px 0;
      }
      .pdf-asist-table thead th.mes-hdr {
        font-size: ${mesFontSize};
        letter-spacing: -0.02em;
        white-space: nowrap;
        overflow: visible;
        position: relative;
        z-index: 2;
        border-bottom: 1px solid #cbd5e1;
      }
      .pdf-asist-table thead th.dia-hdr {
        font-size: ${diaFontSize};
        letter-spacing: -0.03em;
        border-bottom: 2px solid #cbd5e1;
      }
      .pdf-asist-table thead th.fija-hdr {
        font-size: ${esDensidadMaxima ? '9px' : '11px'};
        border-bottom: 2px solid #cbd5e1;
        vertical-align: bottom;
      }
      .pdf-asist-table tbody td {
        text-align: center;
        vertical-align: middle;
        padding: 2.5px 0;
        letter-spacing: -0.03em;
        border-bottom: 1px solid #e2e8f0;
      }
      .pdf-asist-table tbody tr:nth-child(even) td {
        background: #f8fafc !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .pdf-asist-table tbody tr.fila-total td {
        border-top: 1px solid #cbd5e1;
        border-bottom: 2px solid #cbd5e1;
        background: #ffffff !important;
      }
      .pdf-asist-table td.col-num {
        font-size: ${esDensidadMaxima ? '8.5px' : '10px'};
        font-weight: 700;
      }
      .pdf-asist-table td.col-ced {
        font-size: ${esDensidadMaxima ? '9px' : '10.5px'};
        white-space: nowrap;
      }
      .bullet-ok {
        color: #16a34a !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        font-size: ${esDensidadMaxima ? '10.5px' : (esDensidadAlta ? '11.5px' : '13px')};
        font-weight: bold;
        line-height: 1;
      }
      .bullet-empty {
        color: #94a3b8 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        font-size: ${esDensidadMaxima ? '9px' : (esDensidadAlta ? '10px' : '11.5px')};
        line-height: 1;
      }
      .pdf-asist-footer {
        margin-top: 8px;
        font-size: 10.5px;
        color: #555555;
        text-align: center;
      }
      .pdf-asist-stats {
        margin-top: 6px;
        font-size: 11px;
        color: #334155;
        text-align: center;
      }
    </style>

    <div class="pdf-asist-box">
      <table class="pdf-asist-table">
        <colgroup>
          <col style="width: ${colNumWidth};" />
          <col style="width: ${colCedWidth};" />
          ${sesiones.map(() => `<col style="width: auto;" />`).join('')}
        </colgroup>
        <thead>
          <tr class="pdf-asist-title">
            <th colspan="${2 + sesiones.length}">${escapeHtmlAsist(tituloPrincipal)}</th>
          </tr>
          <tr>
            <th rowspan="2" class="fija-hdr">N°</th>
            <th rowspan="2" class="fija-hdr">Cédula</th>
            ${thMeses}
          </tr>
          <tr>
            ${thDias}
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          ${totalRowHtml}
        </tbody>
      </table>
      <div class="pdf-asist-footer">
        ${lineaProfesor}
      </div>
      ${bloqueEstadisticas}
    </div>
  `;

  setTimeout(() => {
    window.print();
  }, 60);
}

document.addEventListener('DOMContentLoaded', () => {
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('asistencias_theme');
  } catch (_) {}
  aplicarTemaAsistencia(savedTheme === 'light' ? false : true);

  $a('asist-start-date').value = asistenciaState.startDate;
  $a('asist-second-day').value = asistenciaState.secondWeekday;
  $a('asist-total-sessions').value = asistenciaState.totalSessions;
  $a('asist-professor-name').value = asistenciaState.professorName;
  actualizarMetaAsistencia();
  renderTablaAsistencia();
});