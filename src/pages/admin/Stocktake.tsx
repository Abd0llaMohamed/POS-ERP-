import React, { useState } from 'react';
import { Search, Scan, PackageOpen, Plus, AlertTriangle, CheckCircle } from 'lucide-react';

interface ScannedItem {
  id: string;
  barcode: string;
  name: string;
  systemQty: number;
  physicalQty: number;
}

export default function Stocktake() {
  const [barcode, setBarcode] = useState('');
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>([]);
  const [loading, setLoading] = useState(false);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcode) return;
    setLoading(true);

    try {
      // In a real app we'd fetch this specific product, but for now we fetch all and find it
      const token = localStorage.getItem('token');
      const response = await fetch('/api/products', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const products = await response.json();
        const product = products.find((p: any) => p.barcode === barcode);
        
        if (product) {
          const existing = scannedItems.find(item => item.id === product.product_id);
          if (existing) {
            setScannedItems(scannedItems.map(item => 
              item.id === product.product_id 
                ? { ...item, physicalQty: item.physicalQty + 1 } 
                : item
            ));
          } else {
            setScannedItems([{
              id: product.product_id,
              barcode: product.barcode,
              name: product.name,
              systemQty: product.quantity,
              physicalQty: 1
            }, ...scannedItems]);
          }
        } else {
          alert('هذا الباركود غير مسجل في النظام');
        }
      }
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setLoading(false);
      setBarcode('');
    }
  };

  const submitStocktake = () => {
    if (scannedItems.length === 0) return alert('لا يوجد منتجات مجرودة!');
    
    const diffCount = scannedItems.filter(i => i.physicalQty !== i.systemQty).length;
    
    if (diffCount > 0) {
      // confirm removed for iframe compatibility
    if (true) {
        return;
      }
    }
    
    // In Phase 4, we will connect this to a PUT/POST endpoint to log discrepancies
    alert('تم حفظ الجرد بنجاح (سيتم ربطها بالـ Database في المرحلة التالية)');
    setScannedItems([]);
  };

  return (
    <div className="h-full flex flex-col gap-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
          <Scan className="w-6 h-6 text-blue-600" />
          الجرد السريع بالباركود (Stocktake)
        </h1>
        <p className="text-sm text-gray-500">
          مرر الباركود للمنتجات الموجودة على الرف فعلياً. سيقوم النظام بمقارنة الكمية المجرودة بالكمية المسجلة وحساب العجز أو الزيادة.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 overflow-hidden">
        
        {/* Scanning Panel */}
        <div className="w-full lg:w-1/3 bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col">
          <form onSubmit={handleScan} className="flex flex-col gap-4 flex-1 justify-center">
            <div className="flex justify-center mb-6 text-gray-300">
              <PackageOpen className="w-32 h-32" />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">امسح الباركود للمنتج الموجود بيدك:</label>
              <div className="relative">
                <input
                  type="text"
                  autoFocus
                  placeholder="جاهز للمسح..."
                  className="w-full pl-10 pr-4 py-4 border-2 border-blue-200 rounded-md focus:border-blue-500 focus:ring-4 focus:ring-blue-100 text-2xl text-center font-mono outline-none transition-all"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  disabled={loading}
                />
                <Scan className="absolute left-4 top-4 text-gray-400 w-8 h-8" />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 bg-gray-800 text-white font-bold rounded-md hover:bg-gray-900 transition-colors mt-2"
            >
              {loading ? 'جاري التحقق...' : 'إدخال يدوي'}
            </button>
          </form>
        </div>

        {/* Results Panel */}
        <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
            <h2 className="font-bold text-gray-800">قائمة الجرد الحالية</h2>
            <button 
              onClick={submitStocktake}
              className="px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors"
            >
              اعتماد الجرد وتسوية المخزون
            </button>
          </div>
          
          <div className="flex-1 overflow-auto p-4">
            <table className="w-full text-right">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="p-3">الباركود</th>
                  <th className="p-3">المنتج</th>
                  <th className="p-3 text-center">النظام (دفتري)</th>
                  <th className="p-3 text-center">الفعلي (مجرود)</th>
                  <th className="p-3 text-center">الفرق (عجز/زيادة)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {scannedItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-gray-500">
                      لم يتم جرد أي منتجات بعد. ابدأ بمسح الباركود.
                    </td>
                  </tr>
                ) : (
                  scannedItems.map((item, idx) => {
                    const diff = item.physicalQty - item.systemQty;
                    let diffClass = "text-gray-900";
                    if (diff < 0) diffClass = "text-red-600 font-bold bg-red-50";
                    if (diff > 0) diffClass = "text-yellow-600 font-bold bg-yellow-50";
                    if (diff === 0) diffClass = "text-green-600 font-bold bg-green-50";

                    return (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-3 text-gray-600 font-mono text-sm">{item.barcode}</td>
                        <td className="p-3 font-medium text-gray-900">{item.name}</td>
                        <td className="p-3 text-center font-semibold text-gray-500">{item.systemQty}</td>
                        <td className="p-3 text-center">
                          <input 
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.physicalQty}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value) || 0;
                              setScannedItems(scannedItems.map(i => i.id === item.id ? { ...i, physicalQty: v } : i));
                            }}
                            className="w-20 text-center border border-gray-300 rounded p-1 font-bold text-blue-700"
                          />
                        </td>
                        <td className={`p-3 text-center ${diffClass}`}>
                          {diff < 0 && <AlertTriangle className="w-4 h-4 inline ml-1" />}
                          {diff > 0 && <Plus className="w-4 h-4 inline ml-1" />}
                          {diff === 0 && <CheckCircle className="w-4 h-4 inline ml-1" />}
                          <span dir="ltr">{diff > 0 ? '+' : ''}{diff}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
