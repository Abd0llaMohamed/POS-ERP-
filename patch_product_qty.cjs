const fs = require('fs');
let fileController = 'src/controllers/productController.ts';
let contentC = fs.readFileSync(fileController, 'utf8');

// Include quantity in update
contentC = contentC.replace(
  "const { barcode, name, category_id, supplier_id, cost_price, wholesale_price, retail_price, min_stock_level, expiry_date } = req.body;",
  "const { barcode, name, category_id, supplier_id, cost_price, wholesale_price, retail_price, min_stock_level, expiry_date, quantity } = req.body;"
);

contentC = contentC.replace(
  "// We intentionally exclude 'quantity' from simple updates. Quantity should be updated via Inventory Ledger.",
  "// User requested full edit capability including quantity."
);

contentC = contentC.replace(
  "SET barcode = $1, name = $2, category_id = $3, supplier_id = $4, cost_price = $5, wholesale_price = $6, retail_price = $7, min_stock_level = $8, expiry_date = $9, updated_at = CURRENT_TIMESTAMP",
  "SET barcode = $1, name = $2, category_id = $3, supplier_id = $4, cost_price = $5, wholesale_price = $6, retail_price = $7, min_stock_level = $8, expiry_date = $9, quantity = COALESCE($11, quantity), updated_at = CURRENT_TIMESTAMP"
);

contentC = contentC.replace(
  "[barcode, name, category_id || null, supplier_id || null, cost_price, wholesale_price, retail_price, min_stock_level, expiry_date || null, id]",
  "[barcode, name, category_id || null, supplier_id || null, cost_price, wholesale_price, retail_price, min_stock_level, expiry_date || null, id, quantity]"
);

fs.writeFileSync(fileController, contentC);


let fileUI = 'src/pages/admin/Products.tsx';
let contentUI = fs.readFileSync(fileUI, 'utf8');

// Enable quantity input
contentUI = contentUI.replace(
  "<label className=\"block text-xs font-medium text-gray-700 mb-1\">الكمية الافتتاحية {editingProduct && '(لا يمكن تعديلها من هنا، استخدم التسوية)'}</label>",
  "<label className=\"block text-xs font-medium text-gray-700 mb-1\">الكمية في المخزون *</label>"
);

contentUI = contentUI.replace(
  "disabled={!!editingProduct}",
  ""
);
contentUI = contentUI.replace(
  "className=\"w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100\"",
  "className=\"w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none\""
);

fs.writeFileSync(fileUI, contentUI);

