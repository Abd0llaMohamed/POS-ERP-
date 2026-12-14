const fs = require('fs');
let file = 'src/pages/admin/InventoryAdjustments.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "\\${action === 'approve' ? 'اعتماد' : 'رفض'}",
  "${action === 'approve' ? 'اعتماد' : 'رفض'}"
);
content = content.replace(
  "\\${action === 'approve' ? 'اعتماد' : 'رفض'}",
  "${action === 'approve' ? 'اعتماد' : 'رفض'}"
);

fs.writeFileSync(file, content);
