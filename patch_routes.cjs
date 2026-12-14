const fs = require('fs');
let file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

// Move adjustments route
content = content.replace(
  '<Route path="/adjustments" element={<InventoryAdjustments />} />\n            <Route path="/shifts" element={<Shifts />} />',
  '<Route path="/shifts" element={<Shifts />} />'
);

content = content.replace(
  '<Route path="/pos" element={<POS />} />\n          </Route>\n        </Route>',
  '<Route path="/pos" element={<POS />} />\n            <Route path="/adjustments" element={<InventoryAdjustments />} />\n          </Route>\n        </Route>'
);

// We need to make sure the pos protected route allows viewers? Actually pos is only Admin and Cashier.
// So if we put adjustments under POS block, viewers can't see it.
// Let's create a new Route block for adjustments.
