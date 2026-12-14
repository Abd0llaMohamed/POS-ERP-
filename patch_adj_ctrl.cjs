const fs = require('fs');
let file = 'src/controllers/adjustmentController.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "return { ...adj, product_name: p?.name || 'Unknown' };",
  "return { ...adj, product_name: p?.name || 'Unknown', cost_price: p?.cost_price || 0 };"
);

fs.writeFileSync(file, content);
