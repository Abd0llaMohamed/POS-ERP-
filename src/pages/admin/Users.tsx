import React, { useState, useEffect } from 'react';
import { Users as UsersIcon, Plus, Trash2, Shield, Lock } from 'lucide-react';

export default function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({ email: '', password: '', role: 'Cashier' });
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newUser)
      });
      if (res.ok) {
        alert('تم إضافة المستخدم بنجاح');
        setShowAddModal(false);
        setNewUser({ email: '', password: '', role: 'Cashier' });
        fetchUsers();
      } else {
        const data = await res.json();
        alert(data.error || 'فشل إضافة المستخدم');
      }
    } catch (err) {
      alert('خطأ في الاتصال');
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/users/${userId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ is_active: !currentStatus })
      });
      if (res.ok) {
        fetchUsers();
      } else {
        const data = await res.json();
        alert(data.error || 'فشل تحديث حالة المستخدم');
      }
    } catch (err) {
      alert('خطأ في الاتصال');
    }
  };

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
            <UsersIcon className="w-6 h-6 text-blue-600" />
            المستخدمين والصلاحيات
          </h1>
          <p className="text-sm text-gray-500">إدارة حسابات النظام وتعيين الصلاحيات</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          إضافة مستخدم
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex-1">
        {loading ? (
          <div className="p-8 text-center text-gray-500">جاري تحميل البيانات...</div>
        ) : (
          <table className="w-full text-right">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
              <tr>
                <th className="p-4 font-bold">البريد الإلكتروني</th>
                <th className="p-4 font-bold">الصلاحية</th>
                <th className="p-4 font-bold">تاريخ الإنشاء</th>
                <th className="p-4 font-bold">الحالة</th>
                <th className="p-4 font-bold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.user_id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                  <td className="p-4 font-bold" dir="ltr">{u.email}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      u.role === 'Admin' ? 'bg-purple-100 text-purple-800' :
                      u.role === 'Cashier' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {u.role === 'Admin' ? 'أدمن' : u.role === 'Cashier' ? 'كاشير' : 'مراقب'}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-500" dir="ltr">
                    {new Date(u.created_at).toLocaleDateString('ar-EG')}
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      u.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {u.is_active ? 'نشط' : 'موقوف'}
                    </span>
                  </td>
                  <td className="p-4">
                    <button 
                      onClick={() => handleToggleStatus(u.user_id, u.is_active)}
                      className={`text-sm px-3 py-1 rounded font-bold ${u.is_active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
                    >
                      {u.is_active ? 'إيقاف الحساب' : 'تفعيل الحساب'}
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">لا يوجد مستخدمين لعرضهم</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              إضافة مستخدم جديد
            </h2>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">البريد الإلكتروني (تسجيل الدخول)</label>
                <input 
                  required 
                  type="email" 
                  dir="ltr"
                  placeholder="user@example.com"
                  className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={newUser.email} 
                  onChange={e => setNewUser({...newUser, email: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">كلمة المرور</label>
                <input 
                  required 
                  type="password" 
                  dir="ltr"
                  className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={newUser.password} 
                  onChange={e => setNewUser({...newUser, password: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">نوع الصلاحية</label>
                <select 
                  className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={newUser.role} 
                  onChange={e => setNewUser({...newUser, role: e.target.value})}
                >
                  <option value="Admin">أدمن (إدارة كاملة)</option>
                  <option value="Cashier">كاشير (مبيعات فقط)</option>
                  <option value="Viewer">مراقب (اطلاع فقط)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-gray-200 rounded font-bold">إلغاء</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded font-bold">إنشاء المستخدم</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
