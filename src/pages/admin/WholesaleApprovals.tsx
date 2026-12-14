import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, User } from 'lucide-react';

interface WholesaleRequest {
  id: string;
  cashier_email: string;
  phone: string;
  name: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  created_at: string;
}

export default function WholesaleApprovals() {
  const [requests, setRequests] = useState<WholesaleRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/wholesale-requests', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setRequests(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    // window.confirm removed for iframe compatibility
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/wholesale-requests/${id}/${action}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchRequests();
      } else {
        alert('حدث خطأ أثناء معالجة الطلب');
      }
    } catch (err) {
      console.error(err);
      alert('خطأ في الاتصال بالخادم');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">طلبات اعتماد تجار الجملة</h2>
          <p className="text-sm text-gray-500 mt-1">
            طلبات الكاشير لتحويل عملاء إلى نظام تسعير الجملة
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">جاري التحميل...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-gray-500">لا توجد طلبات حالياً</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="p-4 font-semibold">تاريخ الطلب</th>
                  <th className="p-4 font-semibold">الكاشير</th>
                  <th className="p-4 font-semibold">بيانات التاجر</th>
                  <th className="p-4 font-semibold">حالة الطلب</th>
                  <th className="p-4 font-semibold">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requests.map(req => (
                  <tr key={req.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 text-gray-600">
                      {new Date(req.created_at).toLocaleString('ar-EG')}
                    </td>
                    <td className="p-4 font-medium text-gray-800">{req.cashier_email}</td>
                    <td className="p-4">
                      <div className="font-bold text-gray-900">{req.phone}</div>
                      <div className="text-gray-500">{req.name || 'بدون اسم'}</div>
                    </td>
                    <td className="p-4">
                      {req.status === 'Pending' && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800"><Clock className="w-3 h-3" /> معلق</span>}
                      {req.status === 'Approved' && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"><CheckCircle className="w-3 h-3" /> تمت الموافقة</span>}
                      {req.status === 'Rejected' && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800"><XCircle className="w-3 h-3" /> مرفوض</span>}
                    </td>
                    <td className="p-4">
                      {req.status === 'Pending' && (
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleAction(req.id, 'approve')}
                            className="p-1.5 text-green-600 bg-green-50 hover:bg-green-100 rounded"
                            title="موافقة واعتماد"
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => handleAction(req.id, 'reject')}
                            className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded"
                            title="رفض"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
