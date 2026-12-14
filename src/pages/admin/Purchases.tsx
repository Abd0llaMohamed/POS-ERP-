import React, { useState, useEffect } from 'react';
import { PackagePlus, Trash2, Search, ShoppingCart, Plus, CheckCircle, Clock, Truck, Users } from 'lucide-react';

interface Supplier {
  supplier_id: string;
  name: string;
  phone: string;
  company: string;
}

interface Product {
  product_id: string;
  barcode: string;
  name: string;
  quantity: number;
}

interface POItem {
  po_item_id?: string;
  product_id: string;
  product_name?: string;
  ordered_quantity: number;
  received_quantity?: number;
  unit_cost: number;
}

interface PurchaseOrder {
  po_id: string;
  supplier_id: string;
  supplier_name: string;
  status: 'Pending' | 'Received';
  expected_cost: number;
  created_at: string;
  items: POItem[];
}

export default function Purchases() {
  const [activeTab, setActiveTab] = useState<'list' | 'new_po' | 'suppliers'>('list');
  
  // Data
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  
  // New Supplier Form
  const [suppName, setSuppName] = useState('');
  const [suppPhones, setSuppPhones] = useState<string[]>(['']);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [suppError, setSuppError] = useState<string | null>(null);
  
  // New PO Form
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [poItems, setPoItems] = useState<POItem[]>([]);
  const [searchProd, setSearchProd] = useState('');
  
  // Receive PO Modal
  const [receiveModalPO, setReceiveModalPO] = useState<PurchaseOrder | null>(null);
  const [receiveItems, setReceiveItems] = useState<{po_item_id: string, received_quantity: number}[]>([]);
  
  // New Product Modal (Quick Add)
  const [showAddProdModal, setShowAddProdModal] = useState(false);
  const [newProd, setNewProd] = useState({
    name: '',
    barcode: '',
    cost_price: '',
    wholesale_price: '',
    retail_price: '',
    quantity: '0'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [supRes, prodRes, poRes] = await Promise.all([
        fetch('/api/purchases/suppliers', { headers }),
        fetch('/api/products', { headers }),
        fetch('/api/purchases/orders', { headers })
      ]);
      
      if (supRes.ok) setSuppliers(await supRes.json());
      if (prodRes.ok) setProducts(await prodRes.json());
      if (poRes.ok) setPos(await poRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuppError(null);
    try {
      const token = localStorage.getItem('token');
      const url = editingSupplier ? `/api/purchases/suppliers/${editingSupplier.supplier_id}` : '/api/purchases/suppliers';
      const method = editingSupplier ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: suppName, phone: suppPhones.filter(p => p.trim() !== '').join(' - ') })
      });
      
      if (res.ok) {
        alert(editingSupplier ? 'تم تعديل المورد بنجاح' : 'تمت إضافة المورد بنجاح');
        setSuppName('');
        setSuppPhones(['']);
        setEditingSupplier(null);
        fetchData();
      } else {
        const data = await res.json();
        setSuppError(data.error || 'حدث خطأ أثناء حفظ المورد');
      }
    } catch (err) {
      setSuppError('فشل الاتصال بالخادم');
    }
  };

  const handleQuickAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          name: newProd.name,
          barcode: newProd.barcode,
          cost_price: parseFloat(newProd.cost_price),
          wholesale_price: parseFloat(newProd.wholesale_price),
          retail_price: parseFloat(newProd.retail_price),
          quantity: parseFloat(newProd.quantity)
        })
      });
      if (res.ok) {
        const addedProduct = await res.json();
        alert('تم إضافة المنتج بنجاح');
        setShowAddProdModal(false);
        setNewProd({ name: '', barcode: '', cost_price: '', wholesale_price: '', retail_price: '', quantity: '0' });
        await fetchData();
        handleAddPoItem(addedProduct);
      } else {
        const data = await res.json();
        alert(data.error || 'فشل إضافة المنتج');
      }
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    }
  };

  const handleAddPoItem = (prod: Product) => {
    if (poItems.find(i => i.product_id === prod.product_id)) return;
    setPoItems([...poItems, { product_id: prod.product_id, product_name: prod.name, ordered_quantity: 1, unit_cost: 0 }]);
  };

  const submitPO = async () => {
    if (!selectedSupplier || poItems.length === 0) return alert('الرجاء اختيار مورد وإضافة منتجات');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/purchases/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          supplier_id: selectedSupplier,
          expected_cost: poItems.reduce((acc, item) => acc + (item.ordered_quantity * item.unit_cost), 0),
          items: poItems
        })
      });
      if (res.ok) {
        alert('تم إنشاء أمر الشراء بنجاح');
        setPoItems([]);
        setSelectedSupplier('');
        setActiveTab('list');
        fetchData();
      }
    } catch (err) {}
  };

  const openReceiveModal = (po: PurchaseOrder) => {
    setReceiveItems(po.items.map(i => ({ po_item_id: i.po_item_id!, received_quantity: i.ordered_quantity })));
    setReceiveModalPO(po);
  };

  const confirmReceive = async () => {
    // confirm replaced

    if (!receiveModalPO) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/purchases/orders/${receiveModalPO.po_id}/receive`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ items: receiveItems })
      });
      if (res.ok) {
        alert('تم تأكيد الاستلام وإضافة الكميات للمخزون!');
        setReceiveModalPO(null);
        fetchData();
      }
    } catch (err) {}
  };

  const filteredProds = searchProd.trim() === '' 
    ? [] 
    : products.filter(p => p.name.includes(searchProd) || p.barcode.includes(searchProd)).slice(0, 5);

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
              <PackagePlus className="w-6 h-6 text-blue-600" />
              أوامر الشراء وإضافة المخزون
            </h1>
            <p className="text-sm text-gray-500">إدارة الموردين، طلب بضاعة، واستلامها للمخزون.</p>
          </div>
          <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
            <button onClick={() => setActiveTab('list')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'list' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}>الطلبات الحالية</button>
            <button onClick={() => setActiveTab('new_po')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'new_po' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}>طلب جديد</button>
            <button onClick={() => setActiveTab('suppliers')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'suppliers' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:bg-gray-200'}`}>الموردين</button>
          </div>
        </div>
      </div>

      {activeTab === 'list' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex-1 p-6">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">التاريخ</th>
                <th className="p-3">المورد</th>
                <th className="p-3">عدد الأصناف</th>
                <th className="p-3">التكلفة المتوقعة</th>
                <th className="p-3">الحالة</th>
                <th className="p-3">الإجراء</th>
              </tr>
            </thead>
            <tbody>
              {pos.map(po => (
                <tr key={po.po_id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="p-3">{new Date(po.created_at).toLocaleDateString('ar-EG')}</td>
                  <td className="p-3 font-bold">{po.supplier_name}</td>
                  <td className="p-3">{po.items.length}</td>
                  <td className="p-3">{po.expected_cost} ج.م</td>
                  <td className="p-3">
                    {po.status === 'Pending' ? (
                      <span className="px-2 py-1 bg-amber-100 text-amber-800 rounded-full text-xs">قيد الانتظار</span>
                    ) : (
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">مستلم</span>
                    )}
                  </td>
                  <td className="p-3">
                    {po.status === 'Pending' && (
                      <button onClick={() => openReceiveModal(po)} className="text-sm bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100">
                        استلام وتأكيد
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'new_po' && (
        <div className="flex gap-6 flex-1">
          <div className="w-1/3 bg-white p-6 rounded-lg border border-gray-200">
            <h3 className="font-bold mb-4">البحث عن منتج</h3>
            <input 
              type="text" 
              placeholder="ابحث لاختيار منتج..." 
              className="w-full p-2 border border-gray-300 rounded mb-4"
              value={searchProd}
              onChange={(e) => setSearchProd(e.target.value)}
            />
            <button 
              onClick={() => setShowAddProdModal(true)}
              className="w-full mb-4 bg-gray-100 hover:bg-gray-200 text-blue-600 font-bold p-2 rounded text-sm border border-gray-300"
            >
              + إضافة منتج جديد للقائمة
            </button>
            <div className="space-y-2">
              {filteredProds.map(p => (
                <div key={p.product_id} onClick={() => handleAddPoItem(p)} className="p-2 border rounded cursor-pointer hover:bg-blue-50">
                  <div className="font-bold text-sm">{p.name}</div>
                  <div className="text-xs text-gray-500">{p.barcode}</div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="w-2/3 bg-white p-6 rounded-lg border border-gray-200 flex flex-col">
            <h3 className="font-bold mb-4">تفاصيل الطلب</h3>
            <div className="mb-4">
              <label className="block text-sm mb-1">اختر المورد</label>
              <select className="w-full p-2 border border-gray-300 rounded" value={selectedSupplier} onChange={(e) => setSelectedSupplier(e.target.value)}>
                <option value="">-- اختر مورد --</option>
                {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>)}
              </select>
            </div>
            
            <div className="flex-1 overflow-auto">
              {poItems.map((item, idx) => (
                <div key={idx} className="flex gap-4 mb-2 items-center bg-gray-50 p-2 rounded">
                  <div className="flex-1 font-bold text-sm">{item.product_name}</div>
                  <input type="number" min="1" placeholder="الكمية" className="w-24 p-1 border rounded" value={item.ordered_quantity} onChange={(e) => {
                    const newItems = [...poItems];
                    newItems[idx].ordered_quantity = parseFloat(e.target.value) || 0;
                    setPoItems(newItems);
                  }} />
                  <input type="number" min="0" placeholder="التكلفة للوحدة" className="w-32 p-1 border rounded" value={item.unit_cost} onChange={(e) => {
                    const newItems = [...poItems];
                    newItems[idx].unit_cost = parseFloat(e.target.value) || 0;
                    setPoItems(newItems);
                  }} />
                  <button onClick={() => setPoItems(poItems.filter((_, i) => i !== idx))} className="text-red-500 font-bold">X</button>
                </div>
              ))}
            </div>
            <button onClick={submitPO} className="mt-4 w-full bg-blue-600 text-white p-3 rounded font-bold hover:bg-blue-700">تأكيد طلب الشراء</button>
          </div>
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div className="flex gap-6 flex-1">
          <div className="w-1/3 bg-white p-6 rounded-lg border border-gray-200">
            <h3 className="font-bold mb-4">{editingSupplier ? 'تعديل المورد' : 'إضافة مورد جديد'}</h3>
            <form onSubmit={handleAddSupplier} className="space-y-4">
              {suppError && <div className="p-3 bg-red-50 text-red-700 rounded-md text-sm border border-red-200">{suppError}</div>}
              <input required type="text" placeholder="اسم التاجر / المورد" className="w-full p-2 border rounded border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none" value={suppName} onChange={(e)=>setSuppName(e.target.value)} />
              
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
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-green-600 hover:bg-green-700 transition-colors text-white p-2 rounded font-bold">
                  {editingSupplier ? 'تحديث المورد' : 'حفظ المورد'}
                </button>
                {editingSupplier && (
                  <button type="button" onClick={() => { setEditingSupplier(null); setSuppName(''); setSuppPhones(['']); setSuppError(null); }} className="px-4 bg-gray-200 text-gray-700 rounded font-bold hover:bg-gray-300">
                    إلغاء
                  </button>
                )}
              </div>
            </form>
          </div>
          <div className="w-2/3 bg-white p-6 rounded-lg border border-gray-200">
            <h3 className="font-bold mb-4">قائمة الموردين</h3>
            <div className="grid grid-cols-2 gap-4">
              {suppliers.map(s => (
                <div key={s.supplier_id} className="p-4 border border-gray-100 rounded bg-gray-50 flex justify-between items-start">
                  <div>
                    <div className="font-bold text-lg">{s.name}</div>
                    <div className="text-gray-500">{s.phone}</div>
                  </div>
                  <button 
                    onClick={() => {
                      setEditingSupplier(s);
                      setSuppName(s.name);
                      setSuppPhones(s.phone ? s.phone.split(' - ') : ['']);
                      setSuppError(null);
                    }}
                    className="text-blue-600 hover:bg-blue-50 p-1.5 rounded transition-colors text-sm font-semibold"
                  >
                    تعديل
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {receiveModalPO && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <h2 className="text-xl font-bold mb-4">تأكيد استلام بضاعة</h2>
            <p className="text-sm text-gray-500 mb-4">يمكنك تعديل الكمية المستلمة فعلياً إذا كان هناك نقص في الطلبية.</p>
            
            <div className="max-h-96 overflow-auto space-y-2 mb-6">
              {receiveModalPO.items.map((item, idx) => {
                const modalItem = receiveItems.find(i => i.po_item_id === item.po_item_id);
                return (
                  <div key={item.po_item_id} className="flex justify-between items-center bg-gray-50 p-3 rounded">
                    <div>
                      <div className="font-bold">{item.product_name}</div>
                      <div className="text-sm text-gray-500">الكمية المطلوبة: {item.ordered_quantity}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">المستلم الفعلي:</span>
                      <input 
                        type="number" 
                        min="0"
                        className="w-24 p-2 border rounded" 
                        value={modalItem?.received_quantity || ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setReceiveItems(prev => prev.map(i => i.po_item_id === item.po_item_id ? {...i, received_quantity: val} : i));
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="flex justify-end gap-2">
              <button onClick={() => setReceiveModalPO(null)} className="px-4 py-2 bg-gray-200 rounded">إلغاء</button>
              <button onClick={confirmReceive} className="px-4 py-2 bg-blue-600 text-white rounded font-bold">تأكيد وإضافة للمخزون</button>
            </div>
          </div>
        </div>
      )}
      {showAddProdModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">إضافة منتج جديد سريعاً</h2>
            <form onSubmit={handleQuickAddProduct} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">اسم الصنف</label>
                <input required type="text" className="w-full p-2 border rounded" value={newProd.name} onChange={e => setNewProd({...newProd, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm mb-1">الباركود</label>
                <input required type="text" className="w-full p-2 border rounded" value={newProd.barcode} onChange={e => setNewProd({...newProd, barcode: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">سعر التكلفة</label>
                  <input required type="number" step="0.01" className="w-full p-2 border rounded" value={newProd.cost_price} onChange={e => setNewProd({...newProd, cost_price: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm mb-1">سعر التجزئة</label>
                  <input required type="number" step="0.01" className="w-full p-2 border rounded" value={newProd.retail_price} onChange={e => setNewProd({...newProd, retail_price: e.target.value})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">سعر الجملة</label>
                  <input required type="number" step="0.01" className="w-full p-2 border rounded" value={newProd.wholesale_price} onChange={e => setNewProd({...newProd, wholesale_price: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm mb-1">الرصيد الافتتاحي</label>
                  <input required type="number" step="0.01" className="w-full p-2 border rounded" value={newProd.quantity} onChange={e => setNewProd({...newProd, quantity: e.target.value})} />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowAddProdModal(false)} className="px-4 py-2 bg-gray-200 rounded">إلغاء</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded font-bold">حفظ وإضافة للطلب</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
