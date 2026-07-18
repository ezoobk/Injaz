import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getCompanyEmployees, createEmployee, updateEmployee, deleteEmployee } from '../api/employees';
import type { CompanyEmployee, CreateEmployeeDto, UpdateEmployeeDto } from '../types/employee';
import { useTranslation } from 'react-i18next';
import { Plus, Edit2, Trash2, X, Users, List, LayoutGrid } from 'lucide-react';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const Employees: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const companyId = user?.companyId;

  const [employees, setEmployees] = useState<CompanyEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<CompanyEmployee | null>(null);
  const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('employees-view-mode', 'card');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    employeeAddressUrl: '',
    startedAt: '',
    permitEndAt: '',
    isActive: true,
    permitActive: true,
  });

  const fetchEmployees = async () => {
    if (!companyId) return;
    try {
      setLoading(true);
      const data = await getCompanyEmployees(companyId);
      setEmployees(data);
    } catch (error) {
      console.error('Failed to fetch employees', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [companyId]);

  const handleOpenModal = (employee?: CompanyEmployee) => {
    if (employee) {
      setEditingEmployee(employee);
      setFormData({
        firstName: employee.firstName,
        lastName: employee.lastName,
        phoneNumber: employee.phoneNumber,
        employeeAddressUrl: employee.employeeAddressUrl || '',
        startedAt: employee.startedAt ? new Date(employee.startedAt).toISOString().split('T')[0] : '',
        permitEndAt: employee.permitEndAt ? new Date(employee.permitEndAt).toISOString().split('T')[0] : '',
        isActive: employee.isActive,
        permitActive: employee.permitActive,
      });
    } else {
      setEditingEmployee(null);
      setFormData({
        firstName: '',
        lastName: '',
        phoneNumber: '',
        employeeAddressUrl: '',
        startedAt: new Date().toISOString().split('T')[0],
        permitEndAt: '',
        isActive: true,
        permitActive: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingEmployee(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    try {
      const payload: CreateEmployeeDto | UpdateEmployeeDto = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phoneNumber: formData.phoneNumber,
        employeeAddressUrl: formData.employeeAddressUrl || undefined,
        startedAt: new Date(formData.startedAt).toISOString(),
        permitEndAt: new Date(formData.permitEndAt).toISOString(),
        isActive: formData.isActive,
        permitActive: formData.permitActive,
      };

      if (editingEmployee) {
        await updateEmployee(companyId, editingEmployee.id, payload as UpdateEmployeeDto);
      } else {
        await createEmployee(companyId, payload as CreateEmployeeDto);
      }
      handleCloseModal();
      fetchEmployees();
    } catch (error: any) {
      console.error('Failed to save employee', error);
      alert(error.response?.data?.Message || error.response?.data?.message || 'Failed to save employee. Check console.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!companyId || !window.confirm('Are you sure you want to delete this employee?')) return;
    try {
      await deleteEmployee(companyId, id);
      fetchEmployees();
    } catch (error) {
      console.error('Failed to delete employee', error);
      alert('Failed to delete employee.');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('employees')}</h1>
          <p className="text-gray-600 mt-1">{t('manageCleaningCrew')}</p>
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
            <Plus size={20} className="me-2" /> {t('addNewEmployee')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10">{t('loadingEmployees')}</div>
      ) : employees.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">{t('noEmployeesFound')}</h3>
          <p className="text-gray-500 mt-1">{t('createEmployeeProfile')}</p>
        </div>
      ) : (
        <>
          <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
            <table className="min-w-full divide-y divide-gray-200 text-start">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('employee')}</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('phone')}</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('status')}</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{t('permit')}</th>
                <th className="px-6 py-3 text-end text-xs font-medium text-gray-500 uppercase tracking-wider">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{emp.firstName} {emp.lastName}</div>
                    <div className="text-xs text-gray-500">{emp.employeeCode}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.phoneNumber}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${emp.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {emp.isActive ? t('active') : t('inactive')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${emp.permitActive ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                      {emp.permitActive ? t('valid') : t('expired')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                    <button onClick={() => handleOpenModal(emp)} className="text-blue-600 hover:text-blue-900 me-4">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(emp.id)} className="text-red-600 hover:text-red-900">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
           {employees.map((emp) => (
              <div key={`card-${emp.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-purple-300 hover:shadow-md transition-all bg-white">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-bold text-gray-900">{emp.firstName} {emp.lastName}</h3>
                    <span className="text-xs text-gray-500 block mt-0.5 font-mono" dir="ltr">{emp.employeeCode}</span>
                  </div>
                  <span className={`px-2 py-1 inline-flex text-[10px] leading-5 font-bold rounded-full ${emp.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {emp.isActive ? t('active') : t('inactive')}
                  </span>
                </div>
                
                <div className="mb-4 mt-2">
                  <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('phone')}</span>
                  <span className="text-sm font-medium text-gray-700" dir="ltr">{emp.phoneNumber}</span>
                </div>
                
                <div className="flex justify-between items-end mt-2 pt-4 border-t border-slate-100">
                  <div>
                    <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('permit')}</span>
                    <span className={`px-2 py-1 inline-flex text-[10px] leading-5 font-bold rounded-full ${emp.permitActive ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                      {emp.permitActive ? t('valid') : t('expired')}
                    </span>
                  </div>
                  <div className="flex space-x-2">
                    <button onClick={() => handleOpenModal(emp)} className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(emp.id)} className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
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
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">{editingEmployee ? t('editEmployee') : t('addNewEmployee')}</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('firstName')}</label>
                  <input type="text" required value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('lastName')}</label>
                  <input type="text" required value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('phoneNumber')}</label>
                <input type="text" required value={formData.phoneNumber} onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('addressUrl')}</label>
                <input type="url" value={formData.employeeAddressUrl} onChange={(e) => setFormData({ ...formData, employeeAddressUrl: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('startedAt')}</label>
                  <input type="date" required value={formData.startedAt} onChange={(e) => setFormData({ ...formData, startedAt: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('permitEndAt')}</label>
                  <input type="date" required value={formData.permitEndAt} onChange={(e) => setFormData({ ...formData, permitEndAt: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                </div>
              </div>

              <div className="flex items-center space-x-6 mt-4">
                <label className="flex items-center">
                  <input type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded" />
                  <span className="ms-2 text-sm text-gray-900">{t('isActive')}</span>
                </label>
                <label className="flex items-center">
                  <input type="checkbox" checked={formData.permitActive} onChange={(e) => setFormData({ ...formData, permitActive: e.target.checked })} className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded" />
                  <span className="ms-2 text-sm text-gray-900">{t('isPermitActive')}</span>
                </label>
              </div>

              <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100 mt-6">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none">
                  {t('cancel')}
                </button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-purple-600 border border-transparent rounded-md hover:bg-purple-700 focus:outline-none">
                  {editingEmployee ? t('saveChanges') : t('createEmployeeBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;
