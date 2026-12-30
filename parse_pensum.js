// Extrae créditos ("Ponderación Académica") desde el HTML/TXT de "Consultar Pensum" de Academusoft.
// Uso:
//   node parse_pensum.js "<pensum.txt>" sistemas
//   node parse_pensum.js "<pensum.txt>" artes
//   node parse_pensum.js "<pensum.txt>" contaduria
//   node parse_pensum.js "<pensum.txt>" ambiental
//   node parse_pensum.js "<pensum.txt>" electronica
//   node parse_pensum.js "<pensum.txt>" derecho
const fs = require('fs');
const path = require('path');
const { fixEnc } = require('./parser');

const CAREER_PATHS = {
  sistemas: { out: 'historial/creditos.json', horarios: 'horarios.json', label: 'Ingeniería de Sistemas' },
  artes: { out: 'carreras/artes/creditos.json', horarios: 'carreras/artes/horarios.json', label: 'Licenciatura en Artes' },
  contaduria: { out: 'carreras/contaduria/creditos.json', horarios: 'carreras/contaduria/horarios.json', label: 'Contaduría Pública' },
  ambiental: { out: 'carreras/ambiental/creditos.json', horarios: 'carreras/ambiental/horarios.json', label: 'Ingeniería Ambiental y Sanitaria' },
  electronica: { out: 'carreras/electronica/creditos.json', horarios: 'carreras/electronica/horarios.json', label: 'Ingeniería Electrónica' },
  derecho: { out: 'carreras/derecho/creditos.json', horarios: 'carreras/derecho/horarios.json', label: 'Derecho' },
  agroindustrial: { out: 'carreras/agroindustrial/creditos.json', horarios: 'carreras/agroindustrial/horarios.json', label: 'Ingeniería Agroindustrial' },
  comercio: { out: 'carreras/comercio/creditos.json', horarios: 'carreras/comercio/horarios.json', label: 'Comercio Internacional' },
};

function parsePensumHtml(html) {
  const rowRe = /<tr[^>]*>[\s\S]*?<input[^>]*name="idMateria"[^>]*>([\s\S]*?)<\/tr>/gi;
  const credits = {};
  const conflicts = [];
  let totalRows = 0;
  let invalid = 0;
  let m;
  while ((m = rowRe.exec(html)) !== null) {
    const tds = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(x =>
      fixEnc(x[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
    );
    // [code, name, ht, hp, htp, ponderacion(creditos), reqCredits, reqs]
    if (tds.length < 6) continue;
    totalRows++;
    const code = tds[0].trim();
    const val = Number(tds[5]);
    if (!code || !Number.isFinite(val) || val < 0) {
      invalid++;
      continue;
    }
    if (code in credits && credits[code] !== val) {
      conflicts.push({ code, prev: credits[code], next: val });
    }
    credits[code] = val;
  }
  return { credits, totalRows, invalid, conflicts };
}

module.exports = { parsePensumHtml, CAREER_PATHS };

if (require.main === module) {
  const [inputArg, careerArg = 'sistemas'] = process.argv.slice(2);
  if (!inputArg) {
    console.error('Uso: node parse_pensum.js "<pensum.txt>" <carrera>');
    console.error('Carreras válidas:', Object.keys(CAREER_PATHS).join(', '));
    process.exit(1);
  }
  const careerId = careerArg.toLowerCase();
  const cfg = CAREER_PATHS[careerId];
  if (!cfg) {
    console.error(`Carrera desconocida: "${careerArg}". Opciones: ${Object.keys(CAREER_PATHS).join(', ')}`);
    process.exit(1);
  }
  const inPath = path.resolve(inputArg);
  if (!fs.existsSync(inPath)) {
    console.error(`No existe el archivo: ${inPath}`);
    process.exit(1);
  }

  const html = fs.readFileSync(inPath, 'latin1');
  const { credits, totalRows, invalid, conflicts } = parsePensumHtml(html);
  const codes = Object.keys(credits);
  const sum = Object.values(credits).reduce((a, b) => a + b, 0);

  if (!codes.length) {
    console.error('ERROR: No se encontraron materias con idMateria / Ponderación Académica en el archivo.');
    process.exit(1);
  }

  const outPath = path.join(__dirname, cfg.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(credits, null, 0), 'utf8');

  console.log(`✓ ${cfg.label}: ${codes.length} materias guardadas en ${cfg.out} (total pensum: ${sum} créd.)`);
  if (invalid) console.warn(`  AVISO: ${invalid} fila(s) con créditos inválidos omitidas (de ${totalRows}).`);
  if (conflicts.length) console.warn('  AVISO: conflictos de créditos:', conflicts);

  const horPath = path.join(__dirname, cfg.horarios);
  if (fs.existsSync(horPath)) {
    const hor = JSON.parse(fs.readFileSync(horPath, 'utf8'));
    const covered = hor.courses.filter(c => c.code in credits).length;
    const missing = hor.courses.filter(c => !(c.code in credits)).map(c => c.code);
    console.log(`  Cobertura vs oferta 2027-1: ${covered}/${hor.courses.length} materias` +
      (missing.length ? ` | faltan: ${missing.join(', ')}` : ' (100%)'));
  }
}
