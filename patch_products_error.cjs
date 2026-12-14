const fs = require('fs');
let file = 'src/pages/admin/Products.tsx';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('formError')) {
  content = content.replace(
    "const [formData, setFormData] = useState({",
    "const [formError, setFormError] = useState<string | null>(null);\n  const [formData, setFormData] = useState({"
  );
  
  content = content.replace(
    "setShowModal(true);",
    "setFormError(null);\n    setShowModal(true);"
  );
  content = content.replace(
    "setShowModal(true);",
    "setFormError(null);\n    setShowModal(true);"
  );

  content = content.replace(
    "alert(data.error || 'حدث خطأ أثناء الحفظ');",
    "setFormError(data.error || 'حدث خطأ أثناء الحفظ');"
  );
  
  content = content.replace(
    "alert('فشل الاتصال بالخادم');",
    "setFormError('فشل الاتصال بالخادم');"
  );
  
  content = content.replace(
    "<form id=\"productForm\" onSubmit={handleSubmit} className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">",
    "<form id=\"productForm\" onSubmit={handleSubmit} className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">\n                {formError && <div className=\"md:col-span-2 p-3 bg-red-50 text-red-700 rounded-md text-sm border border-red-200\">{formError}</div>}"
  );

  fs.writeFileSync(file, content);
}
