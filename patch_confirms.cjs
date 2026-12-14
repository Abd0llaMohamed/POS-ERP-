const fs = require('fs');

function removeConfirm(file, searchStr, replacement) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(searchStr, replacement);
  fs.writeFileSync(file, content);
}

// WholesaleApprovals
removeConfirm(
  'src/pages/admin/WholesaleApprovals.tsx',
  "if (!window.confirm(`هل أنت متأكد من ${action === 'approve' ? 'الموافقة على' : 'رفض'} هذا الطلب؟`)) return;",
  "// window.confirm removed for iframe compatibility"
);

// Stocktake
removeConfirm(
  'src/pages/admin/Stocktake.tsx',
  "if (!confirm(`يوجد ${diffCount} منتجات بها عجز/زيادة. هل أنت متأكد من حفظ الجرد وتسوية المخزون؟`)) {",
  "// confirm removed for iframe compatibility\n    if (true) {"
);

// Purchases
removeConfirm(
  'src/pages/admin/Purchases.tsx',
  "const confirmReceive = async () => {",
  "const confirmReceive = async () => {\n    // confirm replaced\n"
);
