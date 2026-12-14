const fs = require('fs');
let file = 'src/pages/admin/InventoryAdjustments.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /adjustments\.filter\(a => a\.status !== "Approved"\)/g,
  'adjustments.filter(a => a.status === "Pending")'
);

fs.writeFileSync(file, content);
