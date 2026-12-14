const fs = require('fs');
const file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

const expiryMock = `
      if (text.includes("expiry_date IS NOT NULL")) {
        const now = new Date();
        const twoMonthsFromNow = new Date();
        twoMonthsFromNow.setMonth(now.getMonth() + 2);
        
        const expiring = mockProducts.filter(p => {
          if (!p.expiry_date) return false;
          const exp = new Date(p.expiry_date);
          return p.quantity > 0 && exp >= now && exp <= twoMonthsFromNow;
        });
        return { rowCount: expiring.length, rows: expiring };
      }
`;

content = content.replace("if (text.includes('SELECT COUNT(*) as count FROM products WHERE quantity <= min_stock_level')) {", expiryMock + "\n      if (text.includes('SELECT COUNT(*) as count FROM products WHERE quantity <= min_stock_level')) {");

fs.writeFileSync(file, content);
