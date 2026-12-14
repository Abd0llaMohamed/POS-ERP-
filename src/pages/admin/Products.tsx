import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Package, AlertCircle } from 'lucide-react';

interface Product {
  product_id: string;
  barcode: string;
  name: string;
  category_name?: string;
  supplier_name?: string;
  cost_price: number;
  wholesale_price: number;
  retail_price: number;
  quantity: number;
  min_stock_level: number;
  expiry_date?: string;
}

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);

  // Form state
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    barcode: '',
    name: '',
    cost_price: 0,
    wholesale_price: 0,
    retail_price: 0,
    quantity: 0,
    min_stock_level: 5,
    expiry_date: ''
  });

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/products', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (err) {
      console.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const isEditing = !!editingProduct;
    
    const url = isEditing ? `/api/products/${editingProduct.product_id}` : '/api/products';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setShowModal(false);
        fetchProducts(); // Refresh list
      } else {
        const data = await res.json();
        setFormError(data.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch (err) {
      setFormError('فشل الاتصال بالخادم');
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      barcode: '',
      name: '',
      cost_price: 0,
      wholesale_price: 0,
      retail_price: 0,
      quantity: 0,
      min_stock_level: 5,
      expiry_date: ''
    });
    setFormError(null);
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      barcode: p.barcode,
      name: p.name,
      cost_price: p.cost_price,
      wholesale_price: p.wholesale_price,
      retail_price: p.retail_price,
      quantity: p.quantity,
      min_stock_level: p.min_stock_level,
      expiry_date: p.expiry_date ? p.expiry_date.split('T')[0] : '' // Format for date input
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchProducts();
      } else {
        const data = await res.json();
        alert(data.error || 'فشل الحذف');
      }
    } catch (err) {
      alert('خطأ في الاتصال');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.includes(searchQuery) || p.barcode.includes(searchQuery)
  );

  return (
    <div className="h-full flex flex-col gap-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-blue-600" />
            المنتجات والمخزون
          </h1>
          <p className="text-sm text-gray-500 mt-1">إدارة البضاعة، الأسعار، ومراقبة المخزون</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute right-3 top-2.5 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="بحث بالاسم أو الباركود..."
              className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md outline-none focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  // If no products match, assume it's a new barcode being scanned and open Add Modal
                  const exactMatch = products.find(p => p.barcode === searchQuery);
                  if (exactMatch) {
                    openEditModal(exactMatch);
                  } else if (searchQuery && filteredProducts.length === 0) {
                    openAddModal();
                    setFormData(prev => ({ ...prev, barcode: searchQuery }));
                  }
                }
              }}
              autoFocus
            />
          </div>
          <button 
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>إضافة منتج</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
              <tr>
                <th className="p-4 font-semibold">الباركود</th>
                <th className="p-4 font-semibold">اسم المنتج</th>
                <th className="p-4 font-semibold">التكلفة</th>
                <th className="p-4 font-semibold">القطاعي / الجملة</th>
                <th className="p-4 font-semibold">الكمية</th>
                <th className="p-4 font-semibold">قيمة المخزون</th>
                <th className="p-4 font-semibold">تاريخ الصلاحية</th>
                <th className="p-4 font-semibold text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-500">جاري التحميل...</td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-500">لا توجد منتجات</td>
                </tr>
              ) : (
                filteredProducts.map(p => (
                  <tr key={p.product_id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 text-gray-600 font-mono text-xs">{p.barcode}</td>
                    <td className="p-4 font-medium text-gray-900">{p.name}</td>
                    <td className="p-4 text-gray-600">{p.cost_price.toFixed(2)}</td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="text-blue-600 font-semibold">{p.retail_price.toFixed(2)}</span>
                        <span className="text-purple-600 text-xs">{p.wholesale_price.toFixed(2)}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${p.quantity <= p.min_stock_level ? 'text-red-600' : 'text-green-600'}`}>
                          {p.quantity}
                        </span>
                        {p.quantity <= p.min_stock_level && (
                          <span title="كمية منخفضة">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-gray-700 font-medium">
                      {(p.quantity * p.cost_price).toFixed(2)}
                    </td>
                    <td className="p-4 text-gray-500 text-xs">
                      {p.expiry_date ? new Date(p.expiry_date).toLocaleDateString('ar-EG') : '-'}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => openEditModal(p)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="تعديل"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setProductToDelete(p.product_id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-gray-200 bg-gray-50">
              <h2 className="text-xl font-bold text-gray-900">
                {editingProduct ? 'تعديل منتج' : 'إضافة منتج جديد'}
              </h2>
            </div>
            
            <form id="productForm" onSubmit={handleSubmit} className="flex flex-col h-full">
            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formError && <div className="md:col-span-2 p-3 bg-red-50 text-red-700 rounded-md text-sm border border-red-200">{formError}</div>}
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">اسم المنتج *</label>
                  <input type="text" name="name" required value={formData.name} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الباركود *</label>
                  <input type="text" name="barcode" required value={formData.barcode} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" dir="ltr" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ الصلاحية</label>
                  <input type="date" name="expiry_date" value={formData.expiry_date} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>

                <div className="border-t border-gray-200 md:col-span-2 mt-2 pt-4 mb-2">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">التسعير</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">سعر التكلفة *</label>
                      <input type="number" step="0.01" min="0" name="cost_price" required value={formData.cost_price || ''} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">سعر القطاعي *</label>
                      <input type="number" step="0.01" min="0" name="retail_price" required value={formData.retail_price || ''} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">سعر الجملة *</label>
                      <input type="number" step="0.01" min="0" name="wholesale_price" required value={formData.wholesale_price || ''} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-200 md:col-span-2 pt-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">المخزون</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">الكمية في المخزون *</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        min="0" 
                        name="quantity" 
                        value={formData.quantity || ''} 
                        onChange={handleInputChange} 
                        
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">الحد الأدنى للتنبيه *</label>
                      <input type="number" step="0.01" min="0" name="min_stock_level" required value={formData.min_stock_level || ''} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                  </div>
                </div>

              </div>
            </div>
            
            <div className="p-5 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
              <button 
                type="button" 
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-md hover:bg-gray-100 transition-colors"
              >
                إلغاء
              </button>
              <button 
                type="submit"
                className="px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors shadow-sm"
              >
                حفظ المنتج
              </button>
            </div>
            </form>
          </div>
        </div>
      )}

    
      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">تأكيد الحذف</h3>
            <p className="text-gray-500 mb-6">هل أنت متأكد من رغبتك في حذف هذا المنتج بشكل نهائي؟</p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md font-medium transition-colors"
              >
                إلغاء
              </button>
              <button 
                onClick={() => {
                  handleDelete(productToDelete);
                  setProductToDelete(null);
                }}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-md font-medium transition-colors"
              >
                نعم، احذف المنتج
              </button>
            </div>
          </div>
        </div>
      )}
  
</div>
  );
}
