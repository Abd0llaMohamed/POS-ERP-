const fs = require('fs');
let file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("});\\ninitMockProducts();", "});\ninitMockProducts();");

fs.writeFileSync(file, content);
