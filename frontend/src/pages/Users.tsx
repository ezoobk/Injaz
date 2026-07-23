import React, { useState, useEffect } from 'react';
import { Users as UsersIcon, Plus, Edit2, CheckCircle, XCircle, List, LayoutGrid } from 'lucide-react';
import { getAllUsers, createUser, updateUser, type UserResponseDto, type CreateUserRequestDto, type UpdateUserRequestDto } from '../api/users';
import { getAllCompanies, type CompanyDto } from '../api/companies';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/auth';
import { useTranslation } from 'react-i18next';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const Users: React.FC = () => {
  const { t } = useTranslation();
  
  const roleMap: Record<string, string> = {
    [UserRole.SuperAdmin]: t('roleSuperAdmin'),
    [UserRole.CompanyAdmin]: t('roleCompanyAdmin'),
    [UserRole.CompanyUser]: t('roleCompanyUser'),
    [UserRole.Driver]: t('roleDriver'),
  };
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === UserRole.SuperAdmin;
  const [users, setUsers] = useState<UserResponseDto[]>([]);
  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponseDto | null>(null);

  // Form State
  const [formData, setFormData] = useState<CreateUserRequestDto>({
    username: '',
    fullName: '',
    email: '',
    password: '',
    role: UserRole.CompanyAdmin, // Default to CompanyAdmin
    companyId: null,
  });

  const [isActiveToggle, setIsActiveToggle] = useState(true);
  const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('users-view-mode', 'card');

  // Filtering and Pagination State
  const [filterContext, setFilterContext] = useState<'Global' | 'Tenant' | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const itemsPerPage = 10;

  const fetchData = async () => {
    try {
      setLoading(true);

      if (isSuperAdmin) {
        if (!filterContext || (filterContext === 'Tenant' && !selectedTenantId)) {
          setUsers([]);
          setTotalCount(0);
          setTotalPages(1);
          setLoading(false);
          // Always load companies once so the dropdown populates
          if (companies.length === 0) {
             const companiesData = await getAllCompanies(1, 1000);
             const items = companiesData.items || companiesData.Items || [];
             setCompanies(items.filter((c: any) => c.isActive));
          }
          return;
        }
      }

      const usersData = await getAllUsers(currentPage, itemsPerPage, filterContext, selectedTenantId);
      
      let companiesDataList = companies;
      if (isSuperAdmin && companiesDataList.length === 0) {
        const companiesData = await getAllCompanies(1, 1000);
        companiesDataList = companiesData.items || companiesData.Items || [];
        setCompanies(companiesDataList.filter((c: any) => c.isActive));
      }

      setUsers(usersData.items);
      setTotalPages(usersData.totalPages);
      setTotalCount(usersData.totalCount);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentPage, filterContext, selectedTenantId]);

  const handleOpenModal = (user?: UserResponseDto) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        password: '', // Leave blank for update unless they type a new one
        role: user.role,
        companyId: user.companyId || null,
      });
      setIsActiveToggle(user.isActive);
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        fullName: '',
        email: '',
        password: '',
        role: UserRole.CompanyAdmin,
        companyId: companies.length > 0 ? companies[0].id : null,
      });
      setIsActiveToggle(true);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Determine the actual payload based on the role
    const isCompanyRole = formData.role === UserRole.CompanyAdmin || formData.role === UserRole.CompanyUser;
    const finalCompanyId = isCompanyRole ? formData.companyId : null;

    try {
      if (editingUser) {
        const updatePayload: UpdateUserRequestDto = {
          fullName: formData.fullName,
          email: formData.email,
          role: formData.role,
          companyId: finalCompanyId,
          isActive: isActiveToggle,
          newPassword: formData.password ? formData.password : undefined, // Only send if filled
        };
        await updateUser(editingUser.id, updatePayload);
      } else {
        const createPayload: CreateUserRequestDto = {
          ...formData,
          companyId: finalCompanyId,
        };
        await createUser(createPayload);
      }
      fetchData();
      handleCloseModal();
    } catch (error: any) {
      console.error('Failed to save user:', error);
      alert(error.response?.data?.Message || error.response?.data?.message || t('errorSavingUserUnique'));
    }
  };

  // Old filtering logic removed for server-side pagination

  const getCompanyName = (companyId?: number | null) => {
    if (!companyId) return t('naGlobal');
    const c = companies.find(comp => comp.id === companyId);
    return c ? c.name : t('idLabel', { id: companyId });
  };

  const isCompanyRoleSelected = formData.role === UserRole.CompanyAdmin || formData.role === UserRole.CompanyUser;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <UsersIcon className="me-2 text-indigo-600" /> {t('systemUsers')}
        </h1>
        <div className="flex items-center space-x-4">
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button onClick={() => setViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
              <List size={18} />
            </button>
            <button onClick={() => setViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'card' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
              <LayoutGrid size={18} />
            </button>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="bg-indigo-600 text-white px-3 md:px-4 py-2 rounded-lg flex items-center hover:bg-indigo-700 transition-colors shadow-sm whitespace-nowrap text-sm md:text-base"
          >
            <Plus size={20} className="me-2" /> {t('addNewUser')}
          </button>
        </div>
      </div>

      {isSuperAdmin && (
        <div className="flex flex-col space-y-4 md:space-y-0 md:flex-row md:items-center md:space-x-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-bold text-slate-700">{t('dataContext', 'Data Context')}</label>
            <select
              value={filterContext || ''}
              onChange={(e) => {
                setFilterContext(e.target.value as 'Global' | 'Tenant');
                setSelectedTenantId(null);
                setCurrentPage(1);
              }}
              className="px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 text-slate-700"
            >
              <option value="" disabled>{t('selectContext', 'Select Context')}</option>
              <option value="Global">{t('globalUsers', 'Global Users (Drivers & Admins)')}</option>
              <option value="Tenant">{t('tenantUsers', 'Tenant Users')}</option>
            </select>
          </div>

          {filterContext === 'Tenant' && (
            <div className="flex items-center space-x-2">
              <label className="text-sm font-bold text-slate-700">{t('tenant')}</label>
              <select
                value={selectedTenantId || ''}
                onChange={(e) => {
                  setSelectedTenantId(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 text-slate-700"
              >
                <option value="" disabled>{t('selectTenant', 'Select Tenant')}</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className={`overflow-x-auto ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('userTh')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('roleTh')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('tenantCompanyTh')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('statusTh')}</th>
                <th className="px-6 py-4 text-end text-xs font-bold text-slate-500 uppercase tracking-wider">{t('actionsTh')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">{t('loadingUsers')}</td>
                </tr>
              ) : isSuperAdmin && (!filterContext || (filterContext === 'Tenant' && !selectedTenantId)) ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500 font-medium">
                    {t('selectFilterToLoadUsers', 'Please select a data context to load users.')}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">{t('noUsersFound')}</td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-gray-900">{user.fullName}</div>
                      <div className="text-xs text-gray-500">@{user.username} | {user.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                        ${user.role === UserRole.SuperAdmin ? 'bg-red-100 text-red-800' : 
                          user.role === UserRole.Driver ? 'bg-blue-100 text-blue-800' : 
                          'bg-purple-100 text-purple-800'}`}>
                        {roleMap[user.role] || t('roleFallback', { role: user.role })}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {getCompanyName(user.companyId)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {user.isActive ? <CheckCircle size={14} className="text-green-500" /> : <XCircle size={14} className="text-red-500" />}
                        <span className={`text-xs font-bold uppercase ${user.isActive ? 'text-green-600' : 'text-red-600'}`}>
                          {user.isActive ? t('active') : t('disabled')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                      <button
                        onClick={() => handleOpenModal(user)}
                        className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 p-2 rounded-lg transition-colors inline-flex items-center"
                      >
                        <Edit2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
           {loading ? (
             <div className="col-span-full py-8 text-center text-slate-500">{t('loadingUsers')}</div>
           ) : isSuperAdmin && (!filterContext || (filterContext === 'Tenant' && !selectedTenantId)) ? (
             <div className="col-span-full py-8 text-center text-slate-500 font-medium">
               {t('selectFilterToLoadUsers', 'Please select a data context to load users.')}
             </div>
           ) : users.length === 0 ? (
             <div className="col-span-full py-8 text-center text-slate-500">{t('noUsersFound')}</div>
           ) : (
             users.map((user) => (
                <div key={`card-${user.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-gray-900">{user.fullName}</h3>
                      <span className="text-xs text-gray-500 block mt-0.5" dir="ltr">@{user.username}</span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`px-2.5 py-1 inline-flex text-[10px] leading-5 font-bold rounded-full 
                          ${user.role === UserRole.SuperAdmin ? 'bg-red-100 text-red-800' : 
                            user.role === UserRole.Driver ? 'bg-blue-100 text-blue-800' : 
                            'bg-purple-100 text-purple-800'}`}>
                          {roleMap[user.role] || t('roleFallback', { role: user.role })}
                      </span>
                      <div className="flex items-center space-x-1 mt-1">
                        {user.isActive ? <CheckCircle size={12} className="text-green-500" /> : <XCircle size={12} className="text-red-500" />}
                        <span className={`text-[10px] font-bold uppercase ${user.isActive ? 'text-green-600' : 'text-red-600'}`}>
                          {user.isActive ? t('active') : t('disabled')}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-4 mt-2">
                    <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('emailAddressLabel')}</span>
                    <span className="text-sm font-medium text-gray-700" dir="ltr">{user.email}</span>
                  </div>
                  
                  <div className="flex justify-between items-end mt-2 pt-4 border-t border-slate-100">
                    <div>
                      <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('tenantCompanyTh')}</span>
                      <span className="text-sm font-bold text-gray-900">{getCompanyName(user.companyId)}</span>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleOpenModal(user)}
                        className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 p-2 rounded-lg transition-colors inline-flex items-center"
                      >
                        <Edit2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
             ))
           )}
        </div>
        
        {/* Pagination Controls */}
        {!loading && (isSuperAdmin ? filterContext && (filterContext !== 'Tenant' || selectedTenantId) : true) && totalPages > 0 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-sm text-slate-700">
              {t('Page', 'Page')} <span className="font-semibold">{currentPage}</span> {t('of', 'of')} <span className="font-semibold">{totalPages}</span>
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-slate-300 rounded-md text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"

              >
                {t('previous')}
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-slate-300 rounded-md text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('next')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg my-8 overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 bg-slate-50 border-b border-slate-100">
              <h3 className="text-lg font-bold text-gray-900">
                {editingUser ? t('editSystemUser') : t('addNewSystemUser')}
              </h3>
              <button type="button" onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 transition-colors">
                <XCircle size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('usernameLabel')}</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingUser}
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all disabled:bg-gray-100 disabled:text-gray-500"
                    placeholder="e.g. jdoe"
                  />
                  {editingUser && <p className="text-xs text-gray-400 mt-1">{t('usernameCannotChange')}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fullNameLabel')}</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="e.g. John Doe"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('emailAddressLabel')}</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="john@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('passwordLabel')} {editingUser && <span className="text-xs font-normal text-gray-500">{t('leaveBlankPassword')}</span>}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="Enter secure password"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('systemRole')}</label>
                  <select
                    required
                    value={formData.role}
                    onChange={(e) => {
                      const newRole = e.target.value as UserRole;
                      setFormData({ 
                        ...formData, 
                        role: newRole,
                        // Clear company selection if switching to SuperAdmin or Driver
                        companyId: (newRole === UserRole.SuperAdmin || newRole === UserRole.Driver) ? null : formData.companyId
                      });
                    }}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                  >
                    {isSuperAdmin && <option value={UserRole.SuperAdmin}>{t('roleSuperAdmin')}</option>}
                    <option value={UserRole.CompanyAdmin}>{t('roleCompanyAdmin')}</option>
                    <option value={UserRole.CompanyUser}>{t('roleCompanyUser')}</option>
                    <option value={UserRole.Driver}>{t('roleDriver')}</option>
                  </select>
                </div>

                {isSuperAdmin && isCompanyRoleSelected && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('assignToTenant')}</label>
                    <select
                      required={isCompanyRoleSelected}
                      value={formData.companyId || ''}
                      onChange={(e) => setFormData({ ...formData, companyId: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    >
                      <option value="" disabled>{t('selectTenant')}</option>
                      {companies.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {editingUser && (
                <div className="pt-2">
                  <label className="flex items-center space-x-2 cursor-pointer w-max">
                    <input
                      type="checkbox"
                      checked={isActiveToggle}
                      onChange={(e) => setIsActiveToggle(e.target.checked)}
                      className="w-5 h-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-sm font-bold text-gray-700">{t('accountEnabled')}</span>
                  </label>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100">
                <button type="button" onClick={handleCloseModal} className="px-5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                  {t('cancel')}
                </button>
                <button type="submit" className="px-6 py-2 text-sm font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-sm">
                  {editingUser ? t('saveChanges') : t('createUserBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
