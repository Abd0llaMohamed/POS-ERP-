import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Trash2, User, CreditCard, Banknote, PauseCircle, PlayCircle, Calculator, Receipt, AlertCircle, ShoppingCart, Clock, X } from 'lucide-react';

interface Product {
  product_id: string;
  barcode: string;
  name: string;
  retail_price: number;
  wholesale_price: number;
  cost_price: number;
}

interface CartItem {
  id: string;
  barcode: string;
  name: string;
  retailPrice: number;
  wholesalePrice: number;
  costPrice: number;
  qty: number;
}

interface Customer {
  customer_id: string;
  name: string;
  phone: string;
  type: 'Retail' | 'Wholesale';
}

interface SuspendedCart {
  id: number;
  time: string;
  cart: CartItem[];
  customerPhone: string;
  customer: Customer | null;
  total: number;
}

export default function POS() {
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  
  // Pricing Engine & Customer
  const [customerPhone, setCustomerPhone] = useState('');
  const [customer, setCustomer] = useState<Customer | null>(null);

  // Wholesale request state
  const [showWholesaleModal, setShowWholesaleModal] = useState(false);
  const [wholesaleName, setWholesaleName] = useState('');
  const [wholesalePhone, setWholesalePhone] = useState('');
  const [wholesaleLoading, setWholesaleLoading] = useState(false);
  
  // Suspended Carts
  const [suspendedCarts, setSuspendedCarts] = useState<SuspendedCart[]>([]);
  const [showSuspendedDrawer, setShowSuspendedDrawer] = useState(false);
  const [cartToResumeId, setCartToResumeId] = useState<number | null>(null);
  const [cartToDeleteId, setCartToDeleteId] = useState<number | null>(null);

  // Totals & Discount
  const [discountValue, setDiscountValue] = useState<string>('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'InstaPay' | 'Visa'>('Cash');

  // Expense / Requests
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseType, setExpenseType] = useState('expense');
  const [expenseLoading, setExpenseLoading] = useState(false);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus barcode input
  useEffect(() => {
    barcodeInputRef.current?.focus();
    
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName !== 'INPUT' && target.tagName !== 'SELECT' && target.tagName !== 'BUTTON') {
        barcodeInputRef.current?.focus();
      }
    };

    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, []);

  const checkCustomer = async () => {
    if (!customerPhone) {
      setCustomer(null);
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/customers/${customerPhone}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCustomer(data);
        alert(`تم تحديد العميل: ${data.name} (${data.type === 'Wholesale' ? 'تاجر جملة' : 'قطاعي'})`);
      } else {
        alert('العميل غير موجود. سيتم تطبيق سعر القطاعي.');
        setCustomer(null);
      }
    } catch (err) {
      alert('خطأ في الاتصال');
    }
    barcodeInputRef.current?.focus();
  };

  const handleExpenseSubmit = async () => {
    if (!expenseDesc) return alert('برجاء إدخال البيان');
    
    setExpenseLoading(true);
    const token = localStorage.getItem('token');
    
    try {
      if (expenseType === 'expense') {
        if (!expenseAmount || parseFloat(expenseAmount) <= 0) return alert('برجاء إدخال مبلغ صحيح');
        
        const res = await fetch('/api/expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ amount: parseFloat(expenseAmount), description: expenseDesc })
        });
        if (res.ok) {
          alert('تم تسجيل المصروف بنجاح وخصمه من عهدة الدرج.');
        } else alert('فشل تسجيل المصروف');
      } else {
        const res = await fetch('/api/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ product_name: expenseDesc, quantity: 1, notes: 'مطلوب من نقطة البيع' })
        });
        if (res.ok) {
          alert('تم تسجيل النواقص بنجاح.');
        } else alert('فشل تسجيل النواقص');
      }
    } catch (err) {
      alert('خطأ في الاتصال');
    } finally {
      setExpenseLoading(false);
      setShowExpenseModal(false);
      setExpenseAmount('');
      setExpenseDesc('');
      barcodeInputRef.current?.focus();
    }
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcode) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/products?barcode=${barcode}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const products: Product[] = await res.json();
        const product = products.find(p => p.barcode === barcode);
        if (product) {
          addToCart(product);
        } else {
          alert('المنتج غير موجود');
        }
      }
    } catch (err) {
      console.error(err);
    }
    setBarcode('');
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.product_id);
      if (existing) {
        return prev.map(item => 
          item.id === product.product_id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { 
        id: product.product_id, 
        barcode: product.barcode, 
        name: product.name, 
        retailPrice: product.retail_price, 
        wholesalePrice: product.wholesale_price,
        costPrice: product.cost_price,
        qty: 1 
      }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
    barcodeInputRef.current?.focus();
  };

  const updateQty = (id: string, qty: number) => {
    if (qty <= 0) return removeFromCart(id);
    setCart(cart.map(item => item.id === id ? { ...item, qty } : item));
  };

  const getItemPrice = (item: CartItem) => {
    return customer?.type === 'Wholesale' ? item.wholesalePrice : item.retailPrice;
  };

  const subtotal = cart.reduce((sum, item) => sum + (getItemPrice(item) * item.qty), 0);
  
  // Discount strict rules
  const handleDiscountChange = (val: string, type: 'fixed' | 'percent') => {
    const num = parseFloat(val) || 0;
    if (type === 'percent' && num > 2) {
      alert('مطلوب موافقة الإدارة للخصم أكثر من 2% (Admin Approval Required)');
      return;
    }
    if (type === 'fixed' && num > 5) {
      alert('مطلوب موافقة الإدارة للخصم أكثر من 5 جنيه (Admin Approval Required)');
      return;
    }
    setDiscountValue(val);
    setDiscountType(type);
  };

  let discountAmount = 0;
  if (discountType === 'fixed') {
    discountAmount = parseFloat(discountValue) || 0;
  } else {
    discountAmount = subtotal * ((parseFloat(discountValue) || 0) / 100);
  }

  const roundedTotal = Math.ceil(subtotal - discountAmount); // Rounding up
  const roundingDiff = roundedTotal - (subtotal - discountAmount);

  const handleWholesaleSubmit = async () => {
    setWholesaleLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/wholesale-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ phone: wholesalePhone, name: wholesaleName })
      });
      if (res.ok) {
        alert('تم إرسال الطلب للإدارة بنجاح. بمجرد موافقة الأدمن، سيتم تفعيل حساب التاجر.');
        setShowWholesaleModal(false);
      } else {
        const error = await res.json();
        alert(error.error || 'حدث خطأ أثناء الإرسال');
      }
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    }
    setWholesaleLoading(false);
    barcodeInputRef.current?.focus();
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return alert('الفاتورة فارغة');
    
    try {
      const token = localStorage.getItem('token');
      const items = cart.map(item => ({
        product_id: item.id,
        quantity: item.qty,
        unit_price: getItemPrice(item)
      }));

      const payload = {
        items,
        payment_method: paymentMethod,
        subtotal: subtotal,
        discount: discountAmount,
        rounding: roundingDiff,
        total: roundedTotal,
        customer_id: customer ? customer.customer_id : null
      };

      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        // Ensure UI is completely flushed before print dialog blocks it
        setTimeout(() => {
          try {
            window.print();
          } catch(e) {
            console.error('Print blocked or failed:', e);
          }
          // Safely clear the cart after print dialog closes or fails
          setCart([]);
          setCustomer(null);
          setCustomerPhone('');
          setDiscountValue('');
          setPaymentMethod('Cash');
          // No alert here to prevent iframe blocking issues
        }, 150);
      } else {
        alert('حدث خطأ أثناء الدفع');
      }
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    }
    barcodeInputRef.current?.focus();
  };

  const holdInvoice = () => {
    if (cart.length === 0) return alert('الفاتورة فارغة للتعليق');
    const newSuspendedCart: SuspendedCart = {
      id: Date.now(),
      time: new Date().toLocaleTimeString('ar-EG'),
      cart: [...cart],
      customerPhone,
      customer,
      total: roundedTotal
    };
    
    const updatedSuspended = [...suspendedCarts, newSuspendedCart];
    setSuspendedCarts(updatedSuspended);
    localStorage.setItem('suspendedCarts', JSON.stringify(updatedSuspended));
    
    setCart([]);
    setCustomer(null);
    setCustomerPhone('');
    alert('تم تعليق الفاتورة بنجاح ونقلها للقائمة الجانبية.');
    barcodeInputRef.current?.focus();
  };

  const resumeSuspendedCart = (id: number, force: boolean = false) => {
    if (cart.length > 0 && !force) {
      setCartToResumeId(id);
      return;
    }
    
    const cartToResume = suspendedCarts.find(c => c.id === id);
    if (!cartToResume) return;

    setCart(cartToResume.cart);
    setCustomerPhone(cartToResume.customerPhone);
    setCustomer(cartToResume.customer);
    
    const updatedSuspended = suspendedCarts.filter(c => c.id !== id);
    setSuspendedCarts(updatedSuspended);
    localStorage.setItem('suspendedCarts', JSON.stringify(updatedSuspended));
    setShowSuspendedDrawer(false);
    barcodeInputRef.current?.focus();
  };

  useEffect(() => {
    const saved = localStorage.getItem('suspendedCarts');
    if (saved) {
      try {
        setSuspendedCarts(JSON.parse(saved));
      } catch(e) {}
    }
  }, []);

  return (
    <>
    <div className="h-full flex flex-col lg:flex-row gap-6 print:hidden">
      {/* Main POS Layout */}
      <div className="flex-[3] bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col overflow-hidden">
        
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center gap-4">
          <form onSubmit={handleScan} className="flex-1 relative">
            <Search className="w-5 h-5 absolute right-3 top-3 text-gray-400" />
            <input
              ref={barcodeInputRef}
              type="text"
              placeholder="امسح الباركود أو أدخل رقم المنتج (سريع التركيز)..."
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className="w-full pl-4 pr-10 py-3 rounded-md border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-sm text-lg"
              autoComplete="off"
            />
          </form>
          <button 
            onClick={() => setShowExpenseModal(true)}
            className="flex items-center gap-2 px-4 py-3 bg-red-50 text-red-700 border border-red-200 rounded-md hover:bg-red-100 font-semibold transition-colors whitespace-nowrap"
          >
            <Banknote className="w-5 h-5" />
            مصروفات / نواقص
          </button>
        </div>

        <div className="flex-1 overflow-auto p-0">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-100 text-gray-700 sticky top-0">
              <tr>
                <th className="p-4 font-semibold">الصنف</th>
                <th className="p-4 font-semibold">السعر ({customer?.type === 'Wholesale' ? 'جملة' : 'قطاعي'})</th>
                <th className="p-4 font-semibold text-center">الكمية</th>
                <th className="p-4 font-semibold">الإجمالي</th>
                <th className="p-4 font-semibold"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {cart.map(item => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="p-4 font-bold text-gray-900">{item.name}</td>
                  <td className="p-4 text-gray-600">{getItemPrice(item).toFixed(2)}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-3">
                      <button onClick={() => updateQty(item.id, item.qty - 1)} className="w-8 h-8 rounded bg-gray-200 hover:bg-gray-300 font-bold flex items-center justify-center">-</button>
                      <span className="w-8 text-center font-bold text-lg">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, item.qty + 1)} className="w-8 h-8 rounded bg-gray-200 hover:bg-gray-300 font-bold flex items-center justify-center">+</button>
                    </div>
                  </td>
                  <td className="p-4 font-bold text-blue-700">{(getItemPrice(item) * item.qty).toFixed(2)}</td>
                  <td className="p-4">
                    <button onClick={() => removeFromCart(item.id)} className="text-red-500 hover:text-red-700 p-2 rounded-md hover:bg-red-50">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
              {cart.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-gray-400">
                    <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    الفاتورة فارغة، قم بمسح باركود للبدء
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="w-full lg:w-96 flex flex-col gap-4">
        
        {/* Customer Section */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
            بيانات العميل (التسعير)
          </h3>
          <div className="flex gap-2 mb-3">
            <input 
              type="text" 
              placeholder="رقم تليفون العميل..." 
              className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 outline-none"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
            <button onClick={checkCustomer} className="px-3 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200">
              بحث
            </button>
          </div>
          <div className={`p-2 rounded-md text-sm font-medium text-center mb-3 ${customer?.type === 'Wholesale' ? 'bg-purple-100 text-purple-800 border border-purple-200' : 'bg-gray-100 text-gray-700'}`}>
            نوع العميل: {customer ? (customer.type === 'Wholesale' ? 'تاجر جملة (تطبيق أسعار مخفضة)' : 'قطاعي (أسعار عادية)') : 'غير محدد (قطاعي)'}
          </div>
          
          {(!customer || customer.type !== 'Wholesale') && (
            <button 
              onClick={() => { setWholesalePhone(customerPhone); setShowWholesaleModal(true); }}
              className="w-full py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 rounded-md text-sm font-semibold transition-colors"
            >
              طلب تحويل لتاجر جملة
            </button>
          )}
        </div>

        {/* Totals Section */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex-1 flex flex-col">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            ملخص الفاتورة
          </h3>
          
          <div className="space-y-3 mb-6 flex-1">
            <div className="flex justify-between text-gray-600">
              <span>الإجمالي الفرعي:</span>
              <span>{subtotal.toFixed(2)} ج.م</span>
            </div>
            
            <div className="flex justify-between items-center text-gray-600">
              <span>نوع الخصم:</span>
              <select className="p-1 text-sm border rounded" value={discountType} onChange={e => setDiscountType(e.target.value as 'fixed'|'percent')}>
                <option value="fixed">مبلغ ثابت</option>
                <option value="percent">نسبة مئوية (%)</option>
              </select>
            </div>

            <div className="flex justify-between items-center text-gray-600">
              <span>قيمة الخصم:</span>
              <input 
                type="number" 
                min="0"
                className="w-24 p-1 border border-gray-300 rounded text-left"
                value={discountValue}
                onChange={(e) => handleDiscountChange(e.target.value, discountType)}
              />
            </div>

            <div className="flex justify-between text-gray-600">
              <span>إجمالي الخصم:</span>
              <span className="text-red-600">- {discountAmount.toFixed(2)} ج.م</span>
            </div>

            {roundingDiff !== 0 && (
              <div className="flex justify-between text-sm text-gray-500">
                <span>تقريب كسور (جبر):</span>
                <span dir="ltr">{roundingDiff > 0 ? '+' : ''}{roundingDiff.toFixed(2)} ج.م</span>
              </div>
            )}
            
            <div className="border-t border-gray-200 pt-3 mt-3 flex justify-between items-center">
              <span className="text-lg font-bold text-gray-900">الصافي المطلوب:</span>
              <span className="text-2xl font-black text-blue-700">{roundedTotal.toFixed(2)} ج.م</span>
            </div>
          </div>

          <h4 className="text-sm font-semibold text-gray-500 mb-2">طريقة الدفع</h4>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <button 
              onClick={() => setPaymentMethod('Cash')}
              className={`py-2 px-1 flex flex-col items-center justify-center rounded-md border ${paymentMethod === 'Cash' ? 'bg-green-50 border-green-500 text-green-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <Banknote className="w-5 h-5 mb-1" />
              <span className="text-xs font-semibold">كاش</span>
            </button>
            <button 
              onClick={() => setPaymentMethod('InstaPay')}
              className={`py-2 px-1 flex flex-col items-center justify-center rounded-md border ${paymentMethod === 'InstaPay' ? 'bg-purple-50 border-purple-500 text-purple-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <Receipt className="w-5 h-5 mb-1" />
              <span className="text-xs font-semibold">InstaPay</span>
            </button>
            <button 
              onClick={() => setPaymentMethod('Visa')}
              className={`py-2 px-1 flex flex-col items-center justify-center rounded-md border ${paymentMethod === 'Visa' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <CreditCard className="w-5 h-5 mb-1" />
              <span className="text-xs font-semibold">فيزا</span>
            </button>
          </div>

          <div className="flex gap-2">
            <div className="flex-1 flex flex-col gap-2">
              <button onClick={holdInvoice} className="py-2 bg-amber-100 text-amber-700 font-bold rounded-md hover:bg-amber-200 flex items-center justify-center gap-2 text-sm">
                <PauseCircle className="w-4 h-4" />
                تعليق
              </button>
              <button onClick={() => setShowSuspendedDrawer(true)} className="py-2 bg-indigo-100 text-indigo-700 font-bold rounded-md hover:bg-indigo-200 flex items-center justify-center gap-2 text-sm">
                <Clock className="w-4 h-4" />
                المعلقة ({suspendedCarts.length})
              </button>
            </div>
            <button 
              onClick={handleCheckout}
              className="flex-[2] py-3 bg-green-600 text-white font-bold text-lg rounded-md hover:bg-green-700 shadow-md transition-colors"
            >
              دفع وطباعة
            </button>
          </div>
        </div>

      </div>
      
      {/* Suspended Carts Drawer */}
      {showSuspendedDrawer && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="p-4 bg-indigo-600 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Clock className="w-5 h-5" />
                الفواتير المعلقة
              </h3>
              <button onClick={() => setShowSuspendedDrawer(false)} className="hover:bg-indigo-700 p-1 rounded">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {suspendedCarts.length === 0 ? (
                <div className="text-center text-gray-500 mt-10">لا توجد فواتير معلقة حالياً</div>
              ) : (
                suspendedCarts.map((c) => (
                  <div key={c.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-bold text-gray-800">
                        العميل: {c.customer?.name || c.customerPhone || 'بدون اسم'}
                      </div>
                      <div className="text-sm text-gray-500">{c.time}</div>
                    </div>
                    <div className="text-sm text-gray-600 mb-3">
                      عدد الأصناف: {c.cart.length} | الإجمالي: {c.total.toFixed(2)} ج.م
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => resumeSuspendedCart(c.id)}
                        className="flex-1 bg-indigo-100 text-indigo-700 py-1.5 rounded text-sm font-semibold hover:bg-indigo-200"
                      >
                        استدعاء الفاتورة
                      </button>
                      <button 
                        onClick={() => {
                          setCartToDeleteId(c.id);
                        }}
                        className="bg-red-50 text-red-600 p-1.5 rounded hover:bg-red-100"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showExpenseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">تسجيل مصروفات / نواقص مطلوبة</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نوع الإدخال</label>
                <select 
                  className="w-full p-2 border border-gray-300 rounded-md outline-none"
                  value={expenseType}
                  onChange={(e) => setExpenseType(e.target.value)}
                >
                  <option value="expense">مصروفات من الدرج (نقداً)</option>
                  <option value="request">طلب منتج ناقص (عميل سأل عنه)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">البيان / اسم الصنف</label>
                <input 
                  type="text" 
                  className="w-full p-2 border border-gray-300 rounded-md outline-none focus:border-blue-500" 
                  placeholder="مثال: فاتورة كهرباء أو اسم منتج..." 
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                />
              </div>
              {expenseType === 'expense' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المبلغ (للمصروفات فقط)</label>
                  <input 
                    type="number" 
                    min="0"
                    step="0.5"
                    className="w-full p-2 border border-gray-300 rounded-md outline-none focus:border-blue-500" 
                    placeholder="0.00" 
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => { setShowExpenseModal(false); barcodeInputRef.current?.focus(); }}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
              >
                إلغاء
              </button>
              <button 
                onClick={handleExpenseSubmit} 
                disabled={expenseLoading}
                className="px-4 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:bg-blue-400"
              >
                {expenseLoading ? 'جاري الحفظ...' : 'حفظ التسجيل'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wholesale Request Modal */}
      {showWholesaleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2 text-indigo-700 flex items-center gap-2">
              <User className="w-5 h-5" />
              طلب اعتماد تاجر جملة
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              سيتم إرسال هذا الطلب للإدارة (الأدمن) للموافقة عليه. بعد الموافقة، سيتم تطبيق أسعار الجملة تلقائياً عند إدخال رقم هذا العميل.
            </p>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رقم التليفون (إلزامي)</label>
                <input 
                  type="text" 
                  required
                  className="w-full p-2 border border-gray-300 rounded-md outline-none focus:border-indigo-500 bg-gray-50" 
                  value={wholesalePhone}
                  onChange={(e) => setWholesalePhone(e.target.value)}
                  readOnly={!!customerPhone}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسم التاجر / المحل (اختياري)</label>
                <input 
                  type="text" 
                  className="w-full p-2 border border-gray-300 rounded-md outline-none focus:border-indigo-500" 
                  placeholder="مثال: سوبر ماركت الهدى" 
                  value={wholesaleName}
                  onChange={(e) => setWholesaleName(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => { setShowWholesaleModal(false); barcodeInputRef.current?.focus(); }}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
              >
                إلغاء
              </button>
              <button 
                onClick={handleWholesaleSubmit} 
                disabled={wholesaleLoading || !wholesalePhone}
                className="px-4 py-2 text-white bg-indigo-600 hover:bg-indigo-700 rounded-md disabled:bg-indigo-400"
              >
                {wholesaleLoading ? 'جاري الإرسال...' : 'إرسال الطلب للإدارة'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Hidden Thermal Receipt Print Section */}
    <div id="printable-receipt" className="hidden text-black font-sans bg-white p-2 text-center" dir="rtl">
      <h2 className="text-xl font-black mb-1">Sherbin Market</h2>
      <p className="text-sm border-b border-black pb-2 mb-2">رقم الفاتورة: #{Math.floor(Math.random() * 10000)}</p>
      
      <table className="w-full text-xs text-right border-b border-black mb-2">
        <thead>
          <tr className="border-b border-black border-dashed">
            <th className="pb-1 w-1/2">الصنف</th>
            <th className="pb-1 text-center">الكمية</th>
            <th className="pb-1 text-left">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {cart.map(item => (
            <tr key={item.id}>
              <td className="py-1">{item.name}</td>
              <td className="py-1 text-center">{item.qty}</td>
              <td className="py-1 text-left">{(getItemPrice(item) * item.qty).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="text-xs text-right space-y-1 border-b border-black border-dashed pb-2 mb-2">
        <div className="flex justify-between"><span>الإجمالي:</span> <span>{subtotal.toFixed(2)}</span></div>
        {discountAmount > 0 && <div className="flex justify-between"><span>الخصم:</span> <span>- {discountAmount.toFixed(2)}</span></div>}
        <div className="flex justify-between font-black text-sm mt-1"><span>المطلوب:</span> <span>{roundedTotal.toFixed(2)} ج.م</span></div>
      </div>
      <p className="text-xs font-bold mt-2">طريقة الدفع: {paymentMethod === 'Cash' ? 'كاش' : paymentMethod}</p>
      <p className="text-xs mt-2">شكراً لزيارتكم!</p>
    </div>
    </>
  );
}
