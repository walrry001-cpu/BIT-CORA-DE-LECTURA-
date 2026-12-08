// Backend de "Mi Bitácora Lectora". Pegar en Extensiones > Apps Script de una hoja de Google.
const HOJAS = {
  Estudiantes: ['codigo','pin','nombre'],
  Lecturas: ['id','fecha','codigo','periodo','titulo','autor','minutos','terminado','reflexion','reto','autoevaluacion','comentario'],
  Libros: ['titulo','autor','prestado_a','fecha_prestamo'],
  Config: ['clave','valor']
};

// Ejecutar UNA sola vez desde el editor.
function instalar() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(HOJAS).forEach(n => {
    const h = ss.getSheetByName(n) || ss.insertSheet(n);
    if (h.getLastRow() === 0) h.appendRow(HOJAS[n]);
  });
  const e = ss.getSheetByName('Estudiantes');
  if (e.getLastRow() === 1)
    for (let i = 1; i <= 29; i++)
      e.appendRow(['E' + ('0' + i).slice(-2), String(Math.floor(1000 + Math.random() * 9000)), '']);
  const c = ss.getSheetByName('Config');
  if (c.getLastRow() === 1) c.appendRow(['clave_docente', Utilities.getUuid().slice(0, 8)]);
}

const hoja = n => SpreadsheetApp.getActive().getSheetByName(n);
const filas = n => hoja(n).getDataRange().getDisplayValues().slice(1)
  .map(f => Object.fromEntries(HOJAS[n].map((k, i) => [k, f[i]])));
// Evita que un texto se interprete como fórmula
const limpio = (v, max) => { const s = String(v || '').slice(0, max || 600); return /^[=+\-@]/.test(s) ? "'" + s : s; };
const hoy = () => Utilities.formatDate(new Date(), 'America/Lima', 'yyyy-MM-dd');

function doPost(ev) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    return salida(atender(JSON.parse(ev.postData.contents)));
  } catch (err) {
    return salida({ error: 'No se pudo procesar. Intenta otra vez.' });
  } finally {
    lock.releaseLock();
  }
}
const salida = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function atender(p) {
  const docente = p.clave && filas('Config').some(c => c.clave === 'clave_docente' && c.valor === p.clave);
  const alumno = p.codigo && filas('Estudiantes').find(e => e.codigo === String(p.codigo).toUpperCase() && e.pin === String(p.pin));

  if (alumno) {
    if (p.accion === 'guardar') {
      if (!String(p.titulo || '').trim()) return { error: 'Falta el título.' };
      hoja('Lecturas').appendRow([Utilities.getUuid(), hoy(), alumno.codigo,
        p.periodo === 'Vacaciones' ? 'Vacaciones' : 'Año escolar',
        limpio(p.titulo, 150), limpio(p.autor, 100), Number(p.minutos) || 0, p.terminado ? 'Sí' : 'No',
        limpio(p.reflexion), limpio(p.reto), limpio(p.autoevaluacion, 50), '']);
    }
    return { lecturas: filas('Lecturas').filter(l => l.codigo === alumno.codigo),
      libros: filas('Libros').map(b => ({ titulo: b.titulo, autor: b.autor, disponible: !b.prestado_a })) };
  }

  if (docente) {
    if (p.accion === 'comentar') {
      const i = filas('Lecturas').findIndex(l => l.id === p.id);
      if (i >= 0) hoja('Lecturas').getRange(i + 2, 12).setValue(limpio(p.comentario));
    }
    return { docente: true, estudiantes: filas('Estudiantes').map(e => ({ codigo: e.codigo, nombre: e.nombre })),
      lecturas: filas('Lecturas') };
  }
  return { error: 'Código, PIN o clave incorrectos.' };
}
