const fs = require('fs');
let file = 'src/controllers/analyticsController.ts';
let content = fs.readFileSync(file, 'utf8');

const newLowStockQuery = `
    const lowStockRes = await query(\`
      SELECT product_id, name, barcode, quantity, min_stock_level
      FROM products 
      WHERE quantity <= min_stock_level
      ORDER BY quantity ASC
    \`);
`;

content = content.replace(
  /const lowStockRes = await query\(`[\s\S]*?`\);/,
  newLowStockQuery.trim()
);

content = content.replace(
  "lowStockCount: parseInt(lowStockRes.rows[0].count) || 0,",
  "lowStockProducts: lowStockRes.rows,"
);

fs.writeFileSync(file, content);
