const fs = require('fs');
let file = 'src/pages/admin/InventoryAdjustments.tsx';
let content = fs.readFileSync(file, 'utf8');

// For non-admins, force the activeTab to be 'new' and hide the tab switcher
content = content.replace(
  "const [activeTab, setActiveTab] = useState<'list' | 'new'>('list');",
  "const [activeTab, setActiveTab] = useState<'list' | 'new'>('new'); // default to 'new' since cashiers shouldn't see list initially"
);

content = content.replace(
  '<div className="flex bg-gray-100 p-1 rounded-md">',
  '{userRole === \'Admin\' && (<div className="flex bg-gray-100 p-1 rounded-md">'
);

content = content.replace(
  'طلب إعدام جديد\n          </button>\n        </div>',
  'طلب إعدام جديد\n          </button>\n        </div>)}'
);

content = content.replace(
  "{activeTab === 'list' && (",
  "{activeTab === 'list' && userRole === 'Admin' && ("
);

// We need to fix the template literals in the tabs as well
content = content.replace(
  "className={`px-4 py-2 rounded-md text-sm font-medium transition-colors \\${activeTab === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}",
  "className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}"
);
content = content.replace(
  "className={`px-4 py-2 rounded-md text-sm font-medium transition-colors \\${activeTab === 'new' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}",
  "className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'new' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}"
);

// Also fix reason template literal just in case
content = content.replace(
  "className={`p-3 border rounded-md text-sm font-bold transition-colors \\${reason === r ? 'bg-red-50 border-red-500 text-red-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}",
  "className={`p-3 border rounded-md text-sm font-bold transition-colors ${reason === r ? 'bg-red-50 border-red-500 text-red-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}"
);

fs.writeFileSync(file, content);
