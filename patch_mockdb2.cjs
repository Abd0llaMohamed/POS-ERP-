const fs = require('fs');
let file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "if (text.includes('UPDATE products')) {",
  "if (text.includes('UPDATE products SET quantity = quantity - $1')) {\n        const qtyToDeduct = params?.[0];\n        const pId = params?.[1];\n        const product = mockProducts.find(p => p.product_id === pId);\n        if (product) product.quantity -= qtyToDeduct;\n        return { rowCount: 1, rows: [] };\n      }\n\n      if (text.includes('UPDATE products') && !text.includes('quantity - $1')) {"
);

// We need to remove the other one to avoid duplication, but we just added a check to the generic one so it shouldn't matter as much, but let's just do that.
// Let's actually just modify the generic one to `if (text.startsWith('UPDATE products SET barcode'))` or something, or `if (text.includes('UPDATE products') && !text.includes('SET quantity'))`
