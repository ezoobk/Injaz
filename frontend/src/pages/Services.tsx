import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getCompanyServices, createService, updateService, deleteService } from '../api/services';
import { PriceType } from '../types/service';
import type { CompanyService, CreateServiceDto, UpdateServiceDto } from '../types/service';
import { Plus, Edit2, Trash2, X, Wrench, List, LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const Services: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const companyId = user?.companyId;

  const [services, setServices] = useState<CompanyService[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<CompanyService | null>(null);
  const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('services-view-mode', 'card');

  const [formData, setFormData] = useState({
    serviceName: '',
    description: '',
    priceType: 0,
    price: 0,
    isActive: true,
  });

  const fetchServices = async () => {
    if (!companyId) return;
    try {
      setLoading(true);
      const data = await getCompanyServices(companyId);
      setServices(data);
    } catch (error) {
      console.error('Failed to fetch services', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [companyId]);

  const handleOpenModal = (service?: CompanyService) => {
    if (service) {
      setEditingService(service);
      setFormData({
        serviceName: service.serviceName,
        description: service.description,
        priceType: service.priceType as PriceType,
        price: service.price,
        isActive: service.isActive,
      });
    } else {
      setEditingService(null);
      setFormData({
        serviceName: '',
        description: '',
        priceType: 0,
        price: 0,
        isActive: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingService(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    try {
      if (editingService) {
        const payload: UpdateServiceDto = { ...formData, priceType: formData.priceType as PriceType };
        await updateService(companyId, editingService.id, payload);
      } else {
        const payload: CreateServiceDto = {
          serviceName: formData.serviceName,
          description: formData.description,
          priceType: formData.priceType as PriceType,
          price: formData.price,
        };
        await createService(companyId, payload);
      }
      handleCloseModal();
      fetchServices();
    } catch (error) {
      console.error('Failed to save service', error);
      alert(t('failedToSaveServiceAlert'));
    }
  };

  const handleDelete = async (id: number) => {
    if (!companyId || !window.confirm(t('confirmDeleteServicePrompt'))) return;
    try {
      await deleteService(companyId, id);
      fetchServices();
    } catch (error) {
      console.error('Failed to delete service', error);
      alert(t('failedToDeleteService'));
    }
  };

  const getPriceTypeLabel = (type: any) => {
    switch (type) {
      case 0: return t('fixed');
      case 1: return t('hourly');
      case 2: return t('perSqm');
      case 3: return t('perRoom');
      default: return t('unknown');
    }
  };

  if (user?.role?.toString().replace(/\s+/g, '').toLowerCase() !== 'companyadmin') {
    return <div className="text-center py-10 text-red-500 font-bold">{t('onlyAdminsManageServices')}</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('servicesManagement')}</h1>
          <p className="text-gray-600 mt-1">{t('manageServicesCatalog')}</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button onClick={() => setViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:text-slate-700'}`}>
              <List size={18} />
            </button>
            <button onClick={() => setViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'card' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:text-slate-700'}`}>
              <LayoutGrid size={18} />
            </button>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center shadow hover:bg-purple-700 transition-colors"
          >
            <Plus size={20} className="me-2" /> {t('addNewService')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10">{t('loadingServices')}</div>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
          <Wrench size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">{t('noServicesFoundH3')}</h3>
          <p className="text-gray-500 mt-1">{t('getStartedCreateService')}</p>
        </div>
      ) : (
        <>
          <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
            <table className="min-w-full divide-y divide-gray-200 text-start">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('serviceName')}</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('description')}</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('pricing')}</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('status')}</th>
                <th className="px-6 py-3 text-end text-xs font-medium text-gray-500 uppercase tracking-wider">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {services.map((svc) => (
                <tr key={svc.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{svc.serviceName}</td>
                  <td className="px-6 py-4 text-gray-500 max-w-xs truncate" title={svc.description}>{svc.description}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-semibold text-gray-900">${svc.price.toFixed(2)}</span>
                    <span className="text-gray-500 text-sm ms-1">/ {getPriceTypeLabel(svc.priceType)}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${svc.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {svc.isActive ? t('active') : t('inactive')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                    <button onClick={() => handleOpenModal(svc)} className="text-blue-600 hover:text-blue-900 me-4">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(svc.id)} className="text-red-600 hover:text-red-900">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
             {services.map((svc) => (
                <div key={`card-${svc.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-purple-300 hover:shadow-md transition-all bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-gray-900">{svc.serviceName}</h3>
                    <span className={`px-2 py-1 inline-flex text-[10px] leading-5 font-bold rounded-full ${svc.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {svc.isActive ? t('active') : t('inactive')}
                    </span>
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-sm text-gray-500 line-clamp-2" title={svc.description}>{svc.description}</p>
                  </div>
                  
                  <div className="flex justify-between items-end mt-2 pt-4 border-t border-slate-100">
                    <div>
                      <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('pricing')}</span>
                      <div className="whitespace-nowrap">
                        <span className="font-bold text-gray-900 text-lg">${svc.price.toFixed(2)}</span>
                        <span className="text-gray-500 text-sm ms-1">/ {getPriceTypeLabel(svc.priceType)}</span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button onClick={() => handleOpenModal(svc)} className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDelete(svc.id)} className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
             ))}
          </div>
        </>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">{editingService ? t('editService') : t('addNewService')}</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 text-start">{t('serviceName')}</label>
                <input
                  type="text"
                  required
                  value={formData.serviceName}
                  onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 text-start">{t('description')}</label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 text-start">{t('price')}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 text-start">{t('pricingType')}</label>
                  <select
                    value={formData.priceType}
                    onChange={(e) => setFormData({ ...formData, priceType: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500 bg-white"
                  >
                    <option value={0}>{t('fixed')}</option>
                    <option value={1}>{t('hourly')}</option>
                    <option value={2}>{t('perSqm')}</option>
                    <option value={3}>{t('perRoom')}</option>
                  </select>
                </div>
              </div>

              {editingService && (
                <div className="flex items-center mt-4">
                  <input
                    id="isActive"
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isActive" className="ms-2 block text-sm text-gray-900">
                    {t('activeVisibleToCustomers')}
                  </label>
                </div>
              )}

              <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100 mt-6">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-purple-600 border border-transparent rounded-md hover:bg-purple-700 focus:outline-none"
                >
                  {editingService ? t('saveChanges') : t('createServiceBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Services;
