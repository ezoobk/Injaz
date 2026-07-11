import React, { useState } from 'react';
import { Navigate, Outlet, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import RoleGuard from '../components/RoleGuard';
import { UserRole } from '../types/auth';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Wrench, 
  Users, 
  Car, 
  Settings, 
  LogOut,
  Menu,
  X,
  Building2,
  DollarSign,
  FileText
} from 'lucide-react';

const DashboardLayout: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100">{t('loadingEllipsis')}</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const navigation = [
    { name: t('dashboard'), href: '/', icon: LayoutDashboard, allowedRoles: [UserRole.SuperAdmin, UserRole.CompanyAdmin, UserRole.CompanyUser, UserRole.Driver] },
    { name: t('globalOrders'), href: '/global-orders', icon: ShoppingCart, allowedRoles: [UserRole.SuperAdmin] },
    { name: t('tenantOrders'), href: '/orders', icon: ShoppingCart, allowedRoles: [UserRole.CompanyAdmin, UserRole.CompanyUser] },
    { name: t('availableOrders'), href: '/orders/available', icon: ShoppingCart, allowedRoles: [UserRole.Driver] },
    { name: t('services'), href: '/services', icon: Wrench, allowedRoles: [UserRole.CompanyAdmin] },
    { name: t('employees'), href: '/employees', icon: Users, allowedRoles: [UserRole.CompanyAdmin, UserRole.CompanyUser] },
    { name: t('users'), href: '/users', icon: Users, allowedRoles: [UserRole.SuperAdmin, UserRole.CompanyAdmin] },
    { name: t('drivers'), href: '/drivers', icon: Car, allowedRoles: [UserRole.SuperAdmin] },
    { name: t('financials'), href: '/financials', icon: DollarSign, allowedRoles: [UserRole.SuperAdmin, UserRole.CompanyAdmin, UserRole.Driver] },
    { name: t('settlements'), href: '/settlements', icon: FileText, allowedRoles: [UserRole.SuperAdmin] },
    { name: t('tenants'), href: '/tenants', icon: Building2, allowedRoles: [UserRole.SuperAdmin] },
    { name: t('settings'), href: '/settings', icon: Settings, allowedRoles: [UserRole.SuperAdmin, UserRole.CompanyAdmin, UserRole.CompanyUser, UserRole.Driver] },
  ];

  const currentRouteName = navigation.find(n => n.href === location.pathname)?.name || t('dashboard');

  return (
    <div className="min-h-screen bg-gray-100 flex overflow-hidden font-sans">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-900/80 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 start-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out lg:translate-x-0 rtl:lg:translate-x-0 lg:static lg:inset-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'}`}>
        <div className="flex items-center justify-between h-16 px-6 bg-slate-950 border-b border-slate-800">
          <span className="text-xl font-bold tracking-wider text-purple-400">INJAZ</span>
          <button className="lg:hidden text-gray-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>
        
        <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100vh-4rem)]">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
            return (
              <RoleGuard key={item.name} allowedRoles={item.allowedRoles}>
                <NavLink
                  to={item.href}
                  className={`flex items-center px-4 py-3 rounded-lg transition-colors group ${
                    isActive 
                      ? 'bg-purple-600 text-white' 
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <Icon size={20} className={`me-3 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                  <span className="font-medium">{item.name}</span>
                </NavLink>
              </RoleGuard>
            );
          })}
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Navbar */}
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-10">
          <div className="flex items-center">
            <button 
              className="lg:hidden me-4 text-gray-500 hover:text-gray-700"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>
            <h1 className="text-xl font-semibold text-gray-800 hidden sm:block">{currentRouteName}</h1>
          </div>
          
          <div className="flex items-center space-x-4 space-x-reverse sm:space-x-4">
            
            {/* Language Switcher */}
            <div className="flex bg-slate-100 rounded-lg p-1 border border-slate-200">
              <button 
                onClick={() => i18n.changeLanguage('en')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${i18n.language === 'en' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
              >
                EN
              </button>
              <button 
                onClick={() => i18n.changeLanguage('ar')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${i18n.language === 'ar' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
              >
                عربي
              </button>
            </div>
            
            <div className="text-sm text-end hidden sm:block">
              <p className="font-medium text-gray-900">{user?.fullName}</p>
              <p className="text-gray-500 text-xs">{(user?.role === UserRole.SuperAdmin ? t('roleSuperAdmin') : user?.role === UserRole.CompanyAdmin ? t('roleCompanyAdmin') : user?.role === UserRole.CompanyUser ? t('roleCompanyUser') : t('roleDriver'))}</p>
            </div>
            <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold border border-purple-200 uppercase">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="border-s ps-4 border-gray-200 ms-2">
              <button 
                onClick={logout}
                className="flex items-center text-gray-500 hover:text-red-600 transition-colors"
                title={t('logout')}
              >
                <LogOut size={20} className="rtl:-scale-x-100" />
                <span className="ms-2 text-sm font-medium hidden md:block">{t('logout')}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
