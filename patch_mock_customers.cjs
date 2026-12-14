const fs = require('fs');
const file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('let mockCustomers: any[] = [];')) {
  content = content.replace(
    "let mockExpenses: any[] = [];",
    "let mockExpenses: any[] = [];\nlet mockCustomers: any[] = [];"
  );
  fs.writeFileSync(file, content);
}
