const fs = require('fs');
const file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

// Ensure there is at least one expiring product for preview
if (!content.includes('expiring-product')) {
  content = content.replace(
    /let mockProducts: any\[\] = \[\];/,
    `let mockProducts: any[] = [];
const initMockProducts = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30); // expires in 30 days
  mockProducts.push({
    product_id: 'expiring-product',
    name: 'منتج قارب على الانتهاء',
    barcode: '999999999',
    category_id: null,
    supplier_id: null,
    cost_price: 10,
    wholesale_price: 12,
    retail_price: 15,
    quantity: 50,
    min_stock_level: 5,
    expiry_date: d.toISOString()
  });
};
initMockProducts();
`
  );
  fs.writeFileSync(file, content);
}
