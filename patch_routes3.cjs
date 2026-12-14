const fs = require('fs');
let file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

// Remove from admin block
content = content.replace(
  '<Route path="/adjustments" element={<InventoryAdjustments />} />\n            <Route path="/shifts"',
  '<Route path="/shifts"'
);

// Add to shared block
content = content.replace(
  '<Route path="/pos" element={<POS />} />\n          </Route>\n        </Route>',
  '<Route path="/pos" element={<POS />} />\n          </Route>\n        </Route>\n\n        {/* Shared Routes */}\n        <Route element={<ProtectedRoute allowedRoles={[\'Admin\', \'Cashier\', \'Viewer\']} />}>\n          <Route element={<Layout user={user} setUser={setUser}><Outlet /></Layout>}>\n            <Route path="/adjustments" element={<InventoryAdjustments />} />\n          </Route>\n        </Route>'
);

fs.writeFileSync(file, content);
