import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/auth';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getDashboardSummary, type DashboardResponseDto } from '../api/dashboard';
import { 
    TrendingUp, 
    Users, 
    DollarSign, 
    AlertCircle, 
    Plus,
    FileText,
    List,
    LayoutGrid
} from 'lucide-react';
import { 
    AreaChart, 
    Area, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer 
} from 'recharts';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const DashboardHome: React.FC = () => {
    const { t, i18n } = useTranslation();
    const { user } = useAuth();
    const [data, setData] = useState<DashboardResponseDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = usePersistentViewMode<'list' | 'card'>('dashboard-home-view-mode', 'card');

    const isSuperAdmin = user?.role === UserRole.SuperAdmin;

    useEffect(() => {
        const fetchSummary = async () => {
            try {
                setLoading(true);
                const summary = await getDashboardSummary();
                setData(summary);
            } catch (error) {
                console.error("Failed to fetch dashboard summary", error);
            } finally {
                setLoading(false);
            }
        };
        fetchSummary();
    }, []);

    const getStatusBadge = (status: string | number) => {
        const statusStr = typeof status === 'number'
            ? (status === 0 ? 'pending' : status === 1 ? 'confirmed' : status === 2 ? 'inprogress' : status === 3 ? 'completed' : 'cancelled')
            : String(status).toLowerCase();

        switch (statusStr) {
            case 'completed':
                return <span className="px-2 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100 rounded-md">{t('statusCompleted')}</span>;
            case 'inprogress':
                return <span className="px-2 py-1 text-xs font-semibold text-purple-800 bg-purple-100 rounded-md">{t('statusInProgress')}</span>;
            case 'confirmed':
                return <span className="px-2 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-md">{t('statusConfirmed')}</span>;
            case 'pending':
                return <span className="px-2 py-1 text-xs font-semibold text-yellow-800 bg-yellow-100 rounded-md">{t('statusPending')}</span>;
            case 'cancelled':
            default:
                return <span className="px-2 py-1 text-xs font-semibold text-red-800 bg-red-100 rounded-md">{t('statusCancelled')}</span>;
        }
    };

    if (loading || !data) {
        return (
            <div className="flex justify-center items-center h-[70vh]">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in pb-10">
            {/* Header & Quick Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-extrabold text-slate-800">{t('overviewDashboard')}</h2>
                    <p className="text-slate-500 text-sm mt-1 font-medium">{t('welcomeBackMsg', { name: user?.fullName })}</p>
                </div>
                <div className="flex items-center space-x-3">
                    {isSuperAdmin && (
                        <Link 
                            to="/settlements"
                            className="flex items-center px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors shadow-sm font-bold text-sm"
                        >
                            <FileText size={16} className="me-2 text-indigo-600" />
                            {t('reviewSettlements')}
                        </Link>
                    )}
                    <Link 
                        to={isSuperAdmin ? "/global-orders" : "/orders"}
                        className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200 font-bold text-sm"
                    >
                        <Plus size={16} className="me-2" />
                        {t('newOrder')}
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between group hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">{t('ordersToday')}</p>
                        <h3 className="text-3xl font-extrabold text-slate-800">{data.kpis.ordersToday}</h3>
                    </div>
                    <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform">
                        <TrendingUp size={24} />
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between group hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">{isSuperAdmin ? t('activeFleet') : t('activeStaff')}</p>
                        <h3 className="text-3xl font-extrabold text-slate-800">{data.kpis.activeEntities}</h3>
                    </div>
                    <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform">
                        <Users size={24} />
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between group hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">{t('monthlyRevenue')}</p>
                        <h3 className="text-3xl font-extrabold text-slate-800">${data.kpis.monthlyRevenue.toFixed(2)}</h3>
                    </div>
                    <div className="p-4 bg-purple-50 text-purple-600 rounded-2xl group-hover:scale-110 transition-transform">
                        <DollarSign size={24} />
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between group hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">{t('pendingActions')}</p>
                        <h3 className="text-3xl font-extrabold text-slate-800">{data.kpis.pendingSettlements}</h3>
                    </div>
                    <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl group-hover:scale-110 transition-transform">
                        <AlertCircle size={24} />
                    </div>
                </div>
            </div>

            {/* Trend Chart */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <div className="mb-6">
                    <h3 className="text-lg font-bold text-slate-800">{t('orderVolumeTrends')}</h3>
                    <p className="text-sm text-slate-500 font-medium">{t('activity7Days')}</p>
                </div>
                <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data.orderTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} />
                            <Tooltip 
                                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                                cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
                            />
                            <Area type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={4} fillOpacity={1} fill="url(#colorValue)" activeDot={{ r: 6, strokeWidth: 0 }} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">{t('recentActivityFeed')}</h3>
                        <p className="text-sm text-slate-500 font-medium">{t('recentActivitySub')}</p>
                    </div>
                    <div className="flex bg-white p-1 rounded-lg border border-slate-200">
                        <button onClick={() => setViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-slate-100 shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                            <List size={18} />
                        </button>
                        <button onClick={() => setViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${viewMode === 'card' ? 'bg-slate-100 shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                            <LayoutGrid size={18} />
                        </button>
                    </div>
                </div>
                <div className={`overflow-x-auto ${viewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-white">
                            <tr>
                                <th className="px-6 py-4 text-start text-xs font-bold text-slate-400 uppercase tracking-wider">{t('orderReference')}</th>
                                <th className="px-6 py-4 text-start text-xs font-bold text-slate-400 uppercase tracking-wider">{t('customerName')}</th>
                                <th className="px-6 py-4 text-start text-xs font-bold text-slate-400 uppercase tracking-wider">{t('timestamp')}</th>
                                <th className="px-6 py-4 text-start text-xs font-bold text-slate-400 uppercase tracking-wider">{t('status')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {data.recentOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-12 text-center text-slate-500 text-sm font-medium">
                                        {t('noRecentOrders')}
                                    </td>
                                </tr>
                            ) : (
                                data.recentOrders.map((order) => (
                                    <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm font-extrabold text-slate-800">{order.orderCode}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-slate-600 font-bold">{order.customerName}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {order.createdAt ? (
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-slate-700">
                                                        {new Date(order.createdAt).toLocaleDateString(i18n.language)}
                                                    </span>
                                                    <span className="text-xs text-slate-500 font-medium">
                                                        {new Date(order.createdAt).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-slate-400 italic font-medium">N/A</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatusBadge(order.status)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                
                <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
                    {data.recentOrders.length === 0 ? (
                        <div className="col-span-full py-8 text-center text-slate-500 text-sm font-medium">
                            {t('noRecentOrders')}
                        </div>
                    ) : (
                        data.recentOrders.map((order) => (
                            <div key={`card-${order.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all bg-white">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('orderReference')}</span>
                                        <span className="font-extrabold text-slate-800 text-sm" dir="ltr">{order.orderCode}</span>
                                    </div>
                                    {getStatusBadge(order.status)}
                                </div>
                                <div className="mb-4">
                                    <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('customerName')}</span>
                                    <span className="text-sm font-bold text-slate-600">{order.customerName}</span>
                                </div>
                                <div className="mt-auto pt-4 border-t border-slate-100 flex justify-between items-end">
                                    <div>
                                        <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('timestamp')}</span>
                                        {order.createdAt ? (
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold text-slate-700" dir="ltr">
                                                    {new Date(order.createdAt).toLocaleDateString(i18n.language)}
                                                </span>
                                                <span className="text-xs text-slate-500 font-medium" dir="ltr">
                                                    {new Date(order.createdAt).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="text-slate-400 italic font-medium">N/A</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default DashboardHome;
