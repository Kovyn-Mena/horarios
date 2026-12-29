// Estima qué docente tendrá cada grupo usando los semestres anteriores (carpeta historial/).
// Uso: node predictor.js   -> genera docentes.js (lo carga index.html)
const fs = require('fs');
const path = require('path');

// ---- Parámetros del modelo ----
const TIER = { exact: 1.0, sched: 0.6, name: 0.5 }; // nombre+horario / solo horario / solo nombre de grupo
const UNKNOWN_MASS = 0.5;                            // peso de "otro docente / aún sin asignar"
const SKIP_PREFIX = 'UPC';                           // materias transversales: no se estima
const MIN_SHOW = 0.15;                               // segundo candidato solo si pasa de 15 %

const norm = s => s.toUpperCase().replace(/\s+/g, '');
const sig = g => g.sessions.map(s => `${s.dayIdx}|${s.start}|${s.end}`).sort().join(';');
const realTeachers = g => (g.teachers && g.teachers.length ? g.teachers : [g.teacher]).filter(t => t && t !== 'NDOC');

const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
const ROMAN = new Set(['ii', 'iii', 'iv', 'vi', 'vii', 'viii', 'ix']);
const pretty = raw => raw.replace(/\s*\./g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
  .split(' ').map((w, i) => {
    if (ROMAN.has(w)) return w.toUpperCase();
    return (i > 0 && SMALL.has(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');

function computePredictions(target, histDir) {
  if (!fs.existsSync(histDir)) return null;
  const histFiles = fs.readdirSync(histDir).filter(f => /^\d{4}-\d\.json$/.test(f)).sort();
  if (!histFiles.length) return null;

  const namesPath = path.join(histDir, 'nombres.json');
  const names = fs.existsSync(namesPath) ? JSON.parse(fs.readFileSync(namesPath, 'utf8')) : {};
  // sin nombre en el índice -> se muestra la cédula
  const label = ced => names[ced] ? pretty(names[ced]) : `C.C. ${ced}`;

  // todos los semestres pesan igual: el profesorado cambió durante el año
  const history = histFiles.map(f => ({ file: f, data: JSON.parse(fs.readFileSync(path.join(histDir, f), 'utf8')) }));

  // índice por semestre: materia -> [{n, s, t}]
  const idx = history.map(h => {
    const m = {};
    for (const c of h.data.courses) m[c.code] = c.groups.map(g => ({ n: norm(g.name), s: sig(g), t: realTeachers(g) }));
    return m;
  });

  function predict(code, g) {
    const n = norm(g.name), s = sig(g);
    const score = {};
    for (const sem of idx) {
      const per = {};
      for (const h of sem[code] || []) {
        if (!h.t.length) continue;
        const tier = (h.n === n && h.s === s) ? 'exact' : h.s === s ? 'sched' : h.n === n ? 'name' : null;
        if (!tier) continue;
        for (const t of h.t) per[t] = Math.max(per[t] || 0, TIER[tier]);
      }
      for (const [t, v] of Object.entries(per)) score[t] = (score[t] || 0) + v;
    }
    const total = Object.values(score).reduce((a, b) => a + b, 0);
    if (!total) return [];
    return Object.entries(score).map(([t, v]) => [t, v / (total + UNKNOWN_MASS)]).sort((a, b) => b[1] - a[1]);
  }

  const out = {};
  let withPred = 0, assigned = 0, none = 0, skipped = 0;
  for (const c of target.courses) {
    // Si es materia transversal sin docente publicado, no se estima.
    // Si ya trae docente publicado (real), sí se muestra.
    if (c.code.startsWith(SKIP_PREFIX)) {
      for (const g of c.groups) {
        const known = realTeachers(g);
        if (known.length) {
          (out[c.code] = out[c.code] || {})[g.name] = { real: true, p: known.map(t => [label(t), 100]) };
          assigned++;
        } else {
          skipped++;
        }
      }
      continue;
    }
    for (const g of c.groups) {
      const known = realTeachers(g);
      let entry;
      if (known.length) {
        entry = { real: true, p: known.map(t => [label(t), 100]) };
        assigned++;
      } else {
        const p = predict(c.code, g);
        if (!p.length) { none++; continue; }
        const shown = p.filter((x, i) => i === 0 || x[1] >= MIN_SHOW).slice(0, 2);
        entry = { real: false, p: shown.map(([t, v]) => [label(t), Math.round(v * 100)]) };
        withPred++;
      }
      (out[c.code] = out[c.code] || {})[g.name] = entry;
    }
  }
  return { out, stats: { histFiles, withPred, assigned, none, skipped } };
}

module.exports = { computePredictions };

if (require.main === module) {
  const dir = __dirname;
  const target = JSON.parse(fs.readFileSync(path.join(dir, 'horarios.json'), 'utf8'));
  const res = computePredictions(target, path.join(dir, 'historial'));
  if (!res) {
    console.error('No hay archivos AAAA-N.json en historial/');
    process.exit(1);
  }
  fs.writeFileSync(path.join(dir, 'docentes.js'), 'window.DOCENTES_PRED = ' + JSON.stringify(res.out) + ';', 'utf8');
  const { histFiles, withPred, assigned, none, skipped } = res.stats;
  console.log(`Base: ${histFiles.join(' + ')} | estimados: ${withPred} | docente ya publicado: ${assigned} | sin historial: ${none} | transversales omitidas: ${skipped}`);
}
