import { useState, useEffect } from 'react';
import { TrendingUp, CreditCard, Activity, Package, AlertCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function Analytics() {
  const [stats, setStats] = useState({
    salesToday: 0,
    salesMonth: 0,
    cogsMonth: 0,
    expensesMonth: 0,
    lowStockProducts: [] as any[],
    expiringProducts: [] as any[]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/analytics/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to load analytics");
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-gray-500">جاري تحميل البيانات...</div>;
  }

  const netCash = stats.salesMonth - stats.expensesMonth;
  const netProfit = stats.salesMonth - stats.cogsMonth - stats.expensesMonth;

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
          <Activity className="w-6 h-6 text-blue-600" />
          التحليلات الختامية (Dashboard)
        </h1>
        <p className="text-sm text-gray-500">نظرة عامة على أداء المبيعات، الإيرادات، والمصروفات خلال الشهر الحالي.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        
        {/* Sales Today */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">مبيعات اليوم</p>
              <h3 className="text-3xl font-bold text-gray-900">{stats.salesToday.toFixed(2)}</h3>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>
          <div className="flex items-center text-sm font-medium text-blue-600">
            <span dir="ltr">EGP</span>
          </div>
        </div>

        {/* Sales Month */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">إجمالي مبيعات الشهر</p>
              <h3 className="text-3xl font-bold text-gray-900">{stats.salesMonth.toFixed(2)}</h3>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-lg">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className="flex items-center text-sm font-medium text-green-600">
            <ArrowUpRight className="w-4 h-4 mr-1" />
            <span>إيرادات نقدية</span>
          </div>
        </div>

        {/* Expenses Month */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">مصروفات الشهر</p>
              <h3 className="text-3xl font-bold text-gray-900">{stats.expensesMonth.toFixed(2)}</h3>
            </div>
            <div className="p-3 bg-red-50 text-red-600 rounded-lg">
              <ArrowDownRight className="w-6 h-6" />
            </div>
          </div>
          <div className="flex items-center text-sm font-medium text-red-600">
            <ArrowDownRight className="w-4 h-4 mr-1" />
            <span>تدفق خارج</span>
          </div>
        </div>

        {/* Net Flow / Low Stock */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">صافي النقدية</p>
              <h3 className="text-3xl font-bold text-gray-900">{netCash.toFixed(2)}</h3>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
              <Activity className="w-6 h-6" />
            </div>
          </div>
          <div className="flex items-center text-sm font-medium text-purple-600">
            <span>المبيعات - المصروفات</span>
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">صافي الأرباح</p>
              <h3 className={`text-3xl font-bold ${netProfit >= 0 ? 'text-green-700' : 'text-red-600'}`}>{netProfit.toFixed(2)}</h3>
            </div>
            <div className={`p-3 rounded-lg ${netProfit >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className={`flex items-center text-sm font-medium ${netProfit >= 0 ? 'text-green-700' : 'text-red-600'}`}>
            <span>المبيعات - التكلفة - المصروفات</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Alerts / Tasks */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            تنبيهات النظام
          </h2>
          
          {stats.lowStockProducts && stats.lowStockProducts.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 mb-4">
              <Package className="w-5 h-5 text-red-500 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-bold text-red-800">نواقص المخزون</h4>
                <p className="text-sm text-red-600 mt-1 mb-3">
                  يوجد عدد ({stats.lowStockProducts.length}) منتجات وصلت للحد الأدنى من المخزون أو نفذت تماماً. برجاء تسجيل أوامر شراء جديدة.
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {stats.lowStockProducts.map((p: any) => (
                    <div key={p.product_id} className="bg-white/60 p-2 rounded border border-red-100 text-sm flex justify-between">
                      <span className="font-bold text-red-900">{p.name}</span>
                      <span className="text-red-700 font-mono text-xs font-bold">
                        الكمية: {p.quantity} (الحد الأدنى: {p.min_stock_level})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          {stats.expiringProducts && stats.expiringProducts.length > 0 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3 mb-4">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-bold text-yellow-800">منتجات تقترب من انتهاء الصلاحية</h4>
                <p className="text-sm text-yellow-700 mt-1 mb-3">
                  يوجد عدد ({stats.expiringProducts.length}) منتجات ستنتهي صلاحيتها خلال أقل من شهرين. يُنصح بعمل عروض لتصريفها.
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {stats.expiringProducts.map((p: any) => (
                    <div key={p.product_id} className="bg-white/60 p-2 rounded border border-yellow-100 text-sm flex justify-between">
                      <span className="font-bold text-yellow-900">{p.name}</span>
                      <span className="text-yellow-700 font-mono text-xs">
                        {new Date(p.expiry_date).toLocaleDateString('ar-EG')} (الكمية: {p.quantity})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(!stats.lowStockProducts || stats.lowStockProducts.length === 0) && (!stats.expiringProducts || stats.expiringProducts.length === 0) && (
            <div className="p-4 bg-green-50 border border-green-100 rounded-lg text-green-700">
              جميع المنتجات متوفرة بكميات آمنة وصلاحيات سارية.
            </div>
          )}

        </div>
        
        {/* Future Chart Placeholder */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center justify-center text-gray-400">
          <TrendingUp className="w-16 h-16 mb-4 text-gray-300" />
          <p>سيتم عرض الرسوم البيانية للتحليلات (Charts) هنا</p>
        </div>
      </div>

    </div>
  );
}
