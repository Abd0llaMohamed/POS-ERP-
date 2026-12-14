const fs = require('fs');
let routesFile = 'src/routes/purchaseRoutes.ts';
let routesCode = fs.readFileSync(routesFile, 'utf8');

routesCode = routesCode.replace(
  'createSupplier,',
  'createSupplier,\n   updateSupplier,'
);

fs.writeFileSync(routesFile, routesCode);
