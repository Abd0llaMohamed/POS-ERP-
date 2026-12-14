const fs = require('fs');
const file = 'src/controllers/analyticsController.ts';
let content = fs.readFileSync(file, 'utf8');

// The field is actually min_stock_level, not min_quantity in the DB! Let's check DB schema.
// Schema: min_stock_level DECIMAL(12, 3) NOT NULL DEFAULT 5.000
// Wait, the current query says quantity <= min_quantity. That's a bug in analyticsController!
content = content.replace('quantity <= min_quantity', 'quantity <= min_stock_level');

const expiringQuery = `
    // Expiring products (within 2 months)
    const expiringRes = await query(\`
      SELECT product_id, name, barcode, expiry_date, quantity
      FROM products
      WHERE expiry_date IS NOT NULL 
        AND expiry_date <= CURRENT_DATE + INTERVAL '2 months'
        AND quantity > 0
      ORDER BY expiry_date ASC
    \`);
`;

const resJson = `    res.json({
      salesToday: parseFloat(salesTodayRes.rows[0].total) || 0,
      salesMonth: parseFloat(monthRes.rows[0].total_sales) || 0,
      cogsMonth: parseFloat(monthRes.rows[0].total_cogs) || 0,
      expensesMonth: parseFloat(expMonthRes.rows[0].total) || 0,
      lowStockCount: parseInt(lowStockRes.rows[0].count) || 0,
      expiringProducts: expiringRes.rows
    });`;

content = content.replace('res.json({', expiringQuery + '\n' + resJson + '\n/*');
content = content.replace(/lowStockCount: parseInt\(lowStockRes.rows\[0\].count\) \|\| 0\n    \}\);/, '*/');

fs.writeFileSync(file, content);
