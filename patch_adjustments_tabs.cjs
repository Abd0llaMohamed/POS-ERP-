const fs = require('fs');
let file = 'src/pages/admin/InventoryAdjustments.tsx';
let content = fs.readFileSync(file, 'utf8');

// Update interface
content = content.replace(
  '  created_at: string;\n}',
  '  created_at: string;\n  cost_price?: number;\n}'
);

// Update state
content = content.replace(
  "const [activeTab, setActiveTab] = useState<'list' | 'new'>('new');",
  "const [activeTab, setActiveTab] = useState<'list' | 'new' | 'history'>('new');"
);

// Update tab buttons
content = content.replace(
  '<button \n            onClick={() => setActiveTab(\'new\')} \n            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === \'new\' ? \'bg-white text-gray-900 shadow-sm\' : \'text-gray-500 hover:bg-gray-200\'}`}\n          >\n            طلب إعدام جديد\n          </button>\n        </div>)}',
  `<button 
            onClick={() => setActiveTab('new')} 
            className={\`px-4 py-2 rounded-md text-sm font-medium transition-colors \${activeTab === 'new' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}\`}
          >
            طلب إعدام جديد
          </button>
          <button 
            onClick={() => setActiveTab('history')} 
            className={\`px-4 py-2 rounded-md text-sm font-medium transition-colors \${activeTab === 'history' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}\`}
          >
            سجل التوالف
          </button>
        </div>)}`
);

// Update the list tab to only show Pending and Rejected? Or keep it as is, and just add history tab.
// It's better if `list` shows pending requests, and `history` shows approved.
// For `list`:
content = content.replace(
  '{adjustments.map(adj => (',
  '{adjustments.filter(a => a.status !== "Approved").map(adj => ('
);
content = content.replace(
  '{adjustments.length === 0 && !loading && (',
  '{adjustments.filter(a => a.status !== "Approved").length === 0 && !loading && ('
);

// Add history tab rendering right before {activeTab === 'new'
const historyTabHTML = `
      {activeTab === 'history' && userRole === 'Admin' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex-1 p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-800">سجل الإعدام والتوالف (الخسائر المعتمدة)</h2>
            <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg font-bold border border-red-100">
              إجمالي التكلفة: {adjustments.filter(a => a.status === 'Approved').reduce((sum, a) => sum + (a.quantity * (a.cost_price || 0)), 0).toFixed(2)} ج.م
            </div>
          </div>
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">التاريخ</th>
                <th className="p-3">المنتج (نوع التلف)</th>
                <th className="p-3">الكمية</th>
                <th className="p-3">السبب</th>
                <th className="p-3">المكان</th>
                <th className="p-3">الحالة</th>
                <th className="p-3">سعر الشراء</th>
                <th className="p-3">المجموع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {adjustments.filter(a => a.status === 'Approved').map(adj => (
                <tr key={adj.id} className="hover:bg-gray-50">
                  <td className="p-3">{new Date(adj.created_at).toLocaleDateString('ar-EG')}</td>
                  <td className="p-3 font-bold text-gray-800">{adj.product_name}</td>
                  <td className="p-3 text-red-600 font-bold">{adj.quantity}</td>
                  <td className="p-3">{adj.reason}</td>
                  <td className="p-3">{adj.store}</td>
                  <td className="p-3">
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">معتمد</span>
                  </td>
                  <td className="p-3 text-gray-600">{(adj.cost_price || 0).toFixed(2)}</td>
                  <td className="p-3 font-bold text-red-600">{(adj.quantity * (adj.cost_price || 0)).toFixed(2)}</td>
                </tr>
              ))}
              {adjustments.filter(a => a.status === 'Approved').length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="text-center p-8 text-gray-500">لا يوجد سجل توالف معتمد حالياً</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
`;

content = content.replace(
  "{activeTab === 'new' && (",
  historyTabHTML + "{activeTab === 'new' && ("
);

fs.writeFileSync(file, content);
