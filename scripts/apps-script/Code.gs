// Backend gratuito (sin servidor propio) para las escrituras del "Programa de
// Mitigación del Riesgo Eléctrico" (Anexos 1, 2 y 3) contra el Google Sheet.
// Hojas requeridas: Ordenes, EspesorColumnas, ComprobacionID, MedicionesPAT y
// Usuarios, con los encabezados definidos en ANEXOS / ORDENES_FIELDS. Pegar
// este código en un proyecto de Apps Script vinculado a esa planilla y
// desplegarlo como Web App (acceso "Cualquier usuario"). Mismo patrón que
// tableros_alumbrado_publico/scripts/apps-script/Code.gs.
//
// Reemplazar por el mismo Client ID que va en NEXT_PUBLIC_GOOGLE_CLIENT_ID.
var CLIENT_ID = '668667568352-s05cjvvihio58qc5i1n1h4hihg81o7p6.apps.googleusercontent.com';

// Carpeta de Drive donde se guardan las fotos de los tableros (Anexo 2).
// Crearla, pegar acá su ID (el final de la URL de la carpeta) y compartirla
// como corresponda: las fotos heredan los permisos de la carpeta, el script
// no los modifica. Al volver a desplegar, Google pide autorizar el acceso a
// Drive.
var FOTOS_FOLDER_ID = '';
var FOTO_MAX_BASE64 = 8 * 1024 * 1024; // el cliente ya comprime: es solo un tope
var FOTO_MIMES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

var SHEET_ORDENES = 'Ordenes';
var SHEET_USUARIOS = 'Usuarios';

// Hojas de datos de los anexos. Cada una tiene como primera columna "id" y,
// salvo Ordenes, "orden_servicio_id". El orden de los campos define el orden
// de las columnas de la hoja (fila 1 = encabezados con estos mismos nombres).
var ANEXOS = {
  espesores: {
    sheet: 'EspesorColumnas',
    fields: ['id', 'orden_servicio_id', 'tablero_nro', 'columna_nro', 'fila', 'pos_1', 'pos_2', 'pos_3', 'pos_4'],
  },
  ids: {
    sheet: 'ComprobacionID',
    fields: [
      'id', 'orden_servicio_id', 'fecha', 'zona', 'tablero_nro', 'calle', 'altura', 'plaza_parque',
      'id_nro', 'detalle_id', 'i_diferencial_ma', 'prueba1_x1_ms', 'prueba2_ma', 'prueba2_ms', 'prueba5_x5_ms',
      'observaciones', 'foto_tablero_url',
    ],
  },
  pat: {
    sheet: 'MedicionesPAT',
    fields: [
      'id', 'orden_servicio_id', 'tablero_nro', 'columna_nro', 'medicion_ohm', 'medicion_final_ohm',
      'fecha_medicion', 'observaciones', 'total_jabalinas',
    ],
  },
};
var ORDENES_FIELDS = ['id', 'orden_de_servicio', 'empresa', 'created_by', 'created_at'];

function doGet() {
  return jsonResponse({ ok: true, message: 'Apps Script de Mitigación del Riesgo Eléctrico activo.' });
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var email = verifyIdToken(body.idToken);
    var role = getRole(email);

    if (body.action === 'create_orden') {
      return jsonResponse({ ok: true, id: createOrden(email, body.orden, body) });
    }
    if (body.action === 'add_registros') {
      addRegistros(email, role, body.orden_servicio_id, body);
      return jsonResponse({ ok: true, id: Number(body.orden_servicio_id) });
    }
    if (body.action === 'delete_registro') {
      deleteRegistro(email, role, body.anexo, body.id);
      return jsonResponse({ ok: true });
    }
    return jsonResponse({ ok: false, error: 'Acción inválida.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err.message || err) });
  }
}

// Valida el JWT de Google Sign-In contra los servidores de Google (no confía
// en el email que mande el cliente sin verificar) y devuelve el email
// verificado y en minúsculas.
function verifyIdToken(idToken) {
  if (!idToken) throw new Error('Falta la sesión. Volvé a iniciar sesión con Google.');

  var res = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true }
  );
  var info = JSON.parse(res.getContentText());

  if (info.error) throw new Error('Tu sesión venció. Volvé a iniciar sesión con Google.');
  if (info.aud !== CLIENT_ID) throw new Error('Token de otra aplicación (Client ID no coincide).');
  if (!info.email || info.email_verified !== 'true') throw new Error('Email de Google no verificado.');

  return info.email.toLowerCase();
}

// Busca el email en la hoja "Usuarios" (columnas Email, Role) y devuelve el
// rol. Si no está en la hoja, no tiene acceso a la app.
function getRole(email) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_USUARIOS);
  var values = sheet.getDataRange().getValues();
  var header = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var emailIdx = header.indexOf('email');
  var roleIdx = header.indexOf('role');

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][emailIdx]).trim().toLowerCase() === email) {
      return String(values[i][roleIdx] || 'user').trim().toLowerCase();
    }
  }
  throw new Error('Tu cuenta no tiene acceso. Pedile a un administrador que te agregue a la hoja "Usuarios".');
}

// Los ids son autoincrementales calculados a mano (no hay secuencia como en
// una base de datos real): toma el máximo id existente en la columna A y le
// suma 1.
function nextId(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 1;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().map(function (r) { return Number(r[0]) || 0; });
  return Math.max.apply(null, ids) + 1;
}

// Agrega una fila de texto plano: se fuerza el formato "@" antes de escribir
// para que Sheets no convierta fechas ("2026-07-13" -> Date), alturas o
// números de columna ("2921/00") ni los números con coma decimal.
function appendTextRow(sheet, values) {
  var row = sheet.getLastRow() + 1;
  var range = sheet.getRange(row, 1, 1, values.length);
  range.setNumberFormat('@');
  range.setValues([values.map(function (v) { return v === null || v === undefined ? '' : String(v); })]);
}

function appendRegistros(ss, anexoKey, ordenId, registros) {
  var anexo = ANEXOS[anexoKey];
  var sheet = ss.getSheetByName(anexo.sheet);
  var next = nextId(sheet);
  (registros || []).forEach(function (r) {
    var values = anexo.fields.map(function (field) {
      if (field === 'id') return next;
      if (field === 'orden_servicio_id') return ordenId;
      return r[field];
    });
    appendTextRow(sheet, values);
    next++;
  });
}

// Sube cada foto (base64) a la carpeta de fotos y devuelve { clave: url }. Se
// hace antes de escribir en el Sheet: si una subida falla, no se guarda nada.
function subirFotos(fotos) {
  var urls = {};
  if (!fotos || !fotos.length) return urls;
  if (!FOTOS_FOLDER_ID) throw new Error('Falta configurar FOTOS_FOLDER_ID en el Apps Script para guardar fotos.');
  var folder = DriveApp.getFolderById(FOTOS_FOLDER_ID);

  fotos.forEach(function (f) {
    var ext = FOTO_MIMES[f.mime];
    if (!ext) throw new Error('Formato de foto no admitido.');
    if (!f.data || f.data.length > FOTO_MAX_BASE64) throw new Error('La foto es demasiado grande.');
    var name = 'tablero_' + new Date().getTime() + '_' + Math.floor(Math.random() * 1e6) + '.' + ext;
    var blob = Utilities.newBlob(Utilities.base64Decode(f.data), f.mime, name);
    urls[f.key] = folder.createFile(blob).getUrl();
  });
  return urls;
}

// Reemplaza la referencia foto_key de cada ID por la URL de la foto subida.
function aplicarFotos(body) {
  var urls = subirFotos(body.fotos);
  (body.ids || []).forEach(function (r) {
    r.foto_tablero_url = r.foto_key ? urls[r.foto_key] || '' : '';
  });
}

function appendAnexos(ss, ordenId, body) {
  appendRegistros(ss, 'espesores', ordenId, body.espesores);
  appendRegistros(ss, 'ids', ordenId, body.ids);
  appendRegistros(ss, 'pat', ordenId, body.pat);
}

// Crea la orden (cabecera) y, en la misma llamada, los registros de los
// anexos 1, 2 y 3 que se hayan cargado (body.espesores / body.ids / body.pat).
function createOrden(email, orden, body) {
  aplicarFotos(body);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ordenesSheet = ss.getSheetByName(SHEET_ORDENES);
  var ordenId = nextId(ordenesSheet);
  var now = new Date().toISOString();

  appendTextRow(ordenesSheet, ORDENES_FIELDS.map(function (field) {
    if (field === 'id') return ordenId;
    if (field === 'created_by') return email;
    if (field === 'created_at') return now;
    return orden[field];
  }));

  appendAnexos(ss, ordenId, body);
  return ordenId;
}

// Agrega registros de anexos a una orden ya existente. Solo un admin o quien
// creó la orden puede (mismo criterio que para borrar).
function addRegistros(email, role, ordenId, body) {
  var creador = getOrdenCreatedBy(ordenId);
  if (creador === null) throw new Error('No se encontró la orden de servicio.');
  if (role !== 'admin' && creador !== email) {
    throw new Error('No tenés permiso para agregar registros a esta orden.');
  }
  aplicarFotos(body);
  appendAnexos(SpreadsheetApp.getActiveSpreadsheet(), ordenId, body);
}

function getOrdenCreatedBy(ordenId) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ORDENES);
  var values = sheet.getDataRange().getValues();
  var header = values[0];
  var idIdx = header.indexOf('id');
  var createdByIdx = header.indexOf('created_by');

  for (var i = 1; i < values.length; i++) {
    if (Number(values[i][idIdx]) === Number(ordenId)) {
      return String(values[i][createdByIdx] || '').trim().toLowerCase();
    }
  }
  return null;
}

// Elimina una fila de un anexo. Solo un admin o quien creó la orden puede.
function deleteRegistro(email, role, anexoKey, id) {
  var anexo = ANEXOS[anexoKey];
  if (!anexo) throw new Error('Anexo inválido.');

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(anexo.sheet);
  var values = sheet.getDataRange().getValues();
  var header = values[0];
  var idIdx = header.indexOf('id');
  var ordenIdIdx = header.indexOf('orden_servicio_id');

  for (var i = 1; i < values.length; i++) {
    if (Number(values[i][idIdx]) === Number(id)) {
      if (role !== 'admin' && getOrdenCreatedBy(values[i][ordenIdIdx]) !== email) {
        throw new Error('No tenés permiso para eliminar este registro.');
      }
      sheet.deleteRow(i + 1);
      return;
    }
  }
  throw new Error('No se encontró el registro con id ' + id + '.');
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
