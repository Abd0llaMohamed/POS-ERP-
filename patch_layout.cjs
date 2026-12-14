const fs = require('fs');
let file = 'src/components/Layout.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "{ name: 'الجرد', path: '/stocktake', icon: AlertTriangle, roles: ['Admin', 'Viewer'] },",
  "{ name: 'الجرد', path: '/stocktake', icon: AlertTriangle, roles: ['Admin', 'Viewer'] },\n    { name: 'تسويات المخزون (توالف)', path: '/adjustments', icon: AlertTriangle, roles: ['Admin', 'Cashier', 'Viewer'] },"
);

fs.writeFileSync(file, content);
