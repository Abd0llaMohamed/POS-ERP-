const fs = require('fs');
let file = 'src/pages/admin/InventoryAdjustments.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace standard alerts and confirms
content = content.replace(
  "if (!confirm(`هل أنت متأكد من ${action === 'approve' ? 'اعتماد' : 'رفض'} هذا الطلب؟`)) return;",
  "// Removed confirm for iframe compatibility"
);

content = content.replace(/alert\((.*?)\);/g, "setSystemMessage($1); setTimeout(() => setSystemMessage(''), 3000);");

// Add state for systemMessage
content = content.replace(
  "const [activeTab, setActiveTab] = useState<'list' | 'new'>('new');",
  "const [activeTab, setActiveTab] = useState<'list' | 'new'>('new');\n  const [systemMessage, setSystemMessage] = useState('');"
);

// Add toast UI for systemMessage
content = content.replace(
  '<div className="h-full flex flex-col gap-6">',
  `<div className="h-full flex flex-col gap-6">
      {systemMessage && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-6 py-3 rounded-md shadow-lg z-50 animate-bounce">
          {systemMessage}
        </div>
      )}`
);

fs.writeFileSync(file, content);
