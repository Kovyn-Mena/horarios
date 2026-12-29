"""Lee el índice 'Listado de Docentes' (cédula -> nombre) de los PDF de "Consultar Horario por Programa"
y lo une en historial/nombres.json. Requiere pdftotext (poppler).
Uso: python3 tools/extraer_nombres.py 2026-1.pdf 2026-2.pdf
"""
import json, re, subprocess, sys, os

out = os.path.join(os.path.dirname(__file__), '..', 'historial', 'nombres.json')
names = json.load(open(out, encoding='utf8')) if os.path.exists(out) else {}
for pdf in sys.argv[1:]:
    t = subprocess.run(['pdftotext', '-raw', pdf, '-'], capture_output=True, text=True).stdout
    a, b = t.index('Nombre del Docente'), t.index('NREF :::')
    for line in t[a:b].splitlines():
        m = re.match(r'\s*(\d{5,11})\s+(\S.*?)\s*$', line)
        if m: names[m.group(1)] = re.sub(r'\s+', ' ', m.group(2)).strip()
json.dump(names, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print('docentes en nombres.json:', len(names))
