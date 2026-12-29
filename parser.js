// Parsea MATERIAS.txt (HTML de Academusoft) y genera horarios.json / horarios.js
const fs = require('fs');
const path = require('path');

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// El archivo mezcla latin-1 y UTF-8: repara secuencias tipo "SALÃ“N" -> "SALÓN"
function fixEnc(s) {
  if (!s || !s.includes('Ã')) return s;
  const fixed = Buffer.from(s, 'latin1').toString('utf8');
  return fixed.includes('\uFFFD') ? s : fixed;
}

// Infiere el período (ej. "2027-1") a partir de la fecha más común de los grupos
function inferPeriod(courses, fallback = '2027-1') {
  const counts = {};
  for (const c of courses) {
    for (const g of c.groups) {
      const m = (g.start || '').match(/^\d{2}-(\d{2})-(\d{4})$/);
      if (!m) continue;
      const month = Number(m[1]);
      const sem = month <= 6 ? 1 : 2;
      const p = `${m[2]}-${sem}`;
      counts[p] = (counts[p] || 0) + 1;
    }
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : fallback;
}

function parseHtml(html, { program = 'INGENIERIA DE SISTEMAS', period = null, quiet = false } = {}) {
  // Divide el documento por encabezados de materia (acepta códigos con guión como SS-INF1 o sufijos como MT304C)
  const headerRe = /colspan="7">([A-Z]{2,6}[A-Z0-9-]*\d[A-Z0-9]*)\s*-\s*(.*?)\s*-\s*Estado\s*:\s*(\w+)<\/td>/g;
  const headers = [];
  let m;
  while ((m = headerRe.exec(html)) !== null) {
    headers.push({ code: m[1], name: fixEnc(m[2].trim()), status: m[3], index: m.index });
  }

  const courses = [];
  const warnings = [];
  for (let i = 0; i < headers.length; i++) {
    const start = headers[i].index;
    const end = i + 1 < headers.length ? headers[i + 1].index : html.length;
    const section = html.slice(start, end);

    // Cada columna de día es <td width="1X%" class="text_negro" valign="top"> con una tabla interna
    const colRe = /<td width="1[46]%" class="text_negro" valign="top">([\s\S]*?)<\/table><\/td>/g;
    const groups = {}; // nombre de grupo -> sesiones
    let col, dayIdx = 0;
    while ((col = colRe.exec(section)) !== null) {
      const day = DAYS[dayIdx % 7];
      const blockRe = /<p>\s*Grupo\s*:\s*([\s\S]*?)<\/p>/g;
      let b;
      while ((b = blockRe.exec(col[1])) !== null) {
        const parts = b[1].split(/<br\s*\/?>/i).map(s => fixEnc(s.replace(/\s+/g, ' ').trim()));
        // parts: [nombreGrupo, docente, salón, hora, fechaInicio, fechaFin]
        // grupos con 2+ docentes traen cédulas extra antes del salón
        const extra = [];
        while (/^\d{5,11}$/.test(parts[2] || '')) extra.push(parts.splice(2, 1)[0]);
        const [gname, teacher, room, time, dstart, dend] = parts;
        const [tstart, tend] = (time || '').split('-').map(s => s.trim());
        const key = gname.replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim();
        if (!groups[key]) groups[key] = { name: key, teacher: teacher || '', teachers: [], sessions: [], start: dstart || '', end: dend || '' };
        for (const t of [teacher, ...extra]) if (t && !groups[key].teachers.includes(t)) groups[key].teachers.push(t);
        groups[key].sessions.push({ day, dayIdx: dayIdx % 7, room: room || '', start: tstart || '', end: tend || '' });
      }
      dayIdx++;
    }
    if (dayIdx % 7 !== 0) {
      const msg = `AVISO: ${headers[i].code} tiene ${dayIdx} columnas de día (no es múltiplo de 7)`;
      warnings.push(msg);
      if (!quiet) console.warn(msg);
    }

    courses.push({
      code: headers[i].code,
      name: headers[i].name,
      status: headers[i].status,
      groups: Object.values(groups),
    });
  }

  return {
    data: { program, period: period || inferPeriod(courses), courses },
    warnings,
  };
}

function parseFile(filePath, opts) {
  const html = fs.readFileSync(filePath, 'latin1');
  return parseHtml(html, opts);
}

module.exports = { parseHtml, parseFile, inferPeriod, fixEnc };

if (require.main === module) {
  // Uso normal:     node parser.js
  // Para historial: node parser.js semestre.txt historial/2026-1.json
  const INPUT = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, 'MATERIAS.txt');
  const HIST_OUT = process.argv[3] ? path.resolve(process.argv[3]) : null;
  const PROGRAM = process.argv[4] || 'INGENIERIA DE SISTEMAS';
  const histPeriodMatch = HIST_OUT && path.basename(HIST_OUT).match(/(\d{4}-\d)/);
  const { data: out } = parseFile(INPUT, {
    program: PROGRAM,
    period: histPeriodMatch ? histPeriodMatch[1] : null,
  });

  if (HIST_OUT) {
    fs.writeFileSync(HIST_OUT, JSON.stringify(out), 'utf8');
    console.log(`Historial guardado en ${HIST_OUT} | Período: ${out.period} | Materias: ${out.courses.length}`);
    process.exit(0);
  }
  fs.writeFileSync(path.join(__dirname, 'horarios.json'), JSON.stringify(out, null, 1), 'utf8');
  // horarios.js permite que index.html cargue los datos abriéndolo con doble clic (file://)
  fs.writeFileSync(path.join(__dirname, 'horarios.js'), 'window.HORARIOS_DATA = ' + JSON.stringify(out) + ';', 'utf8');

  const totalGroups = out.courses.reduce((a, c) => a + c.groups.length, 0);
  const totalSessions = out.courses.reduce((a, c) => a + c.groups.reduce((x, g) => x + g.sessions.length, 0), 0);
  console.log(`Período: ${out.period} | Materias: ${out.courses.length} | Grupos: ${totalGroups} | Sesiones: ${totalSessions}`);
}
