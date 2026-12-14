const fs = require('fs');
let file = 'src/pages/admin/Analytics.tsx';
let content = fs.readFileSync(file, 'utf8');

// Update state definition
content = content.replace(
  "lowStockCount: 0,",
  "lowStockProducts: [] as any[],"
);

// Update condition and render
const oldLowStockRender = `{stats.lowStockCount > 0 && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 mb-4">
              <Package className="w-5 h-5 text-red-500 mt-0.5" />
              <div>
                <h4 className="font-bold text-red-800">نواقص المخزون</h4>
                <p className="text-sm text-red-600 mt-1">
                  يوجد عدد ({stats.lowStockCount}) منتجات وصلت للحد الأدنى من المخزون أو نفذت تماماً. برجاء تسجيل أوامر شراء جديدة.
                </p>
              </div>
            </div>
          )}`;

const newLowStockRender = `{stats.lowStockProducts && stats.lowStockProducts.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 mb-4">
              <Package className="w-5 h-5 text-red-500 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-bold text-red-800">نواقص المخزون</h4>
                <p className="text-sm text-red-600 mt-1 mb-3">
                  يوجد عدد ({stats.lowStockProducts.length}) منتجات وصلت للحد الأدنى من المخزون أو نفذت تماماً. برجاء تسجيل أوامر شراء جديدة.
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {stats.lowStockProducts.map((p: any) => (
                    <div key={p.product_id} className="bg-white/60 p-2 rounded border border-red-100 text-sm flex justify-between">
                      <span className="font-bold text-red-900">{p.name}</span>
                      <span className="text-red-700 font-mono text-xs font-bold">
                        الكمية: {p.quantity} (الحد الأدنى: {p.min_stock_level})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}`;

content = content.replace(
  oldLowStockRender,
  newLowStockRender
);

content = content.replace(
  "{stats.lowStockCount === 0 && (!stats.expiringProducts || stats.expiringProducts.length === 0) && (",
  "{(!stats.lowStockProducts || stats.lowStockProducts.length === 0) && (!stats.expiringProducts || stats.expiringProducts.length === 0) && ("
);

fs.writeFileSync(file, content);
