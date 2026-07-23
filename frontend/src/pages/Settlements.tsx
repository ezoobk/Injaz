import React, { useState, useEffect, useMemo, useRef } from 'react';
import { FileText, Users, Building2, CheckSquare, Square, DollarSign, X, History, Search, Printer, Undo2, ChevronLeft, ChevronRight, List, LayoutGrid } from 'lucide-react';
import { getDriverBalances, getTenantBalances, getUnsettledForDriver, getUnsettledForTenant, settleDriverRecords, settleTenantRecords, getSettledLogs, retractSettlement, type UnsettledFinancialRecord, type DriverBalance, type TenantBalance } from '../api/settlements';
import { getAllCompanies, type CompanyDto } from '../api/companies';
import { getActiveDriversLookup } from '../api/drivers';
import type { DriverDto } from '../types/driver';
import SlideOver from '../components/SlideOver';
import { useTranslation } from 'react-i18next';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';
import { useReactToPrint } from 'react-to-print';
import SettlementReceiptDocument from '../components/SettlementReceiptDocument';

type ActiveTab = 'drivers' | 'tenants' | 'logs';

const Settlements: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ActiveTab>('drivers');
  const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('settlements-view-mode', 'card');
  
  // High-level balances
  const [driverBalances, setDriverBalances] = useState<DriverBalance[]>([]);
  const [tenantBalances, setTenantBalances] = useState<TenantBalance[]>([]);
  
  // Lookups
  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [drivers, setDrivers] = useState<DriverDto[]>([]);
  const [loading, setLoading] = useState(true);

  // SlideOver State
  const [selectedEntity, setSelectedEntity] = useState<{ type: 'driver' | 'tenant', id: number, name: string } | null>(null);
  const [unsettledRecords, setUnsettledRecords] = useState<UnsettledFinancialRecord[]>([]);
  const [selectedRecordIds, setSelectedRecordIds] = useState<Set<number>>(new Set());
  const [slideOverLoading, setSlideOverLoading] = useState(false);

  // Printing State and Refs
  const receiptRef = useRef<HTMLDivElement>(null);
  const [receiptData, setReceiptData] = useState<any>(null);
  const handlePrint = useReactToPrint({ 
    contentRef: receiptRef,
    documentTitle: receiptData 
      ? `${receiptData.items?.[0]?.orderCode || 'Batch'}_${receiptData.receiptNumber.includes('DRIVER') ? 'Driver' : receiptData.receiptNumber.includes('TENANT') ? 'Tenant' : 'Settlement'}`
      : 'Settlement_Receipt'
  });

  // Logs State
  const [logs, setLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs(currentPage, searchTerm, startDate, endDate);
    }
  }, [activeTab, currentPage, startDate, endDate]);

  useEffect(() => {
    if (receiptData) {
      const timer = setTimeout(() => {
        handlePrint();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [receiptData]);

  const loadLogs = async (page = 1, search = '', start = '', end = '') => {
    try {
      setLogsLoading(true);
      const data = await getSettledLogs(page, 10, search, start, end);
      
      console.log('API Response:', data);

      const items = data.items || data.Items || data.data || [];
      setLogs(items);
      setTotalPages(data.totalPages || 1);
      setCurrentPage(data.currentPage || 1);
    } catch (e) {
      console.error('Failed to load logs', e);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    loadLogs(1, searchTerm, startDate, endDate);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
    loadLogs(1, '', '', '');
  };

  const handleRetract = async (id: number, type: 'driver' | 'tenant') => {
    if (window.confirm(t('Are you sure you want to retract this settlement?'))) {
      try {
        await retractSettlement(id, type);
        loadLogs(currentPage, searchTerm, startDate, endDate);
        fetchData();
      } catch (e) {
        console.error('Retract failed', e);
        alert(t('failedToProcessSettlement'));
      }
    }
  };

  const handlePrintLog = (batch: any) => {
    const isDriver = batch.entityType === 'Driver';
    
    const receipt = {
      receiptNumber: batch.referenceNumber || `BAT-${batch.id}-${batch.entityType.toUpperCase()}`,
      settlementDate: batch.createdAt,
      settledEntityName: batch.entityName,
      type: isDriver ? 'Driver' : 'Tenant',
      totalAmountSettled: batch.totalAmount,
      items: batch.items || []
    };
    
    setReceiptData(null); // Clear first to ensure ref forces an update
    setTimeout(() => {
      setReceiptData(receipt);
    }, 50);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [compsRes, drvs, dBalances, tBalances] = await Promise.all([
        getAllCompanies(1, 1000),
        getActiveDriversLookup(),
        getDriverBalances(),
        getTenantBalances()
      ]);
      setCompanies(compsRes.items || compsRes.Items || []);
      setDrivers(drvs);
      setDriverBalances(dBalances);
      setTenantBalances(tBalances);
    } catch (error) {
      console.error('Failed to fetch settlement data', error);
    } finally {
      setLoading(false);
    }
  };

  const getCompanyName = (id: number) => {
    return companies.find(c => c.id === id)?.name || t('tenantNumber', { id });
  };

  const getDriverName = (id: number, backendName?: string) => {
    if (backendName) return backendName;
    const drv = drivers.find(d => d.id === id);
    return drv ? t('driverNumber', { id }) : t('driverNumber', { id });
  };

  const handleReviewSettle = async (type: 'driver' | 'tenant', id: number, name: string) => {
    setSelectedEntity({ type, id, name });
    setSlideOverLoading(true);
    setUnsettledRecords([]);
    setSelectedRecordIds(new Set());
    
    try {
      let records: UnsettledFinancialRecord[] = [];
      if (type === 'driver') {
        records = await getUnsettledForDriver(id);
      } else {
        records = await getUnsettledForTenant(id);
      }
      setUnsettledRecords(records);
      // Default all checked
      setSelectedRecordIds(new Set(records.map(r => r.id)));
    } catch (error) {
      console.error('Failed to load unsettled records', error);
    } finally {
      setSlideOverLoading(false);
    }
  };

  const toggleRecordSelection = (id: number) => {
    const newSelection = new Set(selectedRecordIds);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedRecordIds(newSelection);
  };

  const toggleAll = () => {
    if (selectedRecordIds.size === unsettledRecords.length) {
      setSelectedRecordIds(new Set());
    } else {
      setSelectedRecordIds(new Set(unsettledRecords.map(r => r.id)));
    }
  };

  const calculateSelectedTotal = () => {
    let total = 0;
    unsettledRecords.forEach(record => {
      if (selectedRecordIds.has(record.id)) {
        if (selectedEntity?.type === 'driver') {
          total += ((record.collectedAmount || 0) - (record.deliveryFee || 0));
        } else {
          total += ((record.deliveryFeeStrategy === 1 
              ? (record.serviceFee - record.deliveryFee) 
              : record.serviceFee) - record.commission)
            - (record.extraFeeType === 2 ? record.extraFeeAmount : 0)
            + (record.extraFeeType === 1 ? record.extraFeeAmount : 0);
        }
      }
    });
    return total;
  };

  const handleConfirmSettlement = async () => {
    if (!selectedEntity || selectedRecordIds.size === 0) return;
    
    try {
      const idsArray = Array.from(selectedRecordIds);
      let returnedData;
      if (selectedEntity.type === 'driver') {
        returnedData = await settleDriverRecords(idsArray);
      } else {
        returnedData = await settleTenantRecords(idsArray);
      }
      
      setReceiptData(returnedData);

      // Close & Refresh
      setSelectedEntity(null);
      fetchData();
    } catch (error) {
      console.error('Settlement confirmation failed', error);
      alert(t('failedToProcessSettlement'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <FileText className="me-2 text-indigo-600" /> {t('batchSettlements')}
        </h1>
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button onClick={() => setViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
            <List size={18} />
          </button>
          <button onClick={() => setViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'card' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
            <LayoutGrid size={18} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-nowrap overflow-x-auto border-b border-gray-200 bg-white rounded-t-xl px-4 pt-4 [&::-webkit-scrollbar]:hidden">
        <button
          onClick={() => setActiveTab('drivers')}
          className={`flex items-center whitespace-nowrap shrink-0 px-6 py-3 font-semibold text-sm border-b-2 transition-colors ${
            activeTab === 'drivers'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Users size={18} className="me-2" /> {t('driverDebtsCash')}
        </button>
        <button
          onClick={() => setActiveTab('tenants')}
          className={`flex items-center whitespace-nowrap shrink-0 px-6 py-3 font-semibold text-sm border-b-2 transition-colors ${
            activeTab === 'tenants'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Building2 size={18} className="me-2" /> {t('tenantPayouts')}
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center whitespace-nowrap shrink-0 px-6 py-3 font-semibold text-sm border-b-2 transition-colors ${
            activeTab === 'logs'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <History size={18} className="me-2" /> {t('settlementLog')}
        </button>
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-b-xl rounded-tr-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          {(activeTab === 'drivers' || activeTab === 'tenants') && (
            <>
              <table className={`min-w-full divide-y divide-slate-200 ${viewMode === 'list' ? 'hidden md:table' : 'hidden'}`}>
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {activeTab === 'drivers' ? t('driverName') : t('tenantName')}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('unsettledOrders')}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('totalAmount')}
                  </th>
                  <th className="px-6 py-4 text-end text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('action')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500 font-medium">{t('loadingLedgerData')}</td>
                  </tr>
                ) : activeTab === 'drivers' ? (
                  driverBalances.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-500 italic">{t('noPendingCashCollections')}</td>
                    </tr>
                  ) : (
                    driverBalances.map(balance => (
                      <tr key={balance.driverId} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                          {getDriverName(balance.driverId, balance.driverName)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">
                          <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-bold">
                            {t('countPending', { count: balance.unsettledCount })}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-600">
                          ${balance.totalAmount.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-end text-sm">
                          <button
                            onClick={() => handleReviewSettle('driver', balance.driverId, getDriverName(balance.driverId, balance.driverName))}
                            className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-4 py-2 rounded-lg font-bold transition-colors"
                          >
                            {t('reviewSettle')}
                          </button>
                        </td>
                      </tr>
                    ))
                  )
                ) : activeTab === 'tenants' ? (
                  tenantBalances.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-500 italic">{t('noPendingPayouts')}</td>
                    </tr>
                  ) : (
                    tenantBalances.map(balance => (
                      <tr key={balance.companyId} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                          {getCompanyName(balance.companyId)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-bold">
                            {t('countPending', { count: balance.unsettledCount })}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                          ${balance.totalPayout.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-end text-sm">
                          <button
                            onClick={() => handleReviewSettle('tenant', balance.companyId, getCompanyName(balance.companyId))}
                            className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-4 py-2 rounded-lg font-bold transition-colors"
                          >
                            {t('reviewSettle')}
                          </button>
                        </td>
                      </tr>
                    ))
                  )
                ) : null}
              </tbody>
              </table>

              <div className={`p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
                {loading ? (
                  <div className="col-span-full py-8 text-center text-slate-500 font-medium">{t('loadingLedgerData')}</div>
                ) : activeTab === 'drivers' ? (
                  driverBalances.length === 0 ? (
                    <div className="col-span-full py-8 text-center text-slate-500 italic">{t('noPendingCashCollections')}</div>
                  ) : (
                    driverBalances.map(balance => (
                      <div key={`card-driver-${balance.driverId}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                        <div className="flex justify-between items-start mb-4">
                          <h3 className="font-bold text-gray-900">{getDriverName(balance.driverId, balance.driverName)}</h3>
                          <span className="bg-orange-100 text-orange-800 px-2.5 py-1 rounded-full text-xs font-bold">
                            {t('countPending', { count: balance.unsettledCount })}
                          </span>
                        </div>
                        <div className="flex justify-between items-end mt-4 pt-4 border-t border-slate-100">
                          <div>
                            <span className="block text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">{t('totalAmount')}</span>
                            <span className="text-lg font-bold text-red-600">${balance.totalAmount.toFixed(2)}</span>
                          </div>
                          <button
                            onClick={() => handleReviewSettle('driver', balance.driverId, getDriverName(balance.driverId, balance.driverName))}
                            className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-4 py-2 rounded-lg font-bold transition-colors text-sm"
                          >
                            {t('reviewSettle')}
                          </button>
                        </div>
                      </div>
                    ))
                  )
                ) : activeTab === 'tenants' ? (
                  tenantBalances.length === 0 ? (
                    <div className="col-span-full py-8 text-center text-slate-500 italic">{t('noPendingPayouts')}</div>
                  ) : (
                    tenantBalances.map(balance => (
                      <div key={`card-tenant-${balance.companyId}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                        <div className="flex justify-between items-start mb-4">
                          <h3 className="font-bold text-gray-900">{getCompanyName(balance.companyId)}</h3>
                          <span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full text-xs font-bold">
                            {t('countPending', { count: balance.unsettledCount })}
                          </span>
                        </div>
                        <div className="flex justify-between items-end mt-4 pt-4 border-t border-slate-100">
                          <div>
                            <span className="block text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">{t('totalAmount')}</span>
                            <span className="text-lg font-bold text-green-600">${balance.totalPayout.toFixed(2)}</span>
                          </div>
                          <button
                            onClick={() => handleReviewSettle('tenant', balance.companyId, getCompanyName(balance.companyId))}
                            className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-4 py-2 rounded-lg font-bold transition-colors text-sm"
                          >
                            {t('reviewSettle')}
                          </button>
                        </div>
                      </div>
                    ))
                  )
                ) : null}
              </div>
            </>
          )}
          
          {activeTab === 'logs' && (
            <div className="p-4">
              <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-4 mb-4">
                <div className="relative flex-1 max-w-sm">
                  <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    placeholder={t('searchSettlements')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="block w-full ps-10 pe-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>
                
                <div className="flex items-center gap-2">
                  <input type="date" className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  <span className="text-gray-500">{t('to', '-')}</span>
                  <input type="date" className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>

                <div className="flex gap-2">
                  <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
                    {t('search')}
                  </button>
                  <button type="button" onClick={clearFilters} className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
                    {t('clearFilters', 'Clear Filters')}
                  </button>
                </div>
              </form>
              
              <div className={`border border-slate-200 rounded-lg overflow-hidden ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-3 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('batchReference', 'Reference')}</th>
                      <th className="px-6 py-3 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('entity')}</th>
                      <th className="px-6 py-3 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('type')}</th>
                      <th className="px-6 py-3 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('date', 'Date')}</th>
                      <th className="px-6 py-3 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">{t('totalPaid', 'Total Paid')}</th>
                      <th className="px-6 py-3 text-end text-xs font-bold text-slate-500 uppercase tracking-wider">{t('actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-200">
                    {logsLoading ? (
                      <tr><td colSpan={5} className="px-6 py-4 text-center text-slate-500">{t('loading...')}</td></tr>
                    ) : logs.length === 0 ? (
                      <tr><td colSpan={5} className="px-6 py-4 text-center text-slate-500">{t('No logs found.')}</td></tr>
                    ) : (
                      logs.map((log, i) => {
                        const isDriver = log.entityType === 'Driver';
                        const typeName = isDriver ? t('driver') : t('tenant');
                        const date = new Date(log.createdAt).toLocaleDateString();
                        return (
                          <tr key={`batch-${log.id}-${i}`} className="hover:bg-slate-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{log.referenceNumber || `BAT-${log.id}`}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{log.entityName}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <span className={`px-2 py-1 rounded-full text-xs font-bold ${isDriver ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>
                                {typeName}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                              <span dir="ltr">
                                {new Date(log.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">${log.totalAmount.toFixed(2)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium space-x-2 space-x-reverse">
                              <button onClick={() => handlePrintLog(log)} className="text-indigo-600 hover:text-indigo-900 mx-1" title="Print">
                                <Printer size={18} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
                {logsLoading ? (
                  <div className="col-span-full py-4 text-center text-slate-500">{t('loading...')}</div>
                ) : logs.length === 0 ? (
                  <div className="col-span-full py-4 text-center text-slate-500">{t('No logs found.')}</div>
                ) : (
                  logs.map((log, i) => {
                    const isDriver = log.entityType === 'Driver';
                    const typeName = isDriver ? t('driver') : t('tenant');
                    return (
                      <div key={`card-log-${log.id}-${i}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('batchReference', 'Reference')}</span>
                            <span className="font-bold text-gray-900" dir="ltr">{log.referenceNumber || `BAT-${log.id}`}</span>
                          </div>
                          <span className={`px-2 py-1 rounded-full text-xs font-bold ${isDriver ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>
                            {typeName}
                          </span>
                        </div>
                        <div className="mb-4">
                          <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('entity')}</span>
                          <span className="text-sm font-medium text-gray-900">{log.entityName}</span>
                        </div>
                        <div className="flex justify-between items-end mt-2 pt-4 border-t border-slate-100">
                          <div>
                            <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('date', 'Date')}</span>
                            <span className="text-sm font-bold text-gray-900" dir="ltr">
                              {new Date(log.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </span>
                          </div>
                          <div className="text-end">
                            <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('totalPaid', 'Total Paid')}</span>
                            <span className="text-lg font-bold text-gray-900">${log.totalAmount.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                          <button onClick={() => handlePrintLog(log)} className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 p-2 rounded-lg transition-colors flex items-center justify-center" title="Print">
                            <Printer size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600">
                  {t('showingPage', 'Showing page')} <span className="font-bold text-slate-900">{currentPage}</span> {t('of')} <span className="font-bold text-slate-900">{totalPages}</span>
                </span>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                    disabled={currentPage === 1} 
                    className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {t('previous')}
                  </button>
                  <button 
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                    disabled={currentPage === totalPages} 
                    className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {t('next')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Itemized Audit SlideOver */}
      <SlideOver
        isOpen={!!selectedEntity}
        onClose={() => setSelectedEntity(null)}
        title={t('auditSettleName', { name: selectedEntity?.name || '' })}
        footer={
          <div className="flex justify-between items-center w-full">
            <div className="text-sm">
              <span className="text-gray-500">{t('selectedTotal')}</span>
              <span className={`ms-2 text-xl font-bold ${selectedEntity?.type === 'driver' ? 'text-red-600' : 'text-green-600'}`}>
                ${calculateSelectedTotal().toFixed(2)}
              </span>
            </div>
            <div className="space-x-3 flex">
              <button
                onClick={() => setSelectedEntity(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleConfirmSettlement}
                disabled={selectedRecordIds.size === 0}
                className="px-6 py-2 text-sm font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
              >
                {t('confirmSettlementCount', { count: selectedRecordIds.size })}
              </button>
            </div>
          </div>
        }
      >
        {slideOverLoading ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 flex items-center justify-between">
              <div>
                <h4 className="text-[10px] uppercase font-bold text-indigo-400 mb-0.5 tracking-wider">
                  {selectedEntity?.type === 'driver' ? t('cashCollection') : t('platformPayout')}
                </h4>
                <p className="text-sm font-bold text-indigo-900">
                  {t('selectLineItemsToClear')}
                </p>
              </div>
              <button
                onClick={toggleAll}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-white px-3 py-1.5 rounded-lg border border-indigo-200 shadow-sm transition-colors"
              >
                {selectedRecordIds.size === unsettledRecords.length ? t('deselectAll') : t('selectAll')}
              </button>
            </div>

            <div className="space-y-2">
              {unsettledRecords.map(record => {
                const isSelected = selectedRecordIds.has(record.id);
                // Calculate item amount
                let amount = 0;
                if (selectedEntity?.type === 'driver') {
                  amount = (record.collectedAmount || 0) - (record.deliveryFee || 0);
                } else {
                  amount = ((record.deliveryFeeStrategy === 1 
                      ? (record.serviceFee - record.deliveryFee) 
                      : record.serviceFee) - record.commission)
                    - (record.extraFeeType === 2 ? record.extraFeeAmount : 0)
                    + (record.extraFeeType === 1 ? record.extraFeeAmount : 0);
                }

                return (
                  <div 
                    key={record.id} 
                    onClick={() => toggleRecordSelection(record.id)}
                    className={`flex items-center justify-between p-4 border rounded-xl cursor-pointer transition-colors ${
                      isSelected ? 'border-indigo-500 bg-indigo-50/30' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="text-indigo-600">
                        {isSelected ? <CheckSquare size={20} /> : <Square size={20} className="text-slate-300" />}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-gray-900">
                          {record.orderCode}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5 flex items-center space-x-2">
                          <span>{new Date(record.orderDate).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{record.customerName}</span>
                        </div>
                      </div>
                    </div>
                    <div className={`text-base font-bold ${selectedEntity?.type === 'driver' ? 'text-red-600' : 'text-green-600'}`}>
                      ${amount.toFixed(2)}
                    </div>
                  </div>
                );
              })}

              {unsettledRecords.length === 0 && (
                <div className="text-center py-10 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-sm text-slate-500 font-medium">{t('noPendingRecords')}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </SlideOver>

      {/* Hidden Print Document */}
      <div className="overflow-hidden h-0 w-0 absolute opacity-0 pointer-events-none">
        <SettlementReceiptDocument receiptData={receiptData} ref={receiptRef} />
      </div>
    </div>
  );
};

export default Settlements;
