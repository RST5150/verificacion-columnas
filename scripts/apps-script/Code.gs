// Backend gratuito (sin servidor propio) para las escrituras del "Programa de
// Mitigación del Riesgo Eléctrico" (Anexos 1, 2 y 3) contra el Google Sheet.
// Hojas requeridas: Ordenes, EspesorColumnas, ComprobacionID, MedicionesPAT y
// Usuarios, con los encabezados definidos en ANEXOS / ORDENES_FIELDS. Pegar este código en un proyecto de
// Apps Script vinculado a esa planilla y desplegarlo como Web App (acceso
// "Cualquier usuario"). Mismo patrón que
// tableros_alumbrado_publico/scripts/apps-script/Code.gs.
//
// Reemplazar por el mismo Client ID que va en NEXT_PUBLIC_GOOGLE_CLIENT_ID.
var CLIENT_ID = '668667568352-s05cjvvihio58qc5i1n1h4hihg81o7p6.apps.googleusercontent.com';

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
      'id_nro', 'detalle_id', 'prueba1_x1_ms', 'prueba2_autorampa', 'paso_prueba', 'observaciones',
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

function boolToText(v) {
  if (v === true) return 'true';
  if (v === false) return 'false';
  return '';
}

function appendRegistros(ss, anexoKey, ordenId, registros) {
  var anexo = ANEXOS[anexoKey];
  var sheet = ss.getSheetByName(anexo.sheet);
  var next = nextId(sheet);
  (registros || []).forEach(function (r) {
    var values = anexo.fields.map(function (field) {
      if (field === 'id') return next;
      if (field === 'orden_servicio_id') return ordenId;
      if (field === 'paso_prueba') return boolToText(r[field]);
      return r[field];
    });
    appendTextRow(sheet, values);
    next++;
  });
}

// Crea la orden (cabecera) y, en la misma llamada, los registros de los
// anexos 1, 2 y 3 que se hayan cargado (body.espesores / body.ids / body.pat).
function createOrden(email, orden, body) {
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

  appendRegistros(ss, 'espesores', ordenId, body.espesores);
  appendRegistros(ss, 'ids', ordenId, body.ids);
  appendRegistros(ss, 'pat', ordenId, body.pat);

  return ordenId;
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
