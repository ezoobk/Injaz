import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './context/AuthContext';
import { UserRole } from './types/auth';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import Unauthorized from './pages/Unauthorized';
import Services from './pages/Services';
import Orders from './pages/Orders';
import Employees from './pages/Employees';
import Drivers from './pages/Drivers';
import GlobalOrders from './pages/GlobalOrders';
import Tenants from './pages/Tenants';
import Users from './pages/Users';
import Financials from './pages/Financials';
import Settlements from './pages/Settlements';
import PublicBookingPage from './pages/PublicBookingPage';
import Settings from './pages/Settings';

const App: React.FC = () => {
  const { i18n } = useTranslation();

  useEffect(() => {
    document.documentElement.dir = i18n.dir();
    document.documentElement.lang = i18n.language;
  }, [i18n, i18n.language]);

  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/book/:slug" element={<PublicBookingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<DashboardHome />} />
            <Route path="/global-orders" element={
            <ProtectedRoute allowedRoles={[UserRole.SuperAdmin]}>
              <GlobalOrders />
            </ProtectedRoute>
          } />
          <Route path="/tenants" element={
            <ProtectedRoute allowedRoles={[UserRole.SuperAdmin]}>
              <Tenants />
            </ProtectedRoute>
          } />
          <Route path="/users" element={
            <ProtectedRoute allowedRoles={[UserRole.SuperAdmin, UserRole.CompanyAdmin]}>
              <Users />
            </ProtectedRoute>
          } />
          <Route path="/settlements" element={
            <ProtectedRoute allowedRoles={[UserRole.SuperAdmin]}>
              <Settlements />
            </ProtectedRoute>
          } />
            <Route path="orders" element={
              <ProtectedRoute allowedRoles={[UserRole.CompanyAdmin, UserRole.CompanyUser]}>
                <Orders />
              </ProtectedRoute>
            } />
            <Route path="orders/available" element={<div className="p-4 bg-white rounded shadow">Available Orders Page</div>} />
            
            <Route path="services" element={
              <ProtectedRoute allowedRoles={[UserRole.CompanyAdmin]}>
                <Services />
              </ProtectedRoute>
            } />
            
            <Route path="employees" element={
              <ProtectedRoute allowedRoles={[UserRole.CompanyAdmin, UserRole.CompanyUser]}>
                <Employees />
              </ProtectedRoute>
            } />
            <Route path="drivers" element={
              <ProtectedRoute allowedRoles={[UserRole.SuperAdmin]}>
                <Drivers />
              </ProtectedRoute>
            } />
            <Route path="financials" element={
              <ProtectedRoute allowedRoles={[UserRole.SuperAdmin, UserRole.CompanyAdmin, UserRole.Driver]}>
                <Financials />
              </ProtectedRoute>
            } />
            <Route path="companies" element={<div className="p-4 bg-white rounded shadow">Tenants Page</div>} />
            <Route path="settings" element={<Settings />} />
          </Route>
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
