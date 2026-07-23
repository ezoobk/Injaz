import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAllDrivers, createDriver, updateDriver, deleteDriver } from '../api/drivers';
import { getAllUsers, type UserResponseDto } from '../api/users';
import type { DriverDto, CreateDriverDto, UpdateDriverDto } from '../types/driver';
import { UserRole } from '../types/auth';
import { useTranslation } from 'react-i18next';
import { Plus, Edit2, Trash2, X, Car, List, LayoutGrid } from 'lucide-react';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const Drivers: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [drivers, setDrivers] = useState<any[]>([]);
  const [driverUsers, setDriverUsers] = useState<UserResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination & Search State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const itemsPerPage = 10;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<DriverDto | null>(null);
  const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('drivers-view-mode', 'card');

  const [formData, setFormData] = useState({
    userId: 0,
    carPlate: '',
    carType: '',
    numberOfPassengers: 4,
    startedAt: '',
    isActive: true,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch 100 users temporarily to ensure assigning drivers doesn't break, until users lookup is made
      const [driversData, usersData] = await Promise.all([
        getAllDrivers(currentPage, itemsPerPage, searchTerm),
        getAllUsers(1, 1000)
      ]);
      setDrivers((driversData as any).items || (driversData as any).Items || []);
      setTotalPages((driversData as any).totalPages || 1);
      
      const fetchedUsers = (usersData as any).items || (usersData as any).Items || usersData || [];
      if (Array.isArray(fetchedUsers)) {
        setDriverUsers(fetchedUsers.filter((u: any) => u.role === UserRole.Driver));
      } else {
        setDriverUsers([]);
      }
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentPage, searchTerm]);

  const handleOpenModal = (driver?: DriverDto) => {
    if (driver) {
      setEditingDriver(driver);
      setFormData({
        userId: driver.userId,
        carPlate: driver.carPlate,
        carType: driver.carType,
        numberOfPassengers: driver.numberOfPassengers,
        startedAt: new Date(driver.startedAt).toISOString().split('T')[0],
        isActive: driver.isActive,
      });
    } else {
      setEditingDriver(null);
      setFormData({
        userId: driverUsers.length > 0 ? driverUsers[0].id : 0,
        carPlate: '',
        carType: '',
        numberOfPassengers: 4,
        startedAt: new Date().toISOString().split('T')[0],
        isActive: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingDriver(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingDriver) {
        const payload: UpdateDriverDto = {
          carPlate: formData.carPlate,
          carType: formData.carType,
          numberOfPassengers: formData.numberOfPassengers,
          isActive: formData.isActive,
        };
        await updateDriver(editingDriver.id, payload);
      } else {
        if (!formData.userId) {
          alert('Please select a valid User for the Driver');
          return;
        }
        const payload: CreateDriverDto = {
          userId: formData.userId,
          carPlate: formData.carPlate,
          carType: formData.carType,
          numberOfPassengers: formData.numberOfPassengers,
          startedAt: new Date(formData.startedAt).toISOString(),
          isActive: formData.isActive,
        };
        await createDriver(payload);
      }
      handleCloseModal();
      fetchData();
    } catch (error) {
      console.error('Failed to save driver', error);
      alert('Failed to save driver. Check console.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this driver?')) return;
    try {
      await deleteDriver(id);
      fetchData();
    } catch (error) {
      console.error('Failed to delete driver', error);
      alert('Failed to delete driver.');
    }
  };

  const getUserName = (userId: number) => {
    const u = driverUsers.find(du => du.id === userId);
    return u ? u.fullName : `User ID: ${userId}`;
  };

  return (
    <div>
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('fleetDrivers')}</h1>
          <p className="text-gray-600 mt-1">{t('manageGlobalDrivers')}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full lg:w-auto">
          <div className="flex items-center w-full gap-2">
            <input 
              type="text" 
              placeholder={t('searchDrivers', 'Search drivers...')} 
              value={searchInput} 
              onChange={(e) => setSearchInput(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 min-w-0"
            />
            <button 
              onClick={() => { setSearchTerm(searchInput); setCurrentPage(1); }} 
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-bold border border-gray-200 hover:bg-gray-200 transition-colors whitespace-nowrap shrink-0"
            >
              {t('search', 'Search')}
            </button>
          </div>
          <div className="flex items-center gap-4 justify-between sm:justify-start w-full sm:w-auto">
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 shrink-0">
              <button onClick={() => setViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                <List size={18} />
              </button>
              <button onClick={() => setViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'card' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                <LayoutGrid size={18} />
              </button>
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="bg-indigo-600 text-white px-3 md:px-4 py-2 rounded-lg flex items-center shadow hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 text-sm md:text-base"
            >
              <Plus size={20} className="me-1 md:me-2" /> {t('addNewDriver')}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10">{t('loadingDrivers')}</div>
      ) : drivers.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
          <Car size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">{t('noDriversFound')}</h3>
          <p className="text-gray-500 mt-1">{t('createDriverProfile')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className={`overflow-x-auto ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
            <table className="min-w-full divide-y divide-gray-200 text-start">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">{t('driver')}</th>
                <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">{t('vehicle')}</th>
                <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">{t('capacity')}</th>
                <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">{t('status')}</th>
                <th className="px-6 py-3 text-end text-xs font-medium text-gray-500 uppercase tracking-wider">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {drivers.map((driver) => (
                <tr key={driver.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-start">
                    <div className="font-medium text-gray-900">{getUserName(driver.userId)}</div>
                    <div className="text-xs text-gray-500">{driver.driverCode}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-start">
                    <div className="text-sm text-gray-900">{driver.carType}</div>
                    <div className="text-sm font-mono text-gray-500">{driver.carPlate}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-start text-sm text-gray-500">{driver.numberOfPassengers} {t('pax')}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-start">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${driver.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {driver.isActive ? t('active') : t('inactive')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                    <button onClick={() => handleOpenModal(driver)} className="text-blue-600 hover:text-blue-900 me-4">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(driver.id)} className="text-red-600 hover:text-red-900">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
            {drivers.map((driver) => (
               <div key={`card-${driver.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                 <div className="flex justify-between items-start mb-2">
                   <div>
                     <h3 className="font-bold text-gray-900">{getUserName(driver.userId)}</h3>
                     <span className="text-xs text-gray-500 block mt-0.5" dir="ltr">{driver.driverCode}</span>
                   </div>
                   <span className={`px-2 py-1 inline-flex text-[10px] leading-5 font-bold uppercase rounded-full ${driver.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                     {driver.isActive ? t('active') : t('inactive')}
                   </span>
                 </div>
                 
                 <div className="mb-4 mt-2 grid grid-cols-2 gap-2 bg-slate-50 p-2 rounded border border-slate-100">
                   <div>
                     <span className="block text-[10px] font-bold text-slate-500 uppercase">{t('vehicle')}</span>
                     <span className="text-sm font-medium text-gray-900">{driver.carType}</span>
                   </div>
                   <div>
                     <span className="block text-[10px] font-bold text-slate-500 uppercase">{t('carPlate')}</span>
                     <span className="text-sm font-mono text-gray-700" dir="ltr">{driver.carPlate}</span>
                   </div>
                   <div className="col-span-2">
                     <span className="block text-[10px] font-bold text-slate-500 uppercase">{t('capacity')}</span>
                     <span className="text-sm font-medium text-gray-700">{driver.numberOfPassengers} {t('pax')}</span>
                   </div>
                 </div>
                 
                 <div className="flex justify-end items-center mt-2 pt-4 border-t border-slate-100 space-x-2">
                   <button onClick={() => handleOpenModal(driver)} className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 p-2 rounded-lg transition-colors inline-flex items-center">
                     <Edit2 size={16} />
                   </button>
                   <button onClick={() => handleDelete(driver.id)} className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors inline-flex items-center">
                     <Trash2 size={16} />
                   </button>
                 </div>
               </div>
            ))}
          </div>
          
          {totalPages > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-between items-center">
              <span className="text-sm text-gray-700">
                {t('Page')} <span className="font-semibold">{currentPage}</span> {t('of')} <span className="font-semibold">{totalPages}</span>
              </span>
              <div className="flex space-x-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {t('previous', 'Previous')}
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {t('next', 'Next')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">{editingDriver ? t('editDriver') : t('addNewDriver')}</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              {!editingDriver && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('userAccountDriverRole')}</label>
                  <select 
                    required 
                    value={formData.userId} 
                    onChange={e => setFormData({...formData, userId: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value={0} disabled>{t('selectUser')}</option>
                    {driverUsers.map(u => (
                      <option key={u.id} value={u.id}>{u.fullName} ({u.username})</option>
                    ))}
                  </select>
                  {driverUsers.length === 0 && <p className="text-xs text-red-500 mt-1">{t('noDriverUsersExist')}</p>}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('carPlate')}</label>
                  <input type="text" required value={formData.carPlate} onChange={(e) => setFormData({ ...formData, carPlate: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('carType')}</label>
                  <input type="text" required value={formData.carType} onChange={(e) => setFormData({ ...formData, carType: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('numberOfPassengers')}</label>
                  <input type="number" min="1" required value={formData.numberOfPassengers} onChange={(e) => setFormData({ ...formData, numberOfPassengers: parseInt(e.target.value) })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500" />
                </div>
                {!editingDriver && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('startedAt')}</label>
                    <input type="date" required value={formData.startedAt} onChange={(e) => setFormData({ ...formData, startedAt: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500" />
                  </div>
                )}
              </div>

              <div className="flex items-center mt-4">
                <label className="flex items-center">
                  <input type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded" />
                  <span className="ms-2 text-sm text-gray-900">{t('isActiveDriver')}</span>
                </label>
              </div>

              <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100 mt-6">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none">
                  {t('cancel')}
                </button>
                <button type="submit" disabled={!editingDriver && formData.userId === 0} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700 focus:outline-none disabled:opacity-50">
                  {editingDriver ? t('saveChanges') : t('createDriverBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Drivers;
