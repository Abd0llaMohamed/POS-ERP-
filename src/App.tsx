/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './components/Layout';
import POS from './pages/POS';
import Users from './pages/admin/Users';
import AdminProducts from './pages/admin/Products';
import Stocktake from './pages/admin/Stocktake';
import InventoryAdjustments from './pages/admin/InventoryAdjustments';
import Shifts from './pages/admin/Shifts';
import Purchases from './pages/admin/Purchases';
import Analytics from './pages/admin/Analytics';
import WholesaleApprovals from './pages/admin/WholesaleApprovals';
import ProtectedRoute from './components/ProtectedRoute';

function Placeholder({ title }: { title: string }) {
  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 h-full flex flex-col justify-center items-center">
      <h2 className="text-3xl font-bold text-gray-400 mb-4">{title}</h2>
      <p className="text-gray-500">جاري بناء وتطوير هذه الشاشة...</p>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch (e) {
        localStorage.removeItem('user');
      }
    }
  }, []);

  return (
    <Router>
      <Routes>
        {/* Public Login Route */}
        <Route 
          path="/" 
          element={!user ? <Login setUser={setUser} /> : <Navigate to={user.role === 'Cashier' ? '/pos' : '/admin'} />} 
        />
        <Route 
          path="/login" 
          element={!user ? <Login setUser={setUser} /> : <Navigate to={user.role === 'Cashier' ? '/pos' : '/admin'} />} 
        />
        
        {/* Protected Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Admin', 'Viewer']} />}>
          <Route element={<Layout user={user} setUser={setUser}><Outlet /></Layout>}>
            <Route path="/admin" element={<Analytics />} />
            <Route path="/inventory" element={<AdminProducts />} />
            <Route path="/purchases" element={<Purchases />} />
            <Route path="/wholesale-approvals" element={<WholesaleApprovals />} />
            <Route path="/stocktake" element={<Stocktake />} />
            <Route path="/shifts" element={<Shifts />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/users" element={<Users />} />
          </Route>
        </Route>

        {/* Protected POS Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Admin', 'Cashier']} />}>
          <Route element={<Layout user={user} setUser={setUser}><Outlet /></Layout>}>
            <Route path="/pos" element={<POS />} />
          </Route>
        </Route>

        {/* Shared Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Admin', 'Cashier', 'Viewer']} />}>
          <Route element={<Layout user={user} setUser={setUser}><Outlet /></Layout>}>
            <Route path="/adjustments" element={<InventoryAdjustments />} />
          </Route>
        </Route>
        
        {/* Fallback Unauthorized / 404 */}
        <Route path="/unauthorized" element={
          <div className="flex h-screen items-center justify-center bg-gray-100 flex-col gap-4">
            <h1 className="text-4xl font-bold text-red-600">403</h1>
            <p className="text-lg">عفواً، غير مصرح لك بالدخول لهذه الصفحة.</p>
            <button onClick={() => window.location.href = '/'} className="px-4 py-2 bg-blue-600 text-white rounded">عودة للصفحة الرئيسية</button>
          </div>
        } />
      </Routes>
    </Router>
  );
}



