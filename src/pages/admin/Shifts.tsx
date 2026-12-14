import React from 'react';
import { useState, useEffect } from 'react';
import { Clock, Banknote, FileText, AlertCircle, TrendingDown, ChevronDown, ChevronUp } from 'lucide-react';

export default function Shifts() {
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedShift, setExpandedShift] = useState<string | null>(null);
  const [shiftDetails, setShiftDetails] = useState<Record<string, any>>({});
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    const fetchShifts = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/shifts', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setShifts(data);
        }
      } catch (err) {
        console.error("Failed to load shifts");
      } finally {
        setLoading(false);
      }
    };
    fetchShifts();
  }, []);

  const toggleExpand = async (shiftId: string) => {
    if (expandedShift === shiftId) {
      setExpandedShift(null);
      return;
    }
    setExpandedShift(shiftId);
    
    if (!shiftDetails[shiftId]) {
      setDetailsLoading(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/shifts/${shiftId}/details`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setShiftDetails(prev => ({ ...prev, [shiftId]: data }));
        }
      } catch (err) {
        console.error("Failed to load details");
      } finally {
        setDetailsLoading(false);
      }
    }
  };

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
          <Clock className="w-6 h-6 text-blue-600" />
          إدارة الورديات (Shifts)
        </h1>
        <p className="text-sm text-gray-500">
          متابعة ورديات الكاشير، العجز والزيادة في الدرج، حركات الإقفال، والمصروفات.
        </p>
      </div>

      <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex flex-col">
        <div className="overflow-x-auto p-4">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
              <tr>
                <th className="p-4 w-10"></th>
                <th className="p-4 font-semibold">التاريخ</th>
                <th className="p-4 font-semibold">المستخدم</th>
                <th className="p-4 font-semibold">دخول</th>
                <th className="p-4 font-semibold">خروج</th>
                <th className="p-4 font-semibold">متوقعة</th>
                <th className="p-4 font-semibold">فعلية</th>
                <th className="p-4 font-semibold">مصروفات</th>
                <th className="p-4 font-semibold text-center">الفرق</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-500">جاري التحميل...</td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-500">لا توجد ورديات مسجلة</td>
                </tr>
              ) : (
                shifts.map((shift: any, index: number) => {
                  const sTime = new Date(shift.start_time);
                  const eTime = shift.end_time ? new Date(shift.end_time) : null;
                  const diff = shift.shortage ? parseFloat(shift.shortage) : 0;
                  const totalExp = shift.total_expenses ? parseFloat(shift.total_expenses) : 0;
                  
                  return (
                    <React.Fragment key={shift.shift_id || index}>
                      <tr className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => toggleExpand(shift.shift_id)}>
                        <td className="p-4">
                          {expandedShift === shift.shift_id ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
                        </td>
                        <td className="p-4 text-gray-700 font-medium">{sTime.toLocaleDateString('ar-EG')}</td>
                        <td className="p-4 text-blue-600 font-semibold">{shift.user_email}</td>
                        <td className="p-4 text-gray-600">{sTime.toLocaleTimeString('ar-EG')}</td>
                        <td className="p-4 text-gray-600">
                          {eTime ? eTime.toLocaleTimeString('ar-EG') : (
                            <span className="inline-block px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">مفتوحة</span>
                          )}
                        </td>
                        <td className="p-4 font-medium">{shift.expected_cash !== null ? parseFloat(shift.expected_cash).toFixed(2) : '-'}</td>
                        <td className="p-4 font-medium">{shift.actual_cash !== null ? parseFloat(shift.actual_cash).toFixed(2) : '-'}</td>
                        <td className="p-4 font-medium text-red-600">{totalExp.toFixed(2)}</td>
                        <td className="p-4 text-center">
                          {shift.end_time ? (
                            <span dir="ltr" className={`font-bold ${diff < 0 ? 'text-red-600' : diff > 0 ? 'text-green-600' : 'text-gray-600'}`}>
                              {diff > 0 ? '+' : ''}{diff.toFixed(2)}
                            </span>
                          ) : '-'}
                        </td>
                      </tr>
                      {expandedShift === shift.shift_id && (
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <td colSpan={9} className="p-0">
                            <div className="p-6">
                              {detailsLoading && !shiftDetails[shift.shift_id] ? (
                                <p className="text-gray-500 text-center text-sm py-4">جاري تحميل التفاصيل...</p>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                  {/* المبيعات */}
                                  <div>
                                    <h4 className="font-bold text-gray-900 mb-4 border-b pb-2 text-sm flex items-center gap-2">
                                      <FileText className="w-4 h-4 text-blue-600" /> مبيعات الوردية
                                    </h4>
                                    {shiftDetails[shift.shift_id]?.sales?.length === 0 ? (
                                      <p className="text-sm text-gray-500">لا توجد مبيعات في هذه الوردية</p>
                                    ) : (
                                      <table className="w-full text-right text-xs">
                                        <thead className="text-gray-500 border-b">
                                          <tr>
                                            <th className="pb-2 font-medium">رقم الفاتورة</th>
                                            <th className="pb-2 font-medium">الوقت</th>
                                            <th className="pb-2 font-medium">المبلغ</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                          {shiftDetails[shift.shift_id]?.sales?.map((sale: any, i: number) => (
                                            <tr key={i}>
                                              <td className="py-2 text-blue-600">{sale.invoice_number}</td>
                                              <td className="py-2 text-gray-600">{new Date(sale.created_at).toLocaleTimeString('ar-EG')}</td>
                                              <td className="py-2 font-medium">{parseFloat(sale.total).toFixed(2)}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    )}
                                  </div>

                                  {/* المصروفات */}
                                  <div>
                                    <h4 className="font-bold text-gray-900 mb-4 border-b pb-2 text-sm flex items-center gap-2">
                                      <TrendingDown className="w-4 h-4 text-red-600" /> مصروفات الوردية
                                    </h4>
                                    {shiftDetails[shift.shift_id]?.expenses?.length === 0 ? (
                                      <p className="text-sm text-gray-500">لا توجد مصروفات في هذه الوردية</p>
                                    ) : (
                                      <table className="w-full text-right text-xs">
                                        <thead className="text-gray-500 border-b">
                                          <tr>
                                            <th className="pb-2 font-medium">الوصف</th>
                                            <th className="pb-2 font-medium">الوقت</th>
                                            <th className="pb-2 font-medium">المبلغ</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                          {shiftDetails[shift.shift_id]?.expenses?.map((exp: any, i: number) => (
                                            <tr key={i}>
                                              <td className="py-2 text-gray-800">{exp.description || 'مصروف عام'}</td>
                                              <td className="py-2 text-gray-600">{new Date(exp.expense_date).toLocaleTimeString('ar-EG')}</td>
                                              <td className="py-2 font-medium text-red-600">{parseFloat(exp.amount).toFixed(2)}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
