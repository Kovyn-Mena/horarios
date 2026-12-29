"""Lee el índice 'Listado de Docentes' (cédula -> nombre) de los PDF de "Consultar Horario por Programa"
y lo une en un archivo nombres.json. Requiere pdftotext (poppler).
Uso:
  python3 tools/extraer_nombres.py 2026-1.pdf 2026-2.pdf
  python3 tools/extraer_nombres.py --out carreras/artes/historial/nombres.json "arte 2026-1 pdf.pdf" "arte 2026-2 pdf.pdf"
"""
import json, os, re, subprocess, sys

args = sys.argv[1:]
out = os.path.join(os.path.dirname(__file__), '..', 'historial', 'nombres.json')
if len(args) >= 2 and args[0] == '--out':
    out = args[1]
    args = args[2:]

os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
names = json.load(open(out, encoding='utf8')) if os.path.exists(out) else {}
for pdf in args:
    t = subprocess.run(['pdftotext', '-raw', pdf, '-'], capture_output=True, text=True).stdout
    a, b = t.index('Nombre del Docente'), t.index('NREF :::')
    for line in t[a:b].splitlines():
        m = re.match(r'\s*(\d{5,11})\s+(\S.*?)\s*$', line)
        if m:
            names[m.group(1)] = re.sub(r'\s+', ' ', m.group(2)).strip()
json.dump(names, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(f'docentes en {out}:', len(names))
