const fs = require('fs');
let file = 'src/pages/admin/Purchases.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Change state
content = content.replace(
  "const [suppPhone, setSuppPhone] = useState('');",
  "const [suppPhones, setSuppPhones] = useState<string[]>(['']);"
);

// 2. Change submit logic
content = content.replace(
  "body: JSON.stringify({ name: suppName, phone: suppPhone })",
  "body: JSON.stringify({ name: suppName, phone: suppPhones.filter(p => p.trim() !== '').join(' - ') })"
);

// Clear form after success
content = content.replace(
  "setSuppPhone('');",
  "setSuppPhones(['']);"
);
content = content.replace(
  "setSuppPhone('');",
  "setSuppPhones(['']);"
);

// 3. Change edit logic
content = content.replace(
  "setSuppPhone(s.phone);",
  "setSuppPhones(s.phone ? s.phone.split(' - ') : ['']);"
);

// 4. Update the form UI
const oldInput = `<input required type="text" placeholder="رقم التليفون" className="w-full p-2 border rounded border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none" value={suppPhone} onChange={(e)=>setSuppPhone(e.target.value)} />`;
const newInput = `
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">أرقام التليفون</label>
                {suppPhones.map((phone, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input 
                      required={idx === 0} 
                      type="text" 
                      placeholder={idx === 0 ? "رقم التليفون الأساسي" : "رقم إضافي"} 
                      className="flex-1 p-2 border rounded border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none" 
                      value={phone} 
                      onChange={(e) => {
                        const newPhones = [...suppPhones];
                        newPhones[idx] = e.target.value;
                        setSuppPhones(newPhones);
                      }} 
                    />
                    {suppPhones.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => setSuppPhones(suppPhones.filter((_, i) => i !== idx))}
                        className="p-2 bg-red-50 text-red-600 rounded hover:bg-red-100"
                        title="حذف الرقم"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                ))}
                <button 
                  type="button"
                  onClick={() => setSuppPhones([...suppPhones, ''])}
                  className="text-sm text-blue-600 font-medium hover:text-blue-700 flex items-center gap-1"
                >
                  + إضافة رقم آخر
                </button>
              </div>`;

content = content.replace(oldInput, newInput);

fs.writeFileSync(file, content);
