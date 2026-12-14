const fs = require('fs');
let routesFile = 'src/routes/purchaseRoutes.ts';
let routesCode = fs.readFileSync(routesFile, 'utf8');

if (!routesCode.includes('updateSupplier')) {
  // It wasn't imported properly because my previous replace might have failed.
  // Wait, the error is TS2304: Cannot find name 'updateSupplier'.
}
// Let's just forcefully replace the import block.
routesCode = routesCode.replace(
  'createSupplier,\n   getPurchaseOrders',
  'createSupplier,\n   updateSupplier,\n   getPurchaseOrders'
);
// Let's check the actual content of purchaseRoutes.ts
fs.writeFileSync('temp_check.txt', routesCode);
