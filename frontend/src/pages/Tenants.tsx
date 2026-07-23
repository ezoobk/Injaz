import React, { useState, useEffect } from 'react';
import { Building2, Plus, Edit2, CheckCircle, XCircle, Copy, List, LayoutGrid } from 'lucide-react';
import { getAllCompanies, createCompany, updateCompany, type CompanyDto, type CreateCompanyDto, type UpdateCompanyDto } from '../api/companies';
import SlideOver from '../components/SlideOver';
import { useTranslation } from 'react-i18next';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const Tenants: React.FC = () => {
  const { t } = useTranslation();
  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyDto | null>(null);
  const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('tenants-view-mode', 'card');

  // Pagination & Filters
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [subscriptionFilter, setSubscriptionFilter] = useState('All');

  // Form State
  const [formData, setFormData] = useState<CreateCompanyDto>({
    name: '',
    tenantSlug: '',
    allowedUsers: 1,
    allowedEmployees: 5,
    subscriptionStartAt: new Date().toISOString().split('T')[0],
    subscriptionEndAt: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    isActive: true,
    isSubscriptionActive: true,
    commissionType: 1,
    commissionValue: 0,
  });

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const isActive = statusFilter === 'All' ? null : statusFilter === 'Active' ? true : false;
      const isSubscribed = subscriptionFilter === 'All' ? null : subscriptionFilter === 'Subscribed' ? true : false;
      
      const data = await getAllCompanies(currentPage, 10, searchTerm, isActive, isSubscribed);
      setCompanies(data.items || data.Items || []);
      setTotalPages(data.totalPages || data.TotalPages || 1);
    } catch (error) {
      console.error('Failed to fetch companies:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, [currentPage, statusFilter, subscriptionFilter]);
  
  // Custom fetch wrapper for search button
  const handleSearch = () => {
    setCurrentPage(1);
    fetchCompanies();
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setSubscriptionFilter('All');
    setCurrentPage(1);
  };

  const handleOpenModal = (company?: CompanyDto) => {
    if (company) {
      setEditingCompany(company);
      setFormData({
        name: company.name,
        tenantSlug: company.tenantSlug,
        allowedUsers: company.allowedUsers,
        allowedEmployees: company.allowedEmployees,
        subscriptionStartAt: new Date(company.subscriptionStartAt).toISOString().split('T')[0],
        subscriptionEndAt: new Date(company.subscriptionEndAt).toISOString().split('T')[0],
        isActive: company.isActive,
        isSubscriptionActive: company.isSubscriptionActive,
        commissionType: company.commissionType || 1,
        commissionValue: company.commissionValue || 0,
      });
    } else {
      setEditingCompany(null);
      setFormData({
        name: '',
        tenantSlug: '',
        allowedUsers: 1,
        allowedEmployees: 5,
        subscriptionStartAt: new Date().toISOString().split('T')[0],
        subscriptionEndAt: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
        isActive: true,
        isSubscriptionActive: true,
        commissionType: 1,
        commissionValue: 0,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCompany(null);
  };

  const handleSubmit = async () => {
    // Validate required fields
    if (!formData.name || !formData.tenantSlug) {
      alert(t('fillRequiredFields'));
      return;
    }
    
    try {
      if (editingCompany) {
        await updateCompany(editingCompany.id, formData as UpdateCompanyDto);
      } else {
        await createCompany(formData);
      }
      fetchCompanies();
      handleCloseModal();
    } catch (error) {
      console.error('Failed to save company:', error);
      alert(t('errorSavingTenantUniqueSlug'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Building2 className="me-2 text-indigo-600" /> {t('tenantManagement')}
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
            <Plus size={20} className="me-2" /> {t('addNewTenant')}
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{t('search')}</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder={t('searchTenants', 'Search by name or slug...')}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{t('status')}</label>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
          >
            <option value="All">{t('all')}</option>
            <option value="Active">{t('active')}</option>
            <option value="Inactive">{t('inactive')}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{t('subscription')}</label>
          <select
            value={subscriptionFilter}
            onChange={(e) => { setSubscriptionFilter(e.target.value); setCurrentPage(1); }}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
          >
            <option value="All">{t('all')}</option>
            <option value="Subscribed">{t('subscribed')}</option>
            <option value="Expired">{t('expired')}</option>
          </select>
        </div>
        <div className="flex space-x-2 space-x-reverse">
          <button
            onClick={handleSearch}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-indigo-700 transition-colors"
          >
            {t('search')}
          </button>
          <button
            onClick={handleClearFilters}
            className="bg-slate-100 text-slate-600 px-4 py-2 rounded-lg font-bold hover:bg-slate-200 transition-colors"
          >
            {t('clearFilters', 'Clear')}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className={`overflow-x-auto ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('tenantName')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('urlSlug')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('subscriptionEnd')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('status')}</th>
                <th className="px-6 py-4 text-end text-xs font-bold text-slate-500 uppercase tracking-wider">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">{t('loadingTenants')}</td>
                </tr>
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">{t('noTenantsFound')}</td>
                </tr>
              ) : (
                companies.map((company) => (
                  <tr key={company.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-gray-900">{company.name}</div>
                      <div className="text-xs text-gray-500">{t('usersLabel')}: {company.allowedUsers} | {t('crewLabel')}: {company.allowedEmployees}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <span className="px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-800 font-mono">
                          /book/{company.tenantSlug}
                        </span>
                        <button
                          onClick={() => {
                            const url = `${window.location.origin}/book/${company.tenantSlug}`;
                            navigator.clipboard.writeText(url);
                            alert(t('linkCopied', 'Booking link copied to clipboard!'));
                          }}
                          className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-1.5 rounded transition-all"
                          title="Copy Public Link"
                        >
                          <Copy size={16} />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {new Date(company.subscriptionEndAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap space-y-1">
                      <div className="flex items-center space-x-2">
                        {company.isActive ? <CheckCircle size={14} className="text-green-500" /> : <XCircle size={14} className="text-red-500" />}
                        <span className={`text-xs font-bold uppercase ${company.isActive ? 'text-green-600' : 'text-red-600'}`}>
                          {company.isActive ? t('active') : t('inactive')}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {company.isSubscriptionActive ? <CheckCircle size={14} className="text-indigo-500" /> : <XCircle size={14} className="text-gray-400" />}
                        <span className={`text-xs font-bold uppercase ${company.isSubscriptionActive ? 'text-indigo-600' : 'text-gray-500'}`}>
                          {company.isSubscriptionActive ? t('subscribed') : t('expired')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                      <button
                        onClick={() => handleOpenModal(company)}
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
             <div className="col-span-full py-8 text-center text-slate-500">{t('loadingTenants')}</div>
           ) : companies.length === 0 ? (
             <div className="col-span-full py-8 text-center text-slate-500">{t('noTenantsFound')}</div>
           ) : (
             companies.map((company) => (
                <div key={`card-${company.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-gray-900">{company.name}</h3>
                      <div className="text-xs text-gray-500 mt-1">{t('usersLabel')}: {company.allowedUsers} | {t('crewLabel')}: {company.allowedEmployees}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center space-x-1">
                        {company.isActive ? <CheckCircle size={12} className="text-green-500" /> : <XCircle size={12} className="text-red-500" />}
                        <span className={`text-[10px] font-bold uppercase ${company.isActive ? 'text-green-600' : 'text-red-600'}`}>
                          {company.isActive ? t('active') : t('inactive')}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 mt-1">
                        {company.isSubscriptionActive ? <CheckCircle size={12} className="text-indigo-500" /> : <XCircle size={12} className="text-gray-400" />}
                        <span className={`text-[10px] font-bold uppercase ${company.isSubscriptionActive ? 'text-indigo-600' : 'text-gray-500'}`}>
                          {company.isSubscriptionActive ? t('subscribed') : t('expired')}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-4 mt-2">
                    <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('urlSlug')}</span>
                    <div className="flex items-center justify-between bg-slate-50 p-2 rounded border border-slate-100">
                      <span className="text-xs font-mono text-slate-800" dir="ltr">/book/{company.tenantSlug}</span>
                      <button
                        onClick={() => {
                          const url = `${window.location.origin}/book/${company.tenantSlug}`;
                          navigator.clipboard.writeText(url);
                          alert(t('linkCopied', 'Booking link copied to clipboard!'));
                        }}
                        className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-1.5 rounded transition-all"
                        title="Copy Public Link"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-end mt-2 pt-4 border-t border-slate-100">
                    <div>
                      <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('subscriptionEnd')}</span>
                      <span className="text-sm font-bold text-gray-900" dir="ltr">
                        {new Date(company.subscriptionEndAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleOpenModal(company)}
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
        
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {t('previous')}
          </button>
          <span className="text-sm font-medium text-slate-600">
            {t('page')} {currentPage} {t('of')} {totalPages}
          </span>
          <button
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {t('next')}
          </button>
        </div>
      </div>

      {/* Tenant SlideOver */}
      <SlideOver
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingCompany ? t('editTenant') : t('addNewTenant')}
        footer={
          <div className="flex justify-end space-x-3 w-full">
            <button 
              onClick={handleCloseModal} 
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {t('cancel')}
            </button>
            <button 
              onClick={handleSubmit}
              className="px-6 py-2 text-sm font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
            >
              {editingCompany ? t('saveChanges') : t('createTenantBtn')}
            </button>
          </div>
        }
      >
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('companyName')} <span className="text-red-500">*</span></label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                placeholder="e.g. Shine Cleaners"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                {t('tenantSlug')} <span className="text-red-500">*</span> <span className="text-xs text-indigo-500 font-normal ms-2">{t('noSpacesOrSpecialChars')}</span>
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2 bg-slate-100 border border-e-0 border-slate-300 rounded-s-lg text-slate-500 text-sm font-mono">/book/</span>
                <input
                  type="text"
                  required
                  pattern="^[a-zA-Z0-9\-]+$"
                  title="Only letters, numbers, and hyphens are allowed."
                  value={formData.tenantSlug}
                  onChange={(e) => setFormData({ ...formData, tenantSlug: e.target.value.toLowerCase().replace(/[^a-z0-9\-]/g, '') })}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono"
                  placeholder="e.g. shine"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
            <h4 className="text-xs uppercase font-bold text-slate-500 mb-4 tracking-wider">{t('quotasSubscriptions')}</h4>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('allowedUsers')}</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.allowedUsers}
                  onChange={(e) => setFormData({ ...formData, allowedUsers: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('allowedCrew')}</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.allowedEmployees}
                  onChange={(e) => setFormData({ ...formData, allowedEmployees: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('subscriptionStart')}</label>
                <input
                  type="date"
                  required
                  value={formData.subscriptionStartAt}
                  onChange={(e) => setFormData({ ...formData, subscriptionStartAt: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('subscriptionEnd')}</label>
                <input
                  type="date"
                  required
                  value={formData.subscriptionEndAt}
                  onChange={(e) => setFormData({ ...formData, subscriptionEndAt: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            <div className="flex space-x-6 pt-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-5 h-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-sm font-bold text-gray-700">{t('accountActive')}</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isSubscriptionActive}
                  onChange={(e) => setFormData({ ...formData, isSubscriptionActive: e.target.checked })}
                  className="w-5 h-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-sm font-bold text-gray-700">{t('subscriptionActive')}</span>
              </label>
            </div>
          </div>

          <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100">
            <h4 className="text-xs uppercase font-bold text-indigo-600 mb-4 tracking-wider flex items-center">
              {t('billingFinancialRules')}
            </h4>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('commissionType')}</label>
                <select
                  value={formData.commissionType}
                  onChange={(e) => setFormData({ ...formData, commissionType: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 bg-white border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium text-gray-900 shadow-sm"
                >
                  <option value={1}>{t('none')}</option>
                  <option value={2}>{t('fixedAmount')}</option>
                  <option value={3}>{t('percentage')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('commissionValue')}</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.commissionValue}
                  onChange={(e) => setFormData({ ...formData, commissionValue: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 bg-white border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-gray-900 shadow-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </SlideOver>
    </div>
  );
};

export default Tenants;
