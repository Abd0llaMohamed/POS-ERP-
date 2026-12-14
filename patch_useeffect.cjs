const fs = require('fs');
let file = 'src/pages/admin/InventoryAdjustments.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "    const u = localStorage.getItem('user');\n    if (u) {\n      setUserRole(JSON.parse(u).role);\n    }",
  "    const u = localStorage.getItem('user');\n    if (u) {\n      const role = JSON.parse(u).role;\n      setUserRole(role);\n      if (role === 'Admin') {\n        setActiveTab('list');\n      }\n    }"
);

fs.writeFileSync(file, content);
