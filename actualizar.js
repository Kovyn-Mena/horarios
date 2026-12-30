// Actualiza una o todas las carreras desde su archivo .txt (HTML de Academusoft),
// muestra qué cambió frente a la versión anterior y regenera carreras.js.
//
// Usos:
//   node actualizar.js                                 -> regenera todas las carreras que tengan MATERIAS.txt
//   node actualizar.js sistemas "../nuevo sistemas.txt"     -> reemplaza Sistemas, muestra diff y regenera
//   node actualizar.js artes "../nuevo arte.txt"            -> reemplaza Artes, muestra diff y regenera
//   node actualizar.js contaduria "../contaduria.txt"       -> actualiza Contaduría Pública y regenera
//   node actualizar.js ambiental "../ambiental.txt"         -> actualiza Ing. Ambiental y Sanitaria
//   node actualizar.js electronica "../electronica.txt"     -> actualiza Ing. Electrónica
//   node actualizar.js derecho "../derecho.txt"             -> actualiza Derecho
//   node actualizar.js agroindustrial "../agro.txt"         -> actualiza Ing. Agroindustrial
//   node actualizar.js comercio "../comercio.txt"           -> actualiza Comercio Internacional
//   (añade --force si de verdad necesitas cargar un archivo idéntico al de otra carrera)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { parseFile } = require('./parser');
const { computePredictions } = require('./predictor');

const ROOT = __dirname;

const CAREERS = [
  {
    id: 'sistemas',
    label: 'Ingeniería de Sistemas',
    shortLabel: 'Sistemas',
    program: 'INGENIERIA DE SISTEMAS',
    storeKey: 'horario-upc-sistemas-2027-1-temporal',
    input: 'MATERIAS.txt',
    jsonOut: 'horarios.json',
    jsOut: 'horarios.js',
    globalVar: 'HORARIOS_DATA',
    histDir: 'historial',
    creditsFile: 'historial/creditos.json',
    predJsOut: 'docentes.js',
    predGlobalVar: 'DOCENTES_PRED',
    inlineInRegistry: false,
  },
  {
    id: 'artes',
    label: 'Licenciatura en Artes',
    shortLabel: 'Artes',
    program: 'LICENCIATURA EN ARTES',
    storeKey: 'horario-upc-licart-2027-1-temporal',
    input: 'carreras/artes/MATERIAS.txt',
    jsonOut: 'carreras/artes/horarios.json',
    jsOut: 'carreras/artes/horarios.js',
    globalVar: 'HORARIOS_ARTES',
    histDir: 'carreras/artes/historial',
    creditsFile: 'carreras/artes/creditos.json',
    inlineInRegistry: true,
  },
  {
    id: 'contaduria',
    label: 'Contaduría Pública',
    shortLabel: 'Contaduría',
    program: 'CONTADURIA PUBLICA',
    storeKey: 'horario-upc-contaduria-2027-1-temporal',
    input: 'carreras/contaduria/MATERIAS.txt',
    jsonOut: 'carreras/contaduria/horarios.json',
    jsOut: 'carreras/contaduria/horarios.js',
    globalVar: 'HORARIOS_CONTADURIA',
    histDir: 'carreras/contaduria/historial',
    creditsFile: 'carreras/contaduria/creditos.json',
    inlineInRegistry: true,
  },
  {
    id: 'ambiental',
    label: 'Ingeniería Ambiental y Sanitaria',
    shortLabel: 'Ambiental',
    program: 'INGENIERIA AMBIENTAL Y SANITARIA',
    storeKey: 'horario-upc-ambiental-2027-1-temporal',
    input: 'carreras/ambiental/MATERIAS.txt',
    jsonOut: 'carreras/ambiental/horarios.json',
    jsOut: 'carreras/ambiental/horarios.js',
    globalVar: 'HORARIOS_AMBIENTAL',
    histDir: 'carreras/ambiental/historial',
    creditsFile: 'carreras/ambiental/creditos.json',
    inlineInRegistry: true,
  },
  {
    id: 'electronica',
    label: 'Ingeniería Electrónica',
    shortLabel: 'Electrónica',
    program: 'INGENIERIA ELECTRONICA',
    storeKey: 'horario-upc-electronica-2027-1-temporal',
    input: 'carreras/electronica/MATERIAS.txt',
    jsonOut: 'carreras/electronica/horarios.json',
    jsOut: 'carreras/electronica/horarios.js',
    globalVar: 'HORARIOS_ELECTRONICA',
    histDir: 'carreras/electronica/historial',
    creditsFile: 'carreras/electronica/creditos.json',
    inlineInRegistry: true,
  },
  {
    id: 'derecho',
    label: 'Derecho',
    shortLabel: 'Derecho',
    program: 'DERECHO',
    storeKey: 'horario-upc-derecho-2027-1-temporal',
    input: 'carreras/derecho/MATERIAS.txt',
    jsonOut: 'carreras/derecho/horarios.json',
    jsOut: 'carreras/derecho/horarios.js',
    globalVar: 'HORARIOS_DERECHO',
    histDir: 'carreras/derecho/historial',
    creditsFile: 'carreras/derecho/creditos.json',
    inlineInRegistry: true,
  },
  {
    id: 'agroindustrial',
    label: 'Ingeniería Agroindustrial',
    shortLabel: 'Agroindustrial',
    program: 'INGENIERIA AGROINDUSTRIAL',
    storeKey: 'horario-upc-agroindustrial-2027-1-temporal',
    input: 'carreras/agroindustrial/MATERIAS.txt',
    jsonOut: 'carreras/agroindustrial/horarios.json',
    jsOut: 'carreras/agroindustrial/horarios.js',
    globalVar: 'HORARIOS_AGROINDUSTRIAL',
    histDir: 'carreras/agroindustrial/historial',
    creditsFile: 'carreras/agroindustrial/creditos.json',
    inlineInRegistry: true,
  },
  {
    id: 'comercio',
    label: 'Comercio Internacional',
    shortLabel: 'Comercio',
    program: 'COMERCIO INTERNACIONAL',
    storeKey: 'horario-upc-comercio-2027-1-temporal',
    input: 'carreras/comercio/MATERIAS.txt',
    jsonOut: 'carreras/comercio/horarios.json',
    jsOut: 'carreras/comercio/horarios.js',
    globalVar: 'HORARIOS_COMERCIO',
    histDir: 'carreras/comercio/historial',
    creditsFile: 'carreras/comercio/creditos.json',
    inlineInRegistry: true,
  },
];

const sha256 = filePath => crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');

const groupSig = g => {
  const sess = g.sessions.map(s => `${s.dayIdx}|${s.start}|${s.end}|${s.room}`).sort().join(';');
  const tch = (g.teachers || [g.teacher]).filter(Boolean).sort().join(',');
  return `${sess}#${tch}`;
};

function diffData(prev, next) {
  if (!prev) return null;
  const pMap = new Map(prev.courses.map(c => [c.code, c]));
  const nMap = new Map(next.courses.map(c => [c.code, c]));
  const addedCourses = [], removedCourses = [];
  let addedGroups = 0, removedGroups = 0;
  const modifiedGroups = [];

  for (const [code, nc] of nMap) {
    if (!pMap.has(code)) {
      addedCourses.push(code);
      addedGroups += nc.groups.length;
      continue;
    }
    const pgMap = new Map(pMap.get(code).groups.map(g => [g.name, g]));
    for (const ng of nc.groups) {
      const pg = pgMap.get(ng.name);
      if (!pg) addedGroups++;
      else if (groupSig(pg) !== groupSig(ng)) modifiedGroups.push(`${code} G.${ng.name}`);
    }
  }
  for (const [code, pc] of pMap) {
    if (!nMap.has(code)) {
      removedCourses.push(code);
      removedGroups += pc.groups.length;
      continue;
    }
    const ngSet = new Set(nMap.get(code).groups.map(g => g.name));
    for (const pg of pc.groups) if (!ngSet.has(pg.name)) removedGroups++;
  }
  return { addedCourses, removedCourses, addedGroups, removedGroups, modifiedGroups };
}

function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const pos = args.filter(a => a !== '--force');

  // Modo reemplazo: node actualizar.js <id> <archivo.txt>
  if (pos.length >= 2) {
    const [targetId, srcArg] = pos;
    const career = CAREERS.find(c => c.id === targetId.toLowerCase());
    if (!career) {
      console.error(`Carrera desconocida: "${targetId}". Opciones: ${CAREERS.map(c => c.id).join(', ')}`);
      process.exit(1);
    }
    const srcPath = path.resolve(srcArg);
    if (!fs.existsSync(srcPath)) {
      console.error(`No existe el archivo: ${srcPath}`);
      process.exit(1);
    }
    const srcHash = sha256(srcPath);
    if (!force) {
      for (const other of CAREERS) {
        if (other.id === career.id) continue;
        const otherInput = path.join(ROOT, other.input);
        if (fs.existsSync(otherInput) && sha256(otherInput) === srcHash) {
          console.error(
            `ERROR: "${path.basename(srcPath)}" es idéntico byte a byte al archivo de ${other.label} (${other.input}).\n` +
            `Revisa que hayas exportado el programa correcto en Academusoft (o usa --force para omitir este control).`
          );
          process.exit(1);
        }
      }
    }
    const dest = path.join(ROOT, career.input);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(srcPath, dest);
    console.log(`Copiado ${srcPath} -> ${career.input}`);
  } else if (pos.length === 1) {
    console.error('Uso: node actualizar.js [<carrera> <archivo.txt>] [--force]');
    process.exit(1);
  }

  // Detecta archivos duplicados entre carreras activas
  const hashes = new Map();
  for (const c of CAREERS) {
    const inPath = path.join(ROOT, c.input);
    if (!fs.existsSync(inPath)) continue;
    const h = sha256(inPath);
    if (hashes.has(h)) {
      console.warn(`AVISO: ${c.label} y ${hashes.get(h)} tienen el mismo archivo byte a byte (SHA-256 ${h.slice(0, 12)}).`);
    } else {
      hashes.set(h, c.label);
    }
  }

  const registryEntries = [];
  for (const c of CAREERS) {
    const inPath = path.join(ROOT, c.input);
    if (!fs.existsSync(inPath)) {
      console.log(`- ${c.label}: sin archivo aún (${c.input}) — omitida.`);
      continue;
    }

    const jsonPath = path.join(ROOT, c.jsonOut);
    const jsPath = path.join(ROOT, c.jsOut);
    const prev = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : null;

    const { data, warnings } = parseFile(inPath, { program: c.program });
    fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
    fs.writeFileSync(jsonPath, JSON.stringify(data, null, 1), 'utf8');
    fs.writeFileSync(jsPath, `window.${c.globalVar} = ${JSON.stringify(data)};`, 'utf8');

    const totalGroups = data.courses.reduce((a, x) => a + x.groups.length, 0);
    const totalSessions = data.courses.reduce((a, x) => a + x.groups.reduce((y, g) => y + g.sessions.length, 0), 0);
    const withRealTeacher = data.courses.reduce((a, x) => a + x.groups.filter(g => (g.teachers || [g.teacher]).some(t => t && t !== 'NDOC')).length, 0);

    console.log(`\n✓ ${c.label} (${data.period})`);
    console.log(`  Materias: ${data.courses.length} | Grupos: ${totalGroups} | Sesiones: ${totalSessions} | Docentes publicados: ${withRealTeacher}`);
    if (warnings.length) warnings.forEach(w => console.warn('  ' + w));

    const d = diffData(prev, data);
    if (d) {
      const noChanges = !d.addedCourses.length && !d.removedCourses.length && !d.addedGroups && !d.removedGroups && !d.modifiedGroups.length;
      if (noChanges) {
        console.log('  Cambios vs versión previa: ninguno.');
      } else {
        console.log(`  Cambios vs versión previa: +${d.addedCourses.length} mat / -${d.removedCourses.length} mat | +${d.addedGroups} gr / -${d.removedGroups} gr / ${d.modifiedGroups.length} modificados`);
        if (d.addedCourses.length) console.log('    Materias nuevas:', d.addedCourses.join(', '));
        if (d.removedCourses.length) console.log('    Materias quitadas:', d.removedCourses.join(', '));
        if (d.modifiedGroups.length) {
          console.log('    Grupos modificados:', d.modifiedGroups.slice(0, 15).join(', ') + (d.modifiedGroups.length > 15 ? ` ... (+${d.modifiedGroups.length - 15})` : ''));
        }
      }
    }

    let predObj = null;
    const histAbs = path.join(ROOT, c.histDir);
    const predRes = computePredictions(data, histAbs);
    if (predRes) {
      predObj = predRes.out;
      if (c.predJsOut) {
        fs.writeFileSync(path.join(ROOT, c.predJsOut), `window.${c.predGlobalVar} = ${JSON.stringify(predObj)};`, 'utf8');
      }
      const { histFiles, withPred, assigned, none, skipped } = predRes.stats;
      console.log(`  Predicción (${histFiles.join(' + ')}): ${withPred} estimados | ${assigned} publicados | ${none} sin historial | ${skipped} UPC omitidos`);
    }

    const creditsPath = c.creditsFile ? path.join(ROOT, c.creditsFile) : null;
    const creditsObj = (creditsPath && fs.existsSync(creditsPath))
      ? JSON.parse(fs.readFileSync(creditsPath, 'utf8'))
      : null;
    if (creditsObj) {
      const covered = data.courses.filter(x => x.code in creditsObj).length;
      console.log(`  Créditos (${c.creditsFile}): ${covered}/${data.courses.length} materias cubiertas`);
    }

    const storeKey = `${c.storeKey}`;
    if (c.inlineInRegistry) {
      registryEntries.push(
        `  {\n` +
        `    id: ${JSON.stringify(c.id + '-' + data.period)},\n` +
        `    label: ${JSON.stringify(c.label)},\n` +
        `    shortLabel: ${JSON.stringify(c.shortLabel)},\n` +
        `    storeKey: ${JSON.stringify(storeKey)},\n` +
        `    data: ${JSON.stringify(data)},\n` +
        `    pred: ${predObj ? JSON.stringify(predObj) : '{}'},\n` +
        `    credits: ${creditsObj ? JSON.stringify(creditsObj) : '{}'},\n` +
        `    hasPred: ${Boolean(predObj)},\n` +
        `  }`
      );
    } else {
      registryEntries.push(
        `  {\n` +
        `    id: ${JSON.stringify(c.id + '-' + data.period)},\n` +
        `    label: ${JSON.stringify(c.label)},\n` +
        `    shortLabel: ${JSON.stringify(c.shortLabel)},\n` +
        `    storeKey: ${JSON.stringify(storeKey)},\n` +
        `    data: window.${c.globalVar},\n` +
        `    pred: window.${c.predGlobalVar} || {},\n` +
        `    credits: ${creditsObj ? JSON.stringify(creditsObj) : '{}'},\n` +
        `    hasPred: ${Boolean(predObj)},\n` +
        `  }`
      );
    }
  }

  const outJs =
    `// ARCHIVO GENERADO POR node actualizar.js — no editar manualmente.\n` +
    `// Registra todas las carreras activas para el selector multicarrera de index.html.\n` +
    `window.CARRERAS = [\n${registryEntries.join(',\n')}\n];\n`;
  fs.writeFileSync(path.join(ROOT, 'carreras.js'), outJs, 'utf8');
  console.log(`\ncarreras.js actualizado con ${registryEntries.length} carrera(s).`);

  // Estampa un hash de versión (?v=...) en los <script src="..."> de index.html
  // para invalidar automáticamente la caché del navegador tras cada push.
  const indexPath = path.join(ROOT, 'index.html');
  if (fs.existsSync(indexPath)) {
    const hash = crypto.createHash('sha256');
    for (const f of ['horarios.js', 'docentes.js', 'carreras.js']) {
      const fp = path.join(ROOT, f);
      if (fs.existsSync(fp)) hash.update(fs.readFileSync(fp));
    }
    const ver = hash.digest('hex').slice(0, 10);
    let html = fs.readFileSync(indexPath, 'utf8');
    const updated = html.replace(
      /<script src="(horarios|docentes|carreras)\.js(?:\?v=[^"]*)?"><\/script>/g,
      `<script src="$1.js?v=${ver}"></script>`
    );
    if (updated !== html) {
      fs.writeFileSync(indexPath, updated, 'utf8');
      console.log(`index.html actualizado con ?v=${ver} (cache-busting automático).`);
    }
  }
}

main();
