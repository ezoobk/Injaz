import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/auth';
import { 
    getGlobalFinancials, 
    getTenantFinancials, 
    getDriverFinancials, 
    settleAccount,
    getGlobalKPIs,
    getTenantKPIs,
    getDriverKPIs
} from '../api/financials';
import type { 
    OrderFinancialInfoDto,
    GlobalFinancialKpiDto,
    CompanyFinancialKpiDto,
    DriverFinancialKpiDto
} from '../api/financials';
import { getAllCompanies, type CompanyDto } from '../api/companies';
import { useTranslation } from 'react-i18next';
import { DollarSign, AlertCircle, CheckCircle, Clock, Search, Printer, List, LayoutGrid } from 'lucide-react';
import { getTenantSettledLogs } from '../api/settlements';
import { useReactToPrint } from 'react-to-print';
import SettlementReceiptDocument from '../components/SettlementReceiptDocument';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const Financials: React.FC = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [financials, setFinancials] = useState<OrderFinancialInfoDto[]>([]);
    const [kpiData, setKpiData] = useState<GlobalFinancialKpiDto | CompanyFinancialKpiDto | DriverFinancialKpiDto | null>(null);
    const [loading, setLoading] = useState(true);
    
    // Pagination & Filter States
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('All');
    const [selectedTenantId, setSelectedTenantId] = useState<number | null>(null);
    const [companies, setCompanies] = useState<CompanyDto[]>([]);

    const [settleModalOpen, setSettleModalOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState<OrderFinancialInfoDto | null>(null);
    const [settleData, setSettleData] = useState({ isCompanyPaid: false, isDriverPaid: false, customerPaid: false });

    const isSuperAdmin = user?.role === UserRole.SuperAdmin;
    const isCompanyAdmin = user?.role === UserRole.CompanyAdmin;
    const isDriver = user?.role === UserRole.Driver;

    // Tabs for Tenant
    const [activeTab, setActiveTab] = useState<'orders' | 'settlements'>('orders');
    const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('financials-view-mode', 'card');
    
    // Tenant Settlements Logs States
    const [logs, setLogs] = useState<any[]>([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [logsPage, setLogsPage] = useState(1);
    const [logsTotalPages, setLogsTotalPages] = useState(1);
    
    // Receipt Printing
    const receiptRef = useRef<HTMLDivElement>(null);
    const [receiptData, setReceiptData] = useState<any>(null);
    const handlePrint = useReactToPrint({ 
        contentRef: receiptRef,
        documentTitle: receiptData 
          ? `${receiptData.items?.[0]?.orderCode || 'Batch'}_Tenant`
          : 'Settlement_Receipt'
    });

    useEffect(() => {
        if (receiptData) {
            const timer = setTimeout(() => handlePrint(), 300);
            return () => clearTimeout(timer);
        }
    }, [receiptData]);

    const handlePrintLog = (batch: any) => {
        const receipt = {
            receiptNumber: batch.referenceNumber || `BAT-${batch.id}-TENANT`,
            settlementDate: batch.createdAt,
            settledEntityName: batch.entityName,
            type: 'Tenant',
            totalAmountSettled: batch.totalAmount,
            items: batch.items || []
        };
        setReceiptData(null);
        setTimeout(() => setReceiptData(receipt), 50);
    };

    const fetchLogs = async () => {
        if (!isCompanyAdmin) return;
        try {
            setLogsLoading(true);
            const data = await getTenantSettledLogs(logsPage, 10, '');
            const items = data.items || data.Items || data.data || [];
            setLogs(items);
            setLogsTotalPages(data.totalPages || 1);
        } catch (error) {
            console.error('Failed to load logs', error);
        } finally {
            setLogsLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'settlements') {
            fetchLogs();
        }
    }, [activeTab, logsPage]);

    const fetchKPIs = async () => {
        try {
            if (isSuperAdmin) {
                const data = await getGlobalKPIs();
                setKpiData(data);
            } else if (isCompanyAdmin && user?.companyId) {
                const data = await getTenantKPIs(user.companyId);
                setKpiData(data);
            } else if (isDriver) {
                const data = await getDriverKPIs();
                setKpiData(data);
            }
        } catch (error) {
            console.error('Failed to fetch KPIs:', error);
        }
    };

    const fetchFinancials = async () => {
        try {
            setLoading(true);
            const params: any = { pageNumber: page, pageSize: 10 };
            if (searchTerm) params.searchTerm = searchTerm;
            if (statusFilter !== 'All') params.settlementStatus = statusFilter;
            if (selectedTenantId) params.tenantId = selectedTenantId;

            let data;
            if (isSuperAdmin) {
                data = await getGlobalFinancials(params);
            } else if (isCompanyAdmin && user?.companyId) {
                data = await getTenantFinancials(user.companyId, params);
            } else if (isDriver) {
                data = await getDriverFinancials(params);
            }
            if (data) {
                setFinancials(data.items || []);
                setTotalPages(data.totalPages || 1);
            }
        } catch (error) {
            console.error('Failed to fetch financials:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isSuperAdmin) {
            getAllCompanies(1, 1000).then(res => setCompanies(res.items || res.Items || [])).catch(console.error);
        }
    }, [isSuperAdmin]);

    useEffect(() => {
        if (user) fetchKPIs();
    }, [user]);

    useEffect(() => {
        if (user) fetchFinancials();
    }, [user, page, searchTerm, statusFilter, selectedTenantId]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchTerm(searchInput);
            setPage(1);
        }, 400);
        return () => clearTimeout(handler);
    }, [searchInput]);

    const handleSettleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedRecord) return;
        try {
            await settleAccount(selectedRecord.id, settleData);
            setSettleModalOpen(false);
            fetchFinancials();
            fetchKPIs();
        } catch (error) {
            console.error('Failed to settle account', error);
        }
    };

    const openSettleModal = (record: OrderFinancialInfoDto) => {
        setSelectedRecord(record);
        setSettleData({
            isCompanyPaid: record.isCompanyPaid,
            isDriverPaid: record.isDriverPaid,
            customerPaid: record.customerPaid
        });
        setSettleModalOpen(true);
    };

    const globalKpi = isSuperAdmin ? (kpiData as GlobalFinancialKpiDto) : null;
    const companyKpi = isCompanyAdmin ? (kpiData as CompanyFinancialKpiDto) : null;
    const driverKpi = isDriver ? (kpiData as DriverFinancialKpiDto) : null;

    const renderPaymentMethod = (method: number) => {
        switch(method) {
            case 1: return <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded">{t('cash')}</span>;
            case 2: return <span className="bg-purple-100 text-purple-800 text-xs font-semibold px-2.5 py-0.5 rounded">{t('card')}</span>;
            case 3: return <span className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-0.5 rounded">{t('wallet')}</span>;
            default: return <span>{t('unknown')}</span>;
        }
    };

    const renderBooleanBadge = (value: boolean) => (
        value ? <CheckCircle size={18} className="text-emerald-500" /> : <Clock size={18} className="text-amber-500" />
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-slate-800">{t('financialsDashboard')}</h2>
                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button onClick={() => setViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                        <List size={18} />
                    </button>
                    <button onClick={() => setViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'card' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                        <LayoutGrid size={18} />
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {isSuperAdmin && globalKpi && (
                    <>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full"><DollarSign size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('platformRevenue')}</p>
                                <p className="text-2xl font-bold text-slate-900">${globalKpi.totalPlatformRevenue.toFixed(2)}</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-amber-100 text-amber-600 rounded-full"><AlertCircle size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('owedToCompanies')}</p>
                                <p className="text-2xl font-bold text-slate-900">${globalKpi.totalOwedToCompanies.toFixed(2)}</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-purple-100 text-purple-600 rounded-full"><AlertCircle size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('owedToDrivers')}</p>
                                <p className="text-2xl font-bold text-slate-900">${globalKpi.totalOwedToDrivers.toFixed(2)}</p>
                            </div>
                        </div>
                    </>
                )}

                {isCompanyAdmin && companyKpi && (
                    <>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-blue-100 text-blue-600 rounded-full"><DollarSign size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('totalRevenue')}</p>
                                <p className="text-2xl font-bold text-slate-900">${companyKpi.totalRevenue.toFixed(2)}</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full"><DollarSign size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('netEarnings')}</p>
                                <p className="text-2xl font-bold text-slate-900">${companyKpi.netEarnings.toFixed(2)}</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-amber-100 text-amber-600 rounded-full"><Clock size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('pendingPayouts')}</p>
                                <p className="text-2xl font-bold text-slate-900">${companyKpi.pendingPayouts.toFixed(2)}</p>
                            </div>
                        </div>
                    </>
                )}

                {isDriver && driverKpi && (
                    <>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full"><DollarSign size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('totalEarned')}</p>
                                <p className="text-2xl font-bold text-slate-900">${driverKpi.totalEarned.toFixed(2)}</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center space-x-4">
                            <div className="p-3 bg-amber-100 text-amber-600 rounded-full"><Clock size={24} /></div>
                            <div>
                                <p className="text-sm font-medium text-slate-500">{t('pendingPayouts')}</p>
                                <p className="text-2xl font-bold text-slate-900">${driverKpi.pendingPayouts.toFixed(2)}</p>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <div style={{ display: 'none' }}>
                <div ref={receiptRef}>
                    {receiptData && <SettlementReceiptDocument receiptData={receiptData} />}
                </div>
            </div>

            {isCompanyAdmin && (
                <div className="flex border-b border-slate-200 mb-6 space-x-4">
                    <button 
                        className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors ${activeTab === 'orders' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                        onClick={() => setActiveTab('orders')}
                    >
                        {t('individualOrders', 'Individual Orders')}
                    </button>
                    <button 
                        className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors ${activeTab === 'settlements' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                        onClick={() => setActiveTab('settlements')}
                    >
                        {t('settlementsLog', 'Settlements Log')}
                    </button>
                </div>
            )}

            {/* Data Table with Controls */}
            {(!isCompanyAdmin || activeTab === 'orders') && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative w-full max-w-md">
                        <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                            <Search size={16} className="text-slate-400" />
                        </div>
                        <input 
                            type="text" 
                            placeholder={t('searchOrderCodeCustomer')} 
                            value={searchInput}
                            onChange={e => setSearchInput(e.target.value)}
                            className="ps-10 pe-4 py-2 w-full bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={e => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                        className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-auto"
                    >
                        <option value="All">{t('allRecords')}</option>
                        <option value="Settled">{t('settled')}</option>
                        <option value="Unsettled">{t('unsettled', 'Unsettled')}</option>
                    </select>
                    {isSuperAdmin && (
                        <select
                            value={selectedTenantId || ''}
                            onChange={e => {
                                const val = e.target.value ? parseInt(e.target.value) : null;
                                setSelectedTenantId(val);
                                setPage(1);
                            }}
                            className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-auto"
                        >
                            <option value="">{t('allTenants', 'All Tenants')}</option>
                            {companies.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    )}
                </div>

                <div className={`overflow-x-auto ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('order')}</th>
                                <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('total')}</th>
                                <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('commission')}</th>
                                <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('deliveryFee')}</th>
                                <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('method')}</th>
                                <th className="px-6 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('custPaid')}</th>
                                <th className="px-6 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('compPaid')}</th>
                                <th className="px-6 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('drvPaid')}</th>
                                {isSuperAdmin && <th className="px-6 py-3 text-end text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('actions')}</th>}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {loading ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-4 text-center text-sm text-slate-500">{t('loadingFinancials')}</td>
                                </tr>
                            ) : financials.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-4 text-center text-sm text-slate-500">{t('noFinancialsFound')}</td>
                                </tr>
                            ) : (
                                financials.map((record) => (
                                    <tr key={record.id} className="hover:bg-slate-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-slate-900">{record.orderCode}</div>
                                            <div className="text-sm text-slate-500">{record.customerName}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                                            ${record.expectedTotal?.toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">${record.commission.toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">${record.deliveryFee.toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">{renderPaymentMethod(record.paymentMethod)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <div className="flex justify-center">{renderBooleanBadge(record.customerPaid)}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <div className="flex justify-center">{renderBooleanBadge(record.isCompanyPaid)}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <div className="flex justify-center">{renderBooleanBadge(record.isDriverPaid)}</div>
                                        </td>
                                        {isSuperAdmin && (
                                            <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                                                <button 
                                                    onClick={() => openSettleModal(record)}
                                                    className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 px-3 py-1 rounded-md"
                                                >
                                                    {t('settle')}
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
                    {loading ? (
                        <div className="col-span-full py-4 text-center text-sm text-slate-500">{t('loadingFinancials')}</div>
                    ) : financials.length === 0 ? (
                        <div className="col-span-full py-4 text-center text-sm text-slate-500">{t('noFinancialsFound')}</div>
                    ) : (
                        financials.map((record) => (
                            <div key={`card-${record.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('order')}</span>
                                        <div className="text-sm font-bold text-slate-900" dir="ltr">{record.orderCode}</div>
                                    </div>
                                    {renderPaymentMethod(record.paymentMethod)}
                                </div>
                                <div className="mb-4">
                                    <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('customer')}</span>
                                    <span className="text-sm text-slate-700">{record.customerName}</span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 mb-4">
                                    <div className="bg-slate-50 p-2 rounded text-center">
                                        <span className="block text-[10px] font-bold text-slate-500 uppercase">{t('total')}</span>
                                        <span className="text-sm font-bold text-slate-900">${record.expectedTotal?.toFixed(2)}</span>
                                    </div>
                                    <div className="bg-slate-50 p-2 rounded text-center">
                                        <span className="block text-[10px] font-bold text-slate-500 uppercase">{t('commission')}</span>
                                        <span className="text-sm font-bold text-slate-700">${record.commission.toFixed(2)}</span>
                                    </div>
                                    <div className="bg-slate-50 p-2 rounded text-center">
                                        <span className="block text-[10px] font-bold text-slate-500 uppercase">{t('deliveryFee')}</span>
                                        <span className="text-sm font-bold text-slate-700">${record.deliveryFee.toFixed(2)}</span>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-2 mb-4">
                                    <div className="flex flex-col items-center">
                                        <span className="text-[10px] font-bold text-slate-500 uppercase mb-1 text-center">{t('custPaid')}</span>
                                        {renderBooleanBadge(record.customerPaid)}
                                    </div>
                                    <div className="flex flex-col items-center">
                                        <span className="text-[10px] font-bold text-slate-500 uppercase mb-1 text-center">{t('compPaid')}</span>
                                        {renderBooleanBadge(record.isCompanyPaid)}
                                    </div>
                                    <div className="flex flex-col items-center">
                                        <span className="text-[10px] font-bold text-slate-500 uppercase mb-1 text-center">{t('drvPaid')}</span>
                                        {renderBooleanBadge(record.isDriverPaid)}
                                    </div>
                                </div>
                                {isSuperAdmin && (
                                    <div className="mt-2 pt-4 border-t border-slate-100 flex justify-end">
                                        <button 
                                            onClick={() => openSettleModal(record)}
                                            className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-lg text-sm font-bold w-full sm:w-auto transition-colors"
                                        >
                                            {t('settle')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                {/* Pagination Controls */}
                <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
                    <span className="text-sm font-medium text-slate-600">
                        {t('showingPage')} <span className="font-bold text-slate-900">{page}</span> {t('of')} <span className="font-bold text-slate-900">{totalPages}</span>
                    </span>
                    <div className="flex space-x-2">
                        <button 
                            onClick={() => setPage(p => Math.max(1, p - 1))} 
                            disabled={page === 1} 
                            className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
                        >
                            {t('previous')}
                        </button>
                        <button 
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                            disabled={page === totalPages} 
                            className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
                        >
                            {t('next')}
                        </button>
                    </div>
                </div>
            </div>
            )}

            {/* Settlement Logs Table */}
            {isCompanyAdmin && activeTab === 'settlements' && (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className={`overflow-x-auto ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
                        <table className="min-w-full divide-y divide-slate-200">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('reference', 'Reference')}</th>
                                    <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('date')}</th>
                                    <th className="px-6 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('totalPaid', 'Total Paid')}</th>
                                    <th className="px-6 py-3 text-end text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-slate-200">
                                {logsLoading ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-4 text-center text-sm text-slate-500">{t('loading', 'Loading...')}</td>
                                    </tr>
                                ) : logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-4 text-center text-sm text-slate-500">{t('noLogsFound', 'No settlements found')}</td>
                                    </tr>
                                ) : (
                                    logs.map((log) => (
                                        <tr key={log.id} className="hover:bg-slate-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                                                {log.referenceNumber || `BAT-${log.id}`}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                                <span dir="ltr">
                                                    {new Date(log.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-bold">
                                                ${log.totalAmount?.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                                                <button 
                                                    onClick={() => handlePrintLog(log)}
                                                    className="text-slate-600 hover:text-slate-900 bg-slate-100 p-2 rounded-md transition-colors inline-flex items-center"
                                                    title={t('printReceipt', 'Print Receipt')}
                                                >
                                                    <Printer size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
                        {logsLoading ? (
                            <div className="col-span-full py-4 text-center text-sm text-slate-500">{t('loading', 'Loading...')}</div>
                        ) : logs.length === 0 ? (
                            <div className="col-span-full py-4 text-center text-sm text-slate-500">{t('noLogsFound', 'No settlements found')}</div>
                        ) : (
                            logs.map((log) => (
                                <div key={`card-log-${log.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('reference', 'Reference')}</span>
                                            <span className="font-bold text-slate-900" dir="ltr">{log.referenceNumber || `BAT-${log.id}`}</span>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-end mt-2 pt-4 border-t border-slate-100">
                                        <div>
                                            <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('date')}</span>
                                            <span className="text-sm text-slate-600" dir="ltr">
                                                {new Date(log.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                            </span>
                                        </div>
                                        <div className="text-end">
                                            <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('totalPaid', 'Total Paid')}</span>
                                            <span className="text-lg font-bold text-slate-900">${log.totalAmount?.toFixed(2)}</span>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                                        <button 
                                            onClick={() => handlePrintLog(log)}
                                            className="text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 p-2 rounded-lg transition-colors flex items-center justify-center"
                                            title={t('printReceipt', 'Print Receipt')}
                                        >
                                            <Printer size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                    {/* Pagination Controls */}
                    <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
                        <span className="text-sm font-medium text-slate-600">
                            {t('showingPage')} <span className="font-bold text-slate-900">{logsPage}</span> {t('of')} <span className="font-bold text-slate-900">{logsTotalPages}</span>
                        </span>
                        <div className="flex space-x-2">
                            <button 
                                onClick={() => setLogsPage(p => Math.max(1, p - 1))} 
                                disabled={logsPage === 1} 
                                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
                            >
                                {t('previous')}
                            </button>
                            <button 
                                onClick={() => setLogsPage(p => Math.min(logsTotalPages, p + 1))} 
                                disabled={logsPage === logsTotalPages} 
                                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
                            >
                                {t('next')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Settlement Modal */}
            {settleModalOpen && selectedRecord && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                        <div className="fixed inset-0 transition-opacity bg-slate-900 bg-opacity-50" onClick={() => setSettleModalOpen(false)}></div>
                        <div className="relative inline-block w-full max-w-md p-6 overflow-hidden text-start align-middle transition-all transform bg-white shadow-xl rounded-2xl">
                            <h3 className="text-lg font-medium leading-6 text-slate-900 mb-4">{t('settleAccountTitle', { orderCode: selectedRecord.orderCode })}</h3>
                            <form onSubmit={handleSettleSubmit} className="space-y-4">
                                <label className="flex items-center space-x-3">
                                    <input type="checkbox" checked={settleData.customerPaid} onChange={e => setSettleData({...settleData, customerPaid: e.target.checked})} className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
                                    <span className="text-slate-700 font-medium">{t('customerPaidToggle')}</span>
                                </label>
                                <label className="flex items-center space-x-3">
                                    <input type="checkbox" checked={settleData.isCompanyPaid} onChange={e => setSettleData({...settleData, isCompanyPaid: e.target.checked})} className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
                                    <span className="text-slate-700 font-medium">{t('companyPaidToggle')}</span>
                                </label>
                                <label className="flex items-center space-x-3">
                                    <input type="checkbox" checked={settleData.isDriverPaid} onChange={e => setSettleData({...settleData, isDriverPaid: e.target.checked})} className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
                                    <span className="text-slate-700 font-medium">{t('driverPaidToggle')}</span>
                                </label>
                                
                                <div className="mt-6 flex justify-end space-x-3">
                                    <button type="button" onClick={() => setSettleModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50">{t('cancel')}</button>
                                    <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700">{t('saveSettlement')}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Financials;
