const fs = require('fs');
let file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  'if (text.includes("SELECT * FROM adjustments")) {\n         return { rowCount: mockAdjustments.length, rows: mockAdjustments };\n      }',
  `if (text.includes("SELECT * FROM adjustments WHERE id = $1")) {
         const id = params?.[0];
         const match = mockAdjustments.filter(a => a.id === id);
         return { rowCount: match.length, rows: match };
      }
      if (text.includes("SELECT * FROM adjustments")) {
         return { rowCount: mockAdjustments.length, rows: mockAdjustments };
      }`
);

fs.writeFileSync(file, content);
