const fs = require('fs');
let file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

// Replace the old COUNT(*) mock query with the new SELECT product_id... query
const oldMockQuery = `if (text.includes('SELECT COUNT(*) as count FROM products WHERE quantity <= min_stock_level')) {
        const count = mockProducts.filter(p => p.quantity <= p.min_stock_level).length;
        return { rowCount: 1, rows: [{ count }] };
      }`;

const newMockQuery = `if (text.includes('SELECT product_id, name, barcode, quantity, min_stock_level')) {
        const lowStock = mockProducts.filter(p => p.quantity <= p.min_stock_level);
        return { rowCount: lowStock.length, rows: lowStock };
      }`;

content = content.replace(oldMockQuery, newMockQuery);

// Add a dummy product that is low on stock to ensure the UI shows it.
if (!content.includes('low-stock-product')) {
  const insertDummyLowStock = `
  mockProducts.push({
    product_id: 'low-stock-product',
    name: 'منتج قارب على النفاذ',
    barcode: '888888888',
    category_id: null,
    supplier_id: null,
    cost_price: 10,
    wholesale_price: 12,
    retail_price: 15,
    quantity: 2,
    min_stock_level: 5,
    expiry_date: null
  });`;
  
  content = content.replace('initMockProducts();', insertDummyLowStock + '\\ninitMockProducts();');
}

fs.writeFileSync(file, content);
