const fs = require('fs');
const file = 'src/pages/admin/Analytics.tsx';
let content = fs.readFileSync(file, 'utf8');

// Update state definition
content = content.replace(
  "lowStockCount: 0",
  "lowStockCount: 0,\n    expiringProducts: [] as any[]"
);

// Add expiring alerts section
const alertsSection = `
          {stats.lowStockCount > 0 && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 mb-4">
              <Package className="w-5 h-5 text-red-500 mt-0.5" />
              <div>
                <h4 className="font-bold text-red-800">نواقص المخزون</h4>
                <p className="text-sm text-red-600 mt-1">
                  يوجد عدد ({stats.lowStockCount}) منتجات وصلت للحد الأدنى من المخزون أو نفذت تماماً. برجاء تسجيل أوامر شراء جديدة.
                </p>
              </div>
            </div>
          )}
          
          {stats.expiringProducts && stats.expiringProducts.length > 0 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3 mb-4">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-bold text-yellow-800">منتجات تقترب من انتهاء الصلاحية</h4>
                <p className="text-sm text-yellow-700 mt-1 mb-3">
                  يوجد عدد ({stats.expiringProducts.length}) منتجات ستنتهي صلاحيتها خلال أقل من شهرين. يُنصح بعمل عروض لتصريفها.
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {stats.expiringProducts.map((p: any) => (
                    <div key={p.product_id} className="bg-white/60 p-2 rounded border border-yellow-100 text-sm flex justify-between">
                      <span className="font-bold text-yellow-900">{p.name}</span>
                      <span className="text-yellow-700 font-mono text-xs">
                        {new Date(p.expiry_date).toLocaleDateString('ar-EG')} (الكمية: {p.quantity})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {stats.lowStockCount === 0 && (!stats.expiringProducts || stats.expiringProducts.length === 0) && (
            <div className="p-4 bg-green-50 border border-green-100 rounded-lg text-green-700">
              جميع المنتجات متوفرة بكميات آمنة وصلاحيات سارية.
            </div>
          )}
`;

content = content.replace(/\{stats\.lowStockCount > 0 \? \([\s\S]*?جميع المنتجات متوفرة بكميات آمنة\.\s*<\/div>\s*\)\}/, alertsSection);

fs.writeFileSync(file, content);
