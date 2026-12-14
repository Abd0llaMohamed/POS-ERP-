const fs = require('fs');
let file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "import Stocktake from './pages/admin/Stocktake';",
  "import Stocktake from './pages/admin/Stocktake';\nimport InventoryAdjustments from './pages/admin/InventoryAdjustments';"
);

content = content.replace(
  '<Route path="/stocktake" element={<Stocktake />} />',
  '<Route path="/stocktake" element={<Stocktake />} />\n            <Route path="/adjustments" element={<InventoryAdjustments />} />'
);

fs.writeFileSync(file, content);
