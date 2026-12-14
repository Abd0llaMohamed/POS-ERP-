import React, { ReactNode, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Store, LogOut, LayoutDashboard, ShoppingCart, Package, Users, BarChart3, Clock, AlertTriangle } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  user: any;
  setUser: (user: any) => void;
}

export default function Layout({ children, user, setUser }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [actualCash, setActualCash] = useState('');

  const handleLogoutClick = () => {
    if (user?.role === 'Cashier') {
      setShowLogoutModal(true);
    } else {
      performLogout();
    }
  };

  const performLogout = () => {
    setUser(null);
    navigate('/');
  };

  const submitReconciliation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/shifts/end', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ actual_cash: parseFloat(actualCash) })
      });
      
      if (response.ok) {
        alert(`تم إقفال الوردية بنجاح وتسجيل النقدية الفعلية.`);
        setShowLogoutModal(false);
        performLogout();
      } else {
        const data = await response.json();
        alert(data.error || 'فشل إقفال الوردية');
      }
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    }
  };

  const navItems = [
    { name: 'نقطة البيع (POS)', path: '/pos', icon: ShoppingCart, roles: ['Admin', 'Cashier'] },
    { name: 'لوحة القيادة والتحليلات', path: '/analytics', icon: BarChart3, roles: ['Admin', 'Viewer'] },
    { name: 'البضاعة والمخزون', path: '/inventory', icon: Package, roles: ['Admin', 'Viewer'] },
    { name: 'المشتريات وإضافة مخزون', path: '/purchases', icon: Package, roles: ['Admin'] },
    { name: 'طلبات الجملة', path: '/wholesale-approvals', icon: Users, roles: ['Admin'] },
    { name: 'الجرد', path: '/stocktake', icon: AlertTriangle, roles: ['Admin', 'Viewer'] },
    { name: 'تسويات المخزون (توالف)', path: '/adjustments', icon: AlertTriangle, roles: ['Admin', 'Cashier', 'Viewer'] },
    { name: 'إدارة الورديات', path: '/shifts', icon: Clock, roles: ['Admin', 'Viewer'] },
    { name: 'المستخدمين والصلاحيات', path: '/users', icon: Users, roles: ['Admin'] },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex" dir="rtl">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg flex flex-col hidden md:flex">
        <div className="p-4 flex items-center gap-3 border-b border-gray-200">
          <Store className="w-8 h-8 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-800">ERP System</h1>
        </div>
        
        <div className="p-4 bg-blue-50 border-b border-gray-200">
          <p className="text-sm text-gray-600">مرحباً بك،</p>
          <p className="font-semibold text-gray-900 truncate">{user?.email}</p>
          <span className="inline-block px-2 py-1 mt-2 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
            {user?.role}
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {navItems.filter(item => item.roles.includes(user?.role)).map((item) => {
              const isActive = location.pathname.startsWith(item.path);
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                      isActive 
                        ? 'bg-blue-50 text-blue-700 font-medium' 
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-gray-200">
          <button
            onClick={handleLogoutClick}
            className="flex items-center gap-2 w-full px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile header can go here */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </div>
      </main>

      {/* Cashier Logout Reconciliation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">إقفال الوردية (تسجيل الخروج)</h3>
            <p className="text-gray-600 mb-6 text-sm">
              أنت على وشك إنهاء ورديتك. يرجى إدخال المبلغ النقدي الفعلي الموجود في الدرج الآن ليتم مطابقته مع النظام. لا يمكنك تسجيل الخروج بدون هذه الخطوة.
            </p>
            <form onSubmit={submitReconciliation}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">المبلغ النقدي بالدرج (ج.م)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  placeholder="مثال: 5400"
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                >
                  تأكيد وتسجيل الخروج
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
