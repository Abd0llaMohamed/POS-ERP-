import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle, XCircle, AlertTriangle, Search, PackageOpen } from 'lucide-react';

interface Adjustment {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  store: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  created_by: string;
  created_at: string;
  cost_price?: number;
}

interface Product {
  product_id: string;
  name: string;
  quantity: number;
  cost_price: number;
}

export default function InventoryAdjustments() {
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'list' | 'new' | 'history'>('new');
  const [systemMessage, setSystemMessage] = useState(''); // default to 'new' since cashiers shouldn't see list initially

  // Form State
  const [selectedProduct, setSelectedProduct] = useState('');
  const [damagedQty, setDamagedQty] = useState<number>(0);
  const [storeName, setStoreName] = useState('المخزن الرئيسي');
  const [reason, setReason] = useState('تلف');

  useEffect(() => {
    fetchData();
    const u = localStorage.getItem('user');
    if (u) {
      const role = JSON.parse(u).role;
      setUserRole(role);
      if (role === 'Admin') {
        setActiveTab('list');
      }
    }
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [adjRes, prodRes] = await Promise.all([
        fetch('/api/adjustments', { headers }),
        fetch('/api/products', { headers })
      ]);
      
      if (adjRes.ok) setAdjustments(await adjRes.json());
      if (prodRes.ok) setProducts(await prodRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (damagedQty <= 0) { setSystemMessage('الكمية التالفة يجب أن تكون أكبر من صفر'); setTimeout(() => setSystemMessage(''), 3000); return; }
    if (!selectedProduct) { setSystemMessage('اختر المنتج'); setTimeout(() => setSystemMessage(''), 3000); return; }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/adjustments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          product_id: selectedProduct,
          quantity: damagedQty,
          store: storeName,
          reason
        })
      });

      if (res.ok) {
        setSystemMessage('تم إرسال طلب التسوية / الإعدام بنجاح'); setTimeout(() => setSystemMessage(''), 3000);
        setSelectedProduct('');
        setDamagedQty(0);
        setActiveTab('list');
        fetchData();
      } else {
        const data = await res.json();
        setSystemMessage(data.error || 'فشل إرسال الطلب'); setTimeout(() => setSystemMessage(''), 3000);
      }
    } catch (err) {
      setSystemMessage('خطأ في الاتصال بالخادم'); setTimeout(() => setSystemMessage(''), 3000);
    }
  };

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    // Removed confirm for iframe compatibility

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/adjustments/${id}/${action}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setSystemMessage(`تم ${action === 'approve' ? 'اعتماد' : 'رفض'} الطلب بنجاح`); setTimeout(() => setSystemMessage(''), 3000);
        fetchData();
      } else {
        const data = await res.json();
        setSystemMessage(data.error || 'فشل تنفيذ العملية'); setTimeout(() => setSystemMessage(''), 3000);
      }
    } catch (err) {
      setSystemMessage('خطأ في الاتصال'); setTimeout(() => setSystemMessage(''), 3000);
    }
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {systemMessage && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-6 py-3 rounded-md shadow-lg z-50 animate-bounce">
          {systemMessage}
        </div>
      )}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
            <ShieldAlert className="w-6 h-6 text-red-600" />
            تسويات وإعدام المخزون (توالف)
          </h1>
          <p className="text-sm text-gray-500">
            لرفع طلبات التوالف والهالك لخصمها من المخزن وتسجيلها كخسائر محاسبية بعد اعتماد المدير.
          </p>
        </div>
        {userRole === 'Admin' && (<div className="flex bg-gray-100 p-1 rounded-md">
          <button 
            onClick={() => setActiveTab('list')} 
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
          >
            الطلبات الحالية
          </button>
          <button 
            onClick={() => setActiveTab('new')} 
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'new' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
          >
            طلب إعدام جديد
          </button>
          <button 
            onClick={() => setActiveTab('history')} 
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'history' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
          >
            سجل التوالف
          </button>
        </div>)}
      </div>

      {activeTab === 'list' && userRole === 'Admin' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex-1 p-6">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">التاريخ</th>
                <th className="p-3">المنتج</th>
                <th className="p-3">الكمية</th>
                <th className="p-3">السبب</th>
                <th className="p-3">المخزن</th>
                <th className="p-3">الحالة</th>
                <th className="p-3 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {adjustments.filter(a => a.status === "Pending").map(adj => (
                <tr key={adj.id} className="hover:bg-gray-50">
                  <td className="p-3">{new Date(adj.created_at).toLocaleDateString('ar-EG')}</td>
                  <td className="p-3 font-bold">{adj.product_name}</td>
                  <td className="p-3 text-red-600 font-bold">{adj.quantity}</td>
                  <td className="p-3">{adj.reason}</td>
                  <td className="p-3">{adj.store}</td>
                  <td className="p-3">
                    {adj.status === 'Pending' && <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-bold">قيد الانتظار</span>}
                    {adj.status === 'Approved' && <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">معتمد</span>}
                    {adj.status === 'Rejected' && <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-bold">مرفوض</span>}
                  </td>
                  <td className="p-3 text-center">
                    {adj.status === 'Pending' && userRole === 'Admin' ? (
                      <div className="flex justify-center gap-2">
                        <button onClick={() => handleAction(adj.id, 'approve')} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200" title="اعتماد">
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button onClick={() => handleAction(adj.id, 'reject')} className="p-1 bg-red-100 text-red-700 rounded hover:bg-red-200" title="رفض">
                          <XCircle className="w-5 h-5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
              {adjustments.filter(a => a.status === "Pending").length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="text-center p-8 text-gray-500">لا يوجد طلبات تسوية حالياً</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      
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
{activeTab === 'new' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 max-w-2xl mx-auto">
          <div className="mb-6 text-center">
            <PackageOpen className="w-16 h-16 text-red-200 mx-auto mb-2" />
            <h2 className="text-xl font-bold text-gray-800">إنشاء طلب إعدام مخزون</h2>
            <p className="text-gray-500 text-sm mt-1">
              سيتم إرسال الطلب لمدير النظام للاعتماد. لن يتم خصم الكمية إلا بعد الاعتماد، حيث ستسجل آلياً كـ "خسائر هالك".
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اختر المنتج التالف *</label>
              <select required className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500" value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)}>
                <option value="">-- اختر --</option>
                {products.map(p => (
                  <option key={p.product_id} value={p.product_id}>{p.name} (المتاح: {p.quantity})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">الكمية التالفة *</label>
                <input type="number" min="0.01" step="0.01" required className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500" value={damagedQty || ''} onChange={(e) => setDamagedQty(parseFloat(e.target.value))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">المخزن *</label>
                <select required className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500" value={storeName} onChange={(e) => setStoreName(e.target.value)}>
                  <option value="المخزن الرئيسي">المخزن الرئيسي</option>
                  <option value="مخزن المحل">مخزن المحل</option>
                  <option value="المعرض">المعرض</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">سبب الإهلاك (توالف) *</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {['تلف', 'كسر', 'انتهاء صلاحية', 'فقد'].map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className={`p-3 border rounded-md text-sm font-bold transition-colors ${reason === r ? 'bg-red-50 border-red-500 text-red-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="w-full bg-red-600 text-white p-4 rounded-md font-bold hover:bg-red-700 transition-colors mt-4">
              إرسال طلب التسوية للإدارة
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
