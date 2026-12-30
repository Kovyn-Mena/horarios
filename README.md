# Mi Horario — UPC 2027-1 (Multicarrera)

App web estática para armar, comparar y generar automáticamente el horario del semestre **2027-1 (preliminar)** con la oferta de Academusoft de la **Universidad Popular del Cesar (UPC)**.

Funciona tanto en **GitHub Pages** (escritorio, **Android** e **iPhone / Safari**) como abriendo [`index.html`](./index.html) con doble clic (`file://`, sin servidor ni dependencias).

## Qué incluye

- **Multicarrera** con selector en el encabezado y guardado independiente en `localStorage`:
  - **Ingeniería de Sistemas** — 53 materias, 512 grupos, 770 sesiones (con estimación de docente probable en 303 grupos basada en `2026-1` y `2026-2`).
  - **Licenciatura en Artes** — 16 materias, 138 grupos, 152 sesiones (con estimación de docente probable en los 28 grupos propios basada en `2026-1` y `2026-2`, 0 `C.C.` faltantes).
  - **Contaduría Pública** — 56 materias, 427 grupos, 578 sesiones (incluye `SS-INF1` y `SS-INF2`, con estimación de docente probable en 303 grupos basada en `2026-1` y `2026-2`).
  - **Ingeniería Ambiental y Sanitaria** — 64 materias, 577 grupos, 844 sesiones (con estimación de docente probable en 320 grupos basada en `2026-1` y `2026-2`).
  - **Ingeniería Electrónica** — 59 materias, 468 grupos, 683 sesiones (con estimación de docente probable en 201 grupos basada en `2026-1` y `2026-2`).
  - **Derecho** — 72 materias, 546 grupos, 599 sesiones (con estimación de docente probable en 302 grupos basada en `2026-1` y `2026-2`).
  - **Ingeniería Agroindustrial** — 66 materias, 529 grupos, 771 sesiones (con estimación de docente probable en 268 grupos basada en `2026-1` y `2026-2`, créditos en 64/66 materias).
  - **Comercio Internacional** — 50 materias, 410 grupos, 596 sesiones (con estimación de docente probable en 234 grupos basada en `2026-1` y `2026-2`, créditos en 50/50 materias).
- **Búsqueda y filtros en el panel lateral (armado manual)**:
  - Busca por **código, nombre de materia o profesor / `C.C.`** (si escribes un profesor, filtra directo sus grupos).
  - Marca materias con **★** para crear tu lista **`★ Ver`** y ver solo las materias que quieres comparar manualmente (guardada por carrera en `localStorage`).
  - Panel desplegable **Filtros**: días permitidos, franja horaria, **solo grupos sin choques con lo elegido**, **solo un profesor** y **excluir un profesor**.
- **Auto-armado de horario** (botón **Auto-armar**):
  - Elige solo las materias que necesitas (o importa con un clic desde **`★ Ver`** o **`Elegidas`**).
  - Filtra por **días permitidos** (`Lun`–`Dom`), **rango de horas** (`06:00`–`22:00`) y **franja bloqueada** opcional (ej. almuerzo o trabajo).
  - **Prioriza o exige un profesor por materia** (modo *Preferir* con ranking prioritario o *Obligatorio*), validando contradicciones si el mismo profesor está deseado y excluido a la vez.
  - **Excluye profesores** (publicados o probables, cuando la carrera tiene historial).
  - Evita choques de horario (opcional) y prioriza resultados por **menos huecos (más compacto)**, **menos días en campus**, **terminar más temprano** o **entrar más tarde**.
  - Muestra vista previa semanal en miniatura, métricas por opción (incluyendo `★ X/Y prof. pref.`) y botón **Aplicar** en un clic.
  - Si no hay combinaciones posibles, indica exactamente qué materia o filtro está bloqueando.
- **Calendario compacto y dinámico**:
  - Ajusta automáticamente el rango vertical a tus materias (sin recortar clases de `06:00` ni nocturnas hasta `22:00`).
  - Alterna entre vista **Compacto** y **Normal**.
  - Detecta y resalta choques en vivo.
  - Vista **móvil** con barra inferior (`Materias` / `Horario` / `Auto-armar`), soporte de `safe-area` para iPhone/Android y columna de horas fija al deslizar.
- **Tema oscuro / claro personalizable**:
  - Botón en el encabezado para alternar entre **modo oscuro** (*Tinta & Cobalto*) y **modo claro** (*Papel & Tinta*), guardado automáticamente en `localStorage`.
  - Aplica de inmediato a toda la interfaz (escritorio y móvil) y también al PDF exportado.
- **Exportar e importar PDF (vectorial puro, 100 % local)**:
  - **Exportar**: diseño horizontal (`landscape`) que hereda el **tema activo (oscuro o claro)** de borde a borde, colores sólidos 100 % vectoriales (sin pixelación al hacer zoom), escala automática para caber en **una sola página**, leyenda compacta y código de referencia incrustado (`REF-UPC1`).
  - **Importar PDF guardado**: botón **Importar** (o arrastrar y soltar el `.pdf` sobre la ventana) para restaurar automáticamente carrera, materias y grupos desde un PDF exportado por esta app — incluye compatibilidad con PDFs anteriores, detección de grupos eliminados en la oferta actual y botón **Deshacer**.

## Activar GitHub Pages

1. Sube este repositorio a GitHub en la rama `main`:
   ```bash
   git add .
   git commit -m "App de horarios UPC 2027-1 multicarrera con auto-armado"
   git remote add origin https://github.com/<tu-usuario>/<tu-repo>.git
   git push -u origin main
   ```
2. En GitHub, entra a **Settings → Pages**.
3. En **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / `/ (root)`
4. Guarda los cambios. En ~1 minuto quedará disponible en:
   `https://<tu-usuario>.github.io/<tu-repo>/`

El archivo `.nojekyll` ya está incluido para evitar procesamiento innecesario de GitHub Pages.

## Cómo actualizar la oferta antes del 1 de febrero

Cuando Academusoft actualice algún horario `.txt` (código fuente del marco de *"Consultar Horario por Programa"*), ejecuta desde la raíz del repo:

```bash
# Reemplazar una carrera, ver qué cambió (diff) y regenerar todo:
node actualizar.js sistemas "ruta/nuevo-sistemas.txt"
node actualizar.js artes "ruta/nuevo-arte.txt"
node actualizar.js contaduria "ruta/nuevo-contaduria.txt"
node actualizar.js ambiental "ruta/nuevo-ambiental.txt"
node actualizar.js electronica "ruta/nuevo-electronica.txt"
node actualizar.js derecho "ruta/nuevo-derecho.txt"
node actualizar.js agroindustrial "ruta/nuevo-agroindustrial.txt"
node actualizar.js comercio "ruta/nuevo-comercio.txt"

# O regenerar todas las carreras ya guardadas:
node actualizar.js

# Cargar créditos desde el TXT/HTML de "Consultar Pensum" de Academusoft:
node parse_pensum.js "pensum ing de sistemas" sistemas
node actualizar.js
```

`actualizar.js` se encarga de:
- Detectar automáticamente el período desde las fechas del archivo.
- Evitar por error cargar un archivo idéntico al de otra carrera (control SHA-256).
- Mostrar el **diff** frente a la versión anterior (materias/grupos nuevos, quitados, modificados y docentes ya publicados).
- Regenerar `horarios.js`, `horarios.json`, `docentes.js` (si la carrera tiene `historial/`) y `carreras.js`.

Luego solo haces `git add . && git commit -m "Actualizar oferta 2027-1" && git push` y GitHub Pages se actualiza automáticamente.

## Docente probable (las 8 carreras)

Mientras Academusoft no publique los docentes definitivos de `2027-1`, los grupos propios de **Ingeniería de Sistemas**, **Licenciatura en Artes**, **Contaduría Pública**, **Ingeniería Ambiental y Sanitaria**, **Ingeniería Electrónica**, **Derecho**, **Ingeniería Agroindustrial** y **Comercio Internacional** muestran una estimación calculada con sus historiales de `2026-1` y `2026-2`:

- Todos los semestres en `historial/` pesan por igual.
- Señal principal: **mismo grupo + mismo horario** en la misma materia. Si solo coincide el horario o el nombre del grupo, pesa menos. Si cambió el docente entre semestres, muestra hasta dos candidatos.
- Las materias transversales `UPC*` sin docente asignado no se estiman (si ya traen docente real, sí se muestran).
- Cuando una cédula no aparece en el índice de los PDF, se muestra como `C.C. ...`.
- En cuanto `MATERIAS.txt` traiga docentes publicados, pasan a mostrarse como **`Prof.: Nombre`** sin porcentaje.

### Agregar un semestre terminado al historial

```bash
# 1. Convierte el .txt del semestre terminado (con cédulas):
node parser.js semestre.txt historial/2027-1.json

# 2. (Opcional) Actualiza nombres.json desde el PDF con el índice de docentes (requiere pdftotext):
python3 tools/extraer_nombres.py semestre.pdf
# Para otra carrera (ej. Artes):
python3 tools/extraer_nombres.py --out carreras/artes/historial/nombres.json "arte 2026-1 pdf.pdf" "arte 2026-2 pdf.pdf"

# 3. Regenera todo:
node actualizar.js
```

## Estructura del proyecto

| Archivo / carpeta | Descripción |
| --- | --- |
| `index.html` | App web completa (desktop, Android/iPhone, auto-armado e impresión PDF) |
| `actualizar.js` | Actualizador único multicarrera con diff y control anti-duplicados |
| `carreras.js` | Registro generado de carreras activas para el selector |
| `parser.js` | Parser HTML de Academusoft (soporta códigos con guión como `SS-INF1`) |
| `predictor.js` | Cálculo de docente probable |
| `MATERIAS.txt`, `horarios.js/json`, `docentes.js`, `historial/` | Datos e historial de Ingeniería de Sistemas |
| `carreras/artes/` | Datos e historial de Licenciatura en Artes |
| `carreras/contaduria/` | Datos e historial de Contaduría Pública |
| `carreras/ambiental/` | Datos e historial de Ingeniería Ambiental y Sanitaria |
| `carreras/electronica/` | Datos e historial de Ingeniería Electrónica |
| `carreras/derecho/` | Datos e historial de Derecho |
| `carreras/agroindustrial/` | Datos e historial de Ingeniería Agroindustrial |
| `carreras/comercio/` | Datos e historial de Comercio Internacional |
| `tools/extraer_nombres.py` | Extrae `cédula → nombre` desde los PDF oficiales |
| `.nojekyll`, `.gitignore` | Configuración lista para GitHub Pages y limpieza de archivos crudos |

> **Nota:** los archivos `.pdf` y los `.txt` crudos sueltos están en `.gitignore` para no subirlos por accidente al repositorio público.
