const fs = require('fs');
let file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /if \(text\.includes\('UPDATE products'\)\) \{/g,
  "if (text.includes('UPDATE products') && !text.includes('SET quantity')) {"
);

fs.writeFileSync(file, content);
