const fs = require('fs');

let pageFile = 'src/pages/admin/Purchases.tsx';
let pageCode = fs.readFileSync(pageFile, 'utf8');

// 1. Add states and form error
pageCode = pageCode.replace(
  "const [suppName, setSuppName] = useState('');\n  const [suppPhone, setSuppPhone] = useState('');",
  "const [suppName, setSuppName] = useState('');\n  const [suppPhone, setSuppPhone] = useState('');\n  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);\n  const [suppError, setSuppError] = useState<string | null>(null);"
);

// 2. Update handleAddSupplier to handle edits and errors
const newHandleSupplier = `const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuppError(null);
    try {
      const token = localStorage.getItem('token');
      const url = editingSupplier ? \`/api/purchases/suppliers/\${editingSupplier.supplier_id}\` : '/api/purchases/suppliers';
      const method = editingSupplier ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': \`Bearer \${token}\` },
        body: JSON.stringify({ name: suppName, phone: suppPhone })
      });
      
      if (res.ok) {
        alert(editingSupplier ? 'تم تعديل المورد بنجاح' : 'تمت إضافة المورد بنجاح');
        setSuppName('');
        setSuppPhone('');
        setEditingSupplier(null);
        fetchData();
      } else {
        const data = await res.json();
        setSuppError(data.error || 'حدث خطأ أثناء حفظ المورد');
      }
    } catch (err) {
      setSuppError('فشل الاتصال بالخادم');
    }
  };`;
pageCode = pageCode.replace(/const handleAddSupplier = async [\s\S]*?\} catch \(err\) \{\}\s*\};/, newHandleSupplier);

// 3. Update the UI for the form
const oldForm = `<form onSubmit={handleAddSupplier} className="space-y-4">
              <input required type="text" placeholder="اسم التاجر / المورد" className="w-full p-2 border rounded" value={suppName} onChange={(e)=>setSuppName(e.target.value)} />
              <input required type="text" placeholder="رقم التليفون" className="w-full p-2 border rounded" value={suppPhone} onChange={(e)=>setSuppPhone(e.target.value)} />
              <button type="submit" className="w-full bg-green-600 text-white p-2 rounded font-bold">حفظ المورد</button>
            </form>`;
const newForm = `<form onSubmit={handleAddSupplier} className="space-y-4">
              {suppError && <div className="p-3 bg-red-50 text-red-700 rounded-md text-sm border border-red-200">{suppError}</div>}
              <input required type="text" placeholder="اسم التاجر / المورد" className="w-full p-2 border rounded border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none" value={suppName} onChange={(e)=>setSuppName(e.target.value)} />
              <input required type="text" placeholder="رقم التليفون" className="w-full p-2 border rounded border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none" value={suppPhone} onChange={(e)=>setSuppPhone(e.target.value)} />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-green-600 hover:bg-green-700 transition-colors text-white p-2 rounded font-bold">
                  {editingSupplier ? 'تحديث المورد' : 'حفظ المورد'}
                </button>
                {editingSupplier && (
                  <button type="button" onClick={() => { setEditingSupplier(null); setSuppName(''); setSuppPhone(''); setSuppError(null); }} className="px-4 bg-gray-200 text-gray-700 rounded font-bold hover:bg-gray-300">
                    إلغاء
                  </button>
                )}
              </div>
            </form>`;
pageCode = pageCode.replace(oldForm, newForm);
pageCode = pageCode.replace('<h3 className="font-bold mb-4">إضافة مورد جديد</h3>', '<h3 className="font-bold mb-4">{editingSupplier ? \'تعديل المورد\' : \'إضافة مورد جديد\'}</h3>');

// 4. Update the UI for the list to add an edit button
const oldList = `{suppliers.map(s => (
                <div key={s.supplier_id} className="p-4 border border-gray-100 rounded bg-gray-50">
                  <div className="font-bold text-lg">{s.name}</div>
                  <div className="text-gray-500">{s.phone}</div>
                </div>
              ))}`;
const newList = `{suppliers.map(s => (
                <div key={s.supplier_id} className="p-4 border border-gray-100 rounded bg-gray-50 flex justify-between items-start">
                  <div>
                    <div className="font-bold text-lg">{s.name}</div>
                    <div className="text-gray-500">{s.phone}</div>
                  </div>
                  <button 
                    onClick={() => {
                      setEditingSupplier(s);
                      setSuppName(s.name);
                      setSuppPhone(s.phone);
                      setSuppError(null);
                    }}
                    className="text-blue-600 hover:bg-blue-50 p-1.5 rounded transition-colors text-sm font-semibold"
                  >
                    تعديل
                  </button>
                </div>
              ))}`;
pageCode = pageCode.replace(oldList, newList);

fs.writeFileSync(pageFile, pageCode);
