const fs = require('fs');
let file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

// Undo the previous replace
content = content.replace(
  '<Route path="/pos" element={<POS />} />\n            <Route path="/adjustments" element={<InventoryAdjustments />} />\n          </Route>\n        </Route>',
  '<Route path="/pos" element={<POS />} />\n          </Route>\n        </Route>\n        {/* Shared Routes */}\n        <Route element={<ProtectedRoute allowedRoles={[\'Admin\', \'Cashier\', \'Viewer\']} />}>\n          <Route element={<Layout user={user} setUser={setUser}><Outlet /></Layout>}>\n            <Route path="/adjustments" element={<InventoryAdjustments />} />\n          </Route>\n        </Route>'
);

fs.writeFileSync(file, content);
