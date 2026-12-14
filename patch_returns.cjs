const fs = require('fs');
let file = 'src/pages/admin/InventoryAdjustments.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "if (damagedQty <= 0) return setSystemMessage('الكمية التالفة يجب أن تكون أكبر من صفر'); setTimeout(() => setSystemMessage(''), 3000);",
  "if (damagedQty <= 0) { setSystemMessage('الكمية التالفة يجب أن تكون أكبر من صفر'); setTimeout(() => setSystemMessage(''), 3000); return; }"
);

content = content.replace(
  "if (!selectedProduct) return setSystemMessage('اختر المنتج'); setTimeout(() => setSystemMessage(''), 3000);",
  "if (!selectedProduct) { setSystemMessage('اختر المنتج'); setTimeout(() => setSystemMessage(''), 3000); return; }"
);

fs.writeFileSync(file, content);
