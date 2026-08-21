// ========================================================
// 1. CONFIGURACIÓN DEL SERVIDOR
// ========================================================
function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('InventPro POS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ========================================================
// 2. OBTENER DATOS DEL USUARIO (GMAIL)
// ========================================================
function getUserInfo() {
  var email = Session.getActiveUser().getEmail();
  if (!email) return { email: 'demo@inventpro.com', name: 'Demo' };
  return { 
    email: email, 
    name: email.split('@')[0] 
  };
}

// ========================================================
// 3. ASEGURAR HOJAS Y ENCABEZADOS (CREAR SI NO EXISTEN)
// ========================================================
function ensureSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetsConfig = {
    'Productos': ['id','code','name','category','price','stock','minStock'],
    'Proveedores': ['id','name','contact','phone','email'],
    'Compras': ['id','productCode','productName','quantity','purchaseDate','deliveryDate','unitPrice','totalPrice','supplier'],
    'Ventas': ['id','productCode','productName','quantity','saleDate','unitPrice','totalPrice','paymentMethod','customer'],
    'Auditoria': ['id','action','entity','detail','user','timestamp'],
    'Promociones': ['id','name','productCodes','comboPrice','active']
  };
  Object.keys(sheetsConfig).forEach(function(name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.appendRow(sheetsConfig[name]);
    }
  });
  return true;
}

// ========================================================
// 4. LEER TODAS LAS TABLAS DE EXCEL
// ========================================================
function getAllData() {
  ensureSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  function readSheet(sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];
    var data = sheet.getDataRange().getValues();
    if (data.length < 2) return [];
    var headers = data[0];
    var rows = data.slice(1);
    return rows.map(function(row) {
      var obj = {};
      headers.forEach(function(h, i) {
        var key = String(h).trim();
        obj[key] = row[i] !== undefined ? row[i] : '';
      });
      return obj;
    });
  }

  return {
    products: readSheet('Productos'),
    suppliers: readSheet('Proveedores'),
    purchases: readSheet('Compras'),
    sales: readSheet('Ventas'),
    audit: readSheet('Auditoria'),
    promotions: readSheet('Promociones')
  };
}

// ========================================================
// 5. GUARDAR DATOS (VENTAS, COMPRAS, AUDITORÍA, ETC)
// ========================================================
function saveSale(saleData) {
  ensureSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Ventas');
  sheet.appendRow([
    saleData.id,
    saleData.productCode,
    saleData.productName,
    saleData.quantity,
    saleData.saleDate,
    saleData.unitPrice,
    saleData.totalPrice,
    saleData.paymentMethod,
    saleData.customer
  ]);
  updateProductStock(saleData.productCode, -saleData.quantity);
  saveAudit({
    id: 'a' + Date.now(),
    action: 'CREATE',
    entity: 'Venta',
    detail: saleData.productName + ' x' + saleData.quantity + ' - $' + saleData.totalPrice.toFixed(2),
    user: Session.getActiveUser().getEmail(),
    timestamp: new Date().toLocaleString()
  });
  return true;
}

function savePurchase(purchaseData) {
  ensureSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Compras');
  sheet.appendRow([
    purchaseData.id,
    purchaseData.productCode,
    purchaseData.productName,
    purchaseData.quantity,
    purchaseData.purchaseDate,
    purchaseData.deliveryDate,
    purchaseData.unitPrice,
    purchaseData.totalPrice,
    purchaseData.supplier
  ]);
  updateProductStock(purchaseData.productCode, purchaseData.quantity);
  saveAudit({
    id: 'a' + Date.now(),
    action: 'CREATE',
    entity: 'Compra',
    detail: purchaseData.productName + ' x' + purchaseData.quantity + ' - $' + purchaseData.totalPrice.toFixed(2),
    user: Session.getActiveUser().getEmail(),
    timestamp: new Date().toLocaleString()
  });
  return true;
}

function saveAudit(auditData) {
  ensureSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Auditoria');
  sheet.appendRow([
    auditData.id,
    auditData.action,
    auditData.entity,
    auditData.detail,
    auditData.user,
    auditData.timestamp
  ]);
  return true;
}

function saveProduct(productData) {
  ensureSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Productos');
  sheet.appendRow([
    productData.id,
    productData.code,
    productData.name,
    productData.category,
    productData.price,
    productData.stock,
    productData.minStock
  ]);
  saveAudit({
    id: 'a' + Date.now(),
    action: 'CREATE',
    entity: 'Producto',
    detail: productData.name + ' (' + productData.code + ')',
    user: Session.getActiveUser().getEmail(),
    timestamp: new Date().toLocaleString()
  });
  return true;
}

function saveSupplier(supplierData) {
  ensureSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Proveedores');
  sheet.appendRow([
    supplierData.id,
    supplierData.name,
    supplierData.contact,
    supplierData.phone,
    supplierData.email
  ]);
  saveAudit({
    id: 'a' + Date.now(),
    action: 'CREATE',
    entity: 'Proveedor',
    detail: supplierData.name,
    user: Session.getActiveUser().getEmail(),
    timestamp: new Date().toLocaleString()
  });
  return true;
}

function savePromotion(promotionData) {
  ensureSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Promociones');
  sheet.appendRow([
    promotionData.id,
    promotionData.name,
    promotionData.productCodes.join(','),
    promotionData.comboPrice,
    promotionData.active
  ]);
  saveAudit({
    id: 'a' + Date.now(),
    action: 'CREATE',
    entity: 'Promoción',
    detail: promotionData.name,
    user: Session.getActiveUser().getEmail(),
    timestamp: new Date().toLocaleString()
  });
  return true;
}

// ========================================================
// 6. ACTUALIZAR STOCK DE PRODUCTO
// ========================================================
function updateProductStock(productCode, delta) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Productos');
  if (!sheet) return false;
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var colCode = headers.indexOf('code') + 1;
  var colStock = headers.indexOf('stock') + 1;
  if (colCode === 0 || colStock === 0) return false;
  
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][colCode-1]) === String(productCode)) {
      var currentStock = Number(data[i][colStock-1]) || 0;
      var newStock = currentStock + delta;
      if (newStock < 0) newStock = 0;
      sheet.getRange(i+1, colStock).setValue(newStock);
      return true;
    }
  }
  return false;
}

// ========================================================
// 7. FUNCIONES PARA ELIMINAR (OPCIONAL)
// ========================================================
function deleteSale(saleId) {
  // Implementar si se desea
  return true;
}