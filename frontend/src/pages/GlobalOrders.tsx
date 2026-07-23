import React, { useEffect, useState } from 'react';
import { HubConnectionBuilder } from '@microsoft/signalr';
import { playNotificationSound } from '../utils/sound';
import { getAllGlobalOrders, assignDriver, overrideDeliveryPricing, forceEditFinancials } from '../api/globalOrders';
import { adjustFinancials } from '../api/financials';
import { updateOrderStatus } from '../api/orders';
import { getAllCompanies, type CompanyDto } from '../api/companies';
import { getActiveDriversLookup } from '../api/drivers';
import { getAllUsers, type UserResponseDto } from '../api/users';
import type { DriverDto } from '../types/driver';
import { OrderStatus, type OrderDto } from '../types/order';
import { Globe, MapPin, Calendar, Truck, CheckCircle, Clock, Users, X, Info, Phone, DollarSign, Search, MoreHorizontal, List, LayoutGrid, Clipboard, Check } from 'lucide-react';
import SlideOver from '../components/SlideOver';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/auth';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const GlobalOrders: React.FC = () => {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === UserRole.SuperAdmin;
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [drivers, setDrivers] = useState<DriverDto[]>([]);
  const [driverUsers, setDriverUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // View & Pagination State
  const [viewMode, setViewMode] = usePersistentViewMode<'kanban' | 'schedule'>('global-orders-view-mode', 'kanban');
  const [scheduleViewMode, setScheduleViewMode] = usePersistentViewMode<'list' | 'card'>('global-orders-schedule-view-mode', 'card');
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [totalPages, setTotalPages] = useState(1);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [assigningOrderId, setAssigningOrderId] = useState<number | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<number>(0);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<OrderDto | null>(null);
  const [slideOverIntent, setSlideOverIntent] = useState<string | null>(null);

  const handleOpenSlideOver = (order: OrderDto, intent?: string) => {
    setSelectedOrderDetails(order);
    setSlideOverIntent(intent || null);
  };
  const [dispatchDeliveryFee, setDispatchDeliveryFee] = useState<string>('0');
  const [dispatchDeliveryStrategy, setDispatchDeliveryStrategy] = useState<number>(1);

  // SlideOver State
  const [slideOverStatus, setSlideOverStatus] = useState<OrderStatus>(OrderStatus.Pending);
  const [collectedAmount, setCollectedAmount] = useState<string>('');
  const [editedStartTime, setEditedStartTime] = useState<string>('');
  const [editedEndTime, setEditedEndTime] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);

  const generateOrderSummary = (order: OrderDto, userRole: string) => {
    const isAdmin = userRole === 'Admin' || userRole === 'CompanyAdmin' || userRole === 'SuperAdmin';
    
    let summary = `*رقم الطلب:* ${order.orderCode}\n`;
    summary += `*العميل:* ${order.customerName} - ${order.customerPhone}\n`;
    summary += `*العنوان:* ${order.customerAddress}\n`;
    
    if (order.latitude != null && order.longitude != null) {
      summary += `*رابط الخريطة:* https://maps.google.com/?q=${order.latitude},${order.longitude}\n`;
    }
    
    summary += `\n*الخدمات:*\n`;
    order.items?.forEach(item => {
      if (isAdmin) {
        summary += `- ${item.serviceName} (x${item.quantity}): $${(item.price * item.quantity).toFixed(2)}\n`;
      } else {
        summary += `- ${item.serviceName} (x${item.quantity})\n`;
      }
    });
    
    // Global orders might not have deliveryIncluded bool or we can omit it if not present
    // Just omitting it since it's GlobalOrders, but if available:
    if (isAdmin && order.deliveryFee !== undefined) {
      // we can optionally include delivery fee logic
    }
    
    if (order.crew && order.crew.length > 0) {
      summary += `\n*فريق العمل (Crew):*\n`;
      order.crew.forEach(emp => {
        summary += `- ${emp.name} - ${emp.phoneNumber}\n`;
        if (emp.employeeAddressUrl) {
          summary += `  الخريطة: ${emp.employeeAddressUrl}\n`;
        }
      });
    }
    
    return summary;
  };

  const handleCopyOrderDetails = (order: OrderDto) => {
    if (!currentUser) return;
    const text = generateOrderSummary(order, currentUser.role);
    navigator.clipboard.writeText(text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  // Override State
  const [isEditingDelivery, setIsEditingDelivery] = useState(false);
  const [overrideFee, setOverrideFee] = useState<string>('0');
  const [overrideStrategy, setOverrideStrategy] = useState<number>(1);

  // Force Edit State
  const [isForceEditModalOpen, setIsForceEditModalOpen] = useState(false);
  const [forceServiceFee, setForceServiceFee] = useState('0');
  const [forceDeliveryFee, setForceDeliveryFee] = useState('0');

  // Adjustment State
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState('0');
  const [adjustType, setAdjustType] = useState(1);
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    if (selectedOrderDetails) {
      setSlideOverStatus(slideOverIntent as OrderStatus || selectedOrderDetails.status);
      let expectedTotal = selectedOrderDetails.totalAmount || 0;
      if (selectedOrderDetails.deliveryFeeStrategy === 2) {
        expectedTotal += (selectedOrderDetails.deliveryFee || 0);
      }
      setCollectedAmount(expectedTotal.toString());
      setOverrideFee(selectedOrderDetails.deliveryFee?.toString() || '0');
      setOverrideStrategy(selectedOrderDetails.deliveryFeeStrategy || 1);
      setIsEditingDelivery(false);

      const formatToLocalDatetime = (isoString: string) => {
         if (!isoString) return '';
         const date = new Date(isoString);
         const pad = (n: number) => n.toString().padStart(2, '0');
         return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
      };
      
      setEditedStartTime(formatToLocalDatetime(selectedOrderDetails.serviceStartsAt));
      setEditedEndTime(formatToLocalDatetime(selectedOrderDetails.serviceEndsAt));

      setSelectedDriverId(selectedOrderDetails.driverId || 0);
      setDispatchDeliveryFee(selectedOrderDetails.deliveryFee?.toString() || '0');
      setDispatchDeliveryStrategy(selectedOrderDetails.deliveryFeeStrategy || 1);
    }
  }, [selectedOrderDetails, slideOverIntent]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {
        pageNumber: page,
        pageSize: viewMode === 'kanban' ? 50 : 10,
        searchTerm: searchTerm || undefined,
        status: statusFilter || undefined
      };
      
      const [ordersData, compsRes, driversData, usersData] = await Promise.all([
        getAllGlobalOrders(params),
        getAllCompanies(1, 1000),
        getActiveDriversLookup(),
        getAllUsers(1, 1000)
      ]);
      setOrders(ordersData.items || []);
      setTotalPages(ordersData.totalPages || 1);
      setCompanies(compsRes.items || compsRes.Items || []);
      setDrivers(driversData.filter(d => d.isActive));
      setDriverUsers((usersData as any).items || (usersData as any).Items || []);
    } catch (error) {
      console.error('Failed to fetch global data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, viewMode, statusFilter, searchTerm]);

  useEffect(() => {
    let isMounted = true;
    const connection = new HubConnectionBuilder()
      .withUrl('http://localhost:5259/hubs/orders', {
        skipNegotiation: true,
        transport: 1 // HttpTransportType.WebSockets
      })
      .withAutomaticReconnect()
      .build();

    const startConnection = async () => {
      try {
        await connection.start();
        if (isMounted) {
          console.log('Connected to SignalR hub');
          connection.on('ReceiveNewOrder', (newOrder: OrderDto) => {
            setOrders(prevOrders => {
              if (prevOrders.find(o => o.id === newOrder.id)) return prevOrders;
              playNotificationSound();
              return [newOrder, ...prevOrders];
            });
          });
        } else {
          connection.stop();
        }
      } catch (err) {
        if (isMounted) {
          console.error('SignalR Connection Error: ', err);
        }
      }
    };

    startConnection();

    return () => {
      isMounted = false;
      if (connection.state === 'Connected') {
        connection.stop();
      }
    };
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchTerm(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const handleSubmitDispatch = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    const orderId = selectedOrderDetails?.id;
    if (!orderId || !selectedDriverId) return;

    try {
      await assignDriver(
        orderId, 
        selectedDriverId,
        parseFloat(dispatchDeliveryFee) || 0,
        dispatchDeliveryStrategy
      );
      await fetchData();
      
      const updatedOrder = orders.find(o => o.id === orderId);
      if (updatedOrder) {
        setSelectedOrderDetails(updatedOrder);
      } else {
        handleCloseSlideOver();
      }
    } catch (error: any) {
      console.error('Failed to dispatch driver', error);
      alert(error.response?.data?.message || t('failedToDispatchDriver'));
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    const reason = window.prompt(t('cancelOrderPrompt'));
    if (reason === null) return;
    try {
      await updateOrderStatus(orderId, OrderStatus.Cancelled, reason);
      await fetchData();
    } catch (error: any) {
      console.error('Failed to cancel order', error);
      alert(t('failedToCancelOrder'));
    }
  };

  const handleStatusChange = async (orderId: number, newStatus: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      await fetchData();
    } catch (error: any) {
      console.error('Failed to change status', error);
      alert(t('failedToChangeStatus'));
    }
  };

  const handleCloseSlideOver = () => {
    setSelectedOrderDetails(null);
    setSlideOverIntent(null);
    setIsEditingDelivery(false);
  };

  const handleOpenForceEdit = () => {
    if (!selectedOrderDetails) return;
    setForceServiceFee(selectedOrderDetails.totalAmount?.toString() || '0');
    setForceDeliveryFee(selectedOrderDetails.deliveryFee?.toString() || '0');
    setIsForceEditModalOpen(true);
  };

  const handleSubmitForceEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderDetails) return;
    
    try {
      await forceEditFinancials(selectedOrderDetails.id, {
        serviceFee: parseFloat(forceServiceFee) || 0,
        deliveryFee: parseFloat(forceDeliveryFee) || 0
      });
      alert('Financials force edited successfully.');
      setIsForceEditModalOpen(false);
      await fetchData();
      handleCloseSlideOver();
    } catch (error: any) {
      console.error('Failed to force edit financials', error);
      alert(error.response?.data?.Message || error.response?.data?.message || 'Failed to force edit financials');
    }
  };

  const handleOpenAdjust = () => {
    setAdjustAmount('0');
    setAdjustType(1);
    setAdjustReason('');
    setIsAdjustModalOpen(true);
  };

  const handleSubmitAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderDetails) return;
    try {
      await adjustFinancials(selectedOrderDetails.id, {
        amount: parseFloat(adjustAmount) || 0,
        type: adjustType,
        reason: adjustReason
      });
      alert('Adjustment applied successfully.');
      setIsAdjustModalOpen(false);
      await fetchData();
      handleCloseSlideOver();
    } catch(err: any) {
      console.error('Failed to apply adjustment', err);
      alert('Failed to apply adjustment');
    }
  };

  const handleSaveDeliveryOverride = async () => {
    if (!selectedOrderDetails) return;
    try {
      await overrideDeliveryPricing(selectedOrderDetails.id, {
        deliveryFee: parseFloat(overrideFee) || 0,
        deliveryFeeStrategy: overrideStrategy
      });
      alert(t('deliveryPricingUpdated'));
      setIsEditingDelivery(false);
      
      await fetchData();
      
      // Update the currently viewed order details to refresh expected total
      // We need to re-fetch the specific order or we can just let SlideOver close.
      // Since fetchData updates the orders list, we can find it from the updated state,
      // but state updates are async. We can just close the slide over or leave it.
      // For now, let's close the slide-over or the user can reopen it.
      handleCloseSlideOver();
    } catch (error: any) {
      console.error('Failed to override delivery pricing', error);
      alert(error.response?.data?.message || t('failedToOverridePricing'));
    }
  };

  const submitSlideOverAction = async () => {
    if (!selectedOrderDetails) return;
    try {
      if (slideOverStatus !== selectedOrderDetails.status || slideOverStatus === OrderStatus.Completed || editedStartTime || editedEndTime) {
        await updateOrderStatus(
          selectedOrderDetails.id, 
          slideOverStatus, 
          undefined, 
          slideOverStatus === OrderStatus.Completed ? parseFloat(collectedAmount) : undefined,
          editedStartTime ? editedStartTime : undefined,
          editedEndTime ? editedEndTime : undefined
        );
      }
      
      if (isSuperAdmin && (selectedOrderDetails.status === OrderStatus.Pending || selectedOrderDetails.status === OrderStatus.Confirmed)) {
        if (selectedDriverId && selectedDriverId > 0) {
          await assignDriver(
            selectedOrderDetails.id, 
            selectedDriverId,
            parseFloat(dispatchDeliveryFee) || 0,
            dispatchDeliveryStrategy
          );
        }
      }
      await fetchData();
      handleCloseSlideOver();
    } catch (error: any) {
      console.error('Failed to update order', error);
      alert(t('failedToUpdateOrder'));
    }
  };
  const getCompanyName = (companyId: number) => {
    const c = companies.find(c => c.id === companyId);
    return c ? c.name : t('tenantId', { id: companyId });
  };

  const getDriverDetails = (driverId: number) => {
    if (!driverId || !Array.isArray(driverUsers)) return null;
    const d = drivers.find(dr => dr.id === driverId);
    if (!d) return t('unknownDriver');
    const u = driverUsers.find(user => user.id === d.userId);
    return u ? `${u.fullName} (${d.carType})` : t('driverIdStr', { id: driverId });
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.Pending: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case OrderStatus.Confirmed: return 'bg-blue-100 text-blue-800 border-blue-200';
      case OrderStatus.InProgress: return 'bg-purple-100 text-purple-800 border-purple-200';
      case OrderStatus.Completed: return 'bg-green-100 text-green-800 border-green-200';
      case OrderStatus.Cancelled: return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const groupedOrders = {
    Pending: orders.filter(o => o.status === OrderStatus.Pending),
    Confirmed: orders.filter(o => o.status === OrderStatus.Confirmed),
    InProgress: orders.filter(o => o.status === OrderStatus.InProgress),
    Completed: orders.filter(o => o.status === OrderStatus.Completed),
  };

  const renderKanbanColumn = (title: string, columnOrders: OrderDto[], icon: React.ReactNode, statusVal: OrderStatus) => {
    const displayedOrders = columnOrders.slice(0, 4);
    return (
    <div className="w-full flex flex-col bg-slate-50 rounded-xl p-4 border border-slate-200 h-fit md:h-full md:max-h-full">
      <div className="flex items-center justify-between mb-4 shrink-0">
        <h3 className="font-semibold text-slate-800 flex items-center">
          {icon} <span className="ms-2">{title}</span>
        </h3>
        <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">{columnOrders.length}</span>
      </div>
      <div className="overflow-y-auto overscroll-contain snap-y snap-mandatory flex flex-col gap-3 max-h-[350px] md:max-h-[calc(100vh-250px)] pb-6 pe-1 md:flex-1">
        {displayedOrders.map(order => (
          <div key={order.id} className="snap-start w-full box-border bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow relative overflow-hidden shrink-0">
            <div className="absolute top-0 start-0 w-1 h-full bg-indigo-500"></div>
            
            <div className="flex flex-wrap justify-between items-center gap-2 mb-2 ps-2">
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded flex items-center truncate max-w-[60%]">
                <Users size={12} className="me-1 shrink-0" /> <span className="truncate">{getCompanyName(order.companyId)}</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${getStatusColor(order.status)}`}>
                {t(title.toLowerCase().replace(' ', ''))} 
              </span>
            </div>
            
            <div className="ps-2 mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h4 className="font-semibold text-gray-900 truncate flex-1 min-w-0" title={order.customerName}>{order.customerName}</h4>
                <div className="flex items-center space-x-2 shrink-0">
                  <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded font-bold text-slate-800 truncate">{order.orderCode}</span>
                  <button onClick={(e) => { e.stopPropagation(); setSelectedOrderDetails(order); }} className="text-slate-400 hover:text-indigo-600 transition-colors">
                    <Info size={14} />
                  </button>
                </div>
              </div>
              
              <div className="space-y-1.5 mt-2">
                <div className="text-xs text-gray-500 flex items-start">
                  <MapPin size={14} className="me-1.5 mt-0.5 shrink-0 text-gray-400" />
                  <span className="line-clamp-2">{order.customerAddress || t('noAddressProvided')}</span>
                </div>
                <div className="text-xs text-gray-500 flex items-center">
                  <Calendar size={14} className="me-1.5 text-gray-400" />
                  <span dir="ltr">
                    {new Date(order.serviceStartsAt).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                  </span>
                </div>
                {order.latitude != null && order.longitude != null && (
                  <div className="flex items-center mt-1.5">
                    <a 
                      href={`https://maps.google.com/?q=${order.latitude},${order.longitude}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      onClick={e => e.stopPropagation()}
                      className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-xs font-semibold bg-blue-50 px-2 py-1 rounded"
                    >
                      <MapPin size={12} /> {t('viewOnMaps', 'View on Maps')}
                    </a>
                  </div>
                )}
                <div className="text-xs flex items-center mt-2 pt-2 border-t border-gray-50">
                  <Truck size={14} className={`me-1.5 ${order.driverId ? 'text-green-500' : 'text-gray-300'}`} />
                  {order.driverId ? (
                    <span className="text-green-700 font-medium">{t('assignedTo')}{getDriverDetails(order.driverId)}</span>
                  ) : (
                    <span className="text-yellow-600 font-medium italic">{t('noDriverAssigned')}</span>
                  )}
                </div>
              </div>

              <div className="flex space-x-2 mt-3">
                {!order.driverId && (order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed) && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order); }}
                    className="flex-1 py-2 text-xs font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center shadow-sm"
                  >
                    <Truck size={14} className="me-1.5" /> {t('dispatch')}
                  </button>
                )}
                {(order.status === OrderStatus.Confirmed) && order.driverId && (
                  <button 
                    onClick={() => handleStatusChange(order.id, OrderStatus.InProgress)}
                    disabled={!order.employeeIds || order.employeeIds.length === 0}
                    title={(!order.employeeIds || order.employeeIds.length === 0) ? t('cannotStartNoCrew') : t('startJob')}
                    className="flex-1 py-2 text-xs font-bold text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center shadow-sm"
                  >
                     {t('startJob')}
                  </button>
                )}
                {(order.status === OrderStatus.InProgress) && order.driverId && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order, OrderStatus.Completed); }}
                    className="flex-1 py-2 text-xs font-bold text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center shadow-sm"
                  >
                     {t('completeJob')}
                  </button>
                )}
                {(order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed) && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleCancelOrder(order.id); }}
                    className="px-3 py-2 text-xs font-bold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors flex items-center justify-center"
                    title={t('cancelOrderBtn')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {columnOrders.length === 0 && (
          <div className="text-center py-6 text-sm text-slate-400 border-2 border-dashed border-slate-200 rounded-lg bg-white/50">
            {t('noOrdersInStage')}
          </div>
        )}
        {columnOrders.length > 4 && (
          <button
            onClick={() => {
              setStatusFilter(statusVal.toString());
              setViewMode('schedule');
            }}
            className="w-full py-2 mt-2 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors border border-indigo-100"
          >
            {t('seeAllOrders', { title: t(title.toLowerCase().replace(' ', '')) })}
          </button>
        )}
      </div>
    </div>
  );
};

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col">
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Globe className="me-2 text-indigo-600" /> {t('globalOrdersDispatch')}
          </h1>
          <p className="text-gray-600 mt-1">{t('overseeTenantOrders')}</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => { setViewMode('kanban'); setStatusFilter(''); }}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${viewMode === 'kanban' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('boardView')}
            </button>
            <button
              onClick={() => setViewMode('schedule')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${viewMode === 'schedule' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('listView')}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center text-indigo-600 font-medium">{t('loadingGlobalLogistics')}</div>
      ) : viewMode === 'kanban' ? (
        <div className="flex-1 pb-4 h-[calc(100vh-200px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full h-full">
            {renderKanbanColumn(t('pending'), groupedOrders.Pending, <Clock size={18} className="text-yellow-600" />, OrderStatus.Pending)}
            {renderKanbanColumn(t('confirmed'), groupedOrders.Confirmed, <CheckCircle size={18} className="text-blue-600" />, OrderStatus.Confirmed)}
            {renderKanbanColumn(t('inProgress'), groupedOrders.InProgress, <Truck size={18} className="text-purple-600" />, OrderStatus.InProgress)}
            {renderKanbanColumn(t('completed'), groupedOrders.Completed, <CheckCircle size={18} className="text-green-600" />, OrderStatus.Completed)}
          </div>
        </div>
      ) : (
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-200px)]">
          {/* Schedule View Controls */}
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0 gap-4 flex-wrap md:flex-nowrap">
            <div className="flex items-center space-x-3 w-full max-w-2xl">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                  <Search size={16} className="text-slate-400" />
                </div>
                <input 
                  type="text" 
                  placeholder={t('searchOrdersByCodeCustomer')} 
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
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[160px]"
              >
                <option value="">{t('allStatuses')}</option>
                <option value={OrderStatus.Pending}>{t('pending')}</option>
                <option value={OrderStatus.Confirmed}>{t('confirmed')}</option>
                <option value={OrderStatus.InProgress}>{t('inProgress')}</option>
                <option value={OrderStatus.Completed}>{t('completed')}</option>
                <option value={OrderStatus.Cancelled}>{t('cancelled')}</option>
              </select>
            </div>
            
            <div className="flex bg-white p-1 rounded-lg border border-slate-300 shrink-0">
                <button onClick={() => setScheduleViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${scheduleViewMode === 'list' ? 'bg-slate-100 shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                    <List size={18} />
                </button>
                <button onClick={() => setScheduleViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${scheduleViewMode === 'card' ? 'bg-slate-100 shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                    <LayoutGrid size={18} />
                </button>
            </div>
          </div>
          
          {/* Data Table */}
          <div className={`flex-1 overflow-auto ${scheduleViewMode === 'list' ? 'hidden md:block' : 'hidden'}`}>
            <table className="w-full text-start border-collapse">
              <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('orderCode')}</th>
                  <th className="p-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('customer')}</th>
                  <th className="p-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('serviceDate')}</th>
                  <th className="p-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('status')}</th>
                  <th className="p-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('tenantDriver')}</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 text-end">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500 font-medium">{t('noOrdersFound')}</td>
                  </tr>
                ) : (
                  orders.map(order => (
                    <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 text-start"><span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded font-bold text-slate-800">{order.orderCode}</span></td>
                      <td className="p-4 text-start text-sm font-medium text-slate-700">
                        <div className="mb-1">{order.customerName}</div>
                        {order.latitude != null && order.longitude != null && (
                          <a 
                            href={`https://maps.google.com/?q=${order.latitude},${order.longitude}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-[11px] font-semibold"
                          >
                            <MapPin size={10} /> {t('viewOnMaps', 'View on Maps')}
                          </a>
                        )}
                      </td>
                      <td className="p-4 text-start text-sm text-slate-600">
                        <span dir="ltr">
                          {new Date(order.serviceStartsAt).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      </td>
                      <td className="p-4 text-start">
                         <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${getStatusColor(order.status)}`}>
                           {t((Object.keys(OrderStatus).find(key => OrderStatus[key as keyof typeof OrderStatus] === order.status) || '').toLowerCase())}
                         </span>
                      </td>
                      <td className="p-4 text-start text-sm">
                        <div className="font-semibold text-indigo-700 mb-0.5">{getCompanyName(order.companyId)}</div>
                        <div className="text-slate-500 text-xs flex items-center">
                          <Truck size={12} className="me-1" />
                          {order.driverId ? getDriverDetails(order.driverId) : t('unassigned')}
                        </div>
                      </td>
                      <td className="p-4 text-end">
                        <div className="flex items-center justify-end space-x-2">
                          {!order.driverId && (order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed) && (
                            <button onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order); }} className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-md hover:bg-indigo-700 shadow-sm transition-colors">{t('dispatch')}</button>
                          )}
                          <button 
                            onClick={() => handleOpenSlideOver(order)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                            title={t('viewDetails')}
                          >
                            <MoreHorizontal size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Cards Grid View */}
          <div className={`flex-1 overflow-auto bg-slate-50/50 p-4 ${scheduleViewMode === 'list' ? 'md:hidden' : ''}`}>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
               {orders.length === 0 ? (
                 <div className="col-span-full py-12 text-center text-slate-500 font-medium">{t('noOrdersFound')}</div>
               ) : (
                 orders.map(order => (
                    <div key={`card-${order.id}`} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-shadow flex flex-col justify-between">
                       <div className="flex justify-between items-start mb-3">
                         <div>
                            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t('orderCode')}</span>
                            <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded font-bold text-slate-800" dir="ltr">{order.orderCode}</span>
                         </div>
                         <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${getStatusColor(order.status)}`}>
                            {t((Object.keys(OrderStatus).find(key => OrderStatus[key as keyof typeof OrderStatus] === order.status) || '').toLowerCase())}
                         </span>
                       </div>
                       
                       <div className="mb-4">
                         <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t('customer')}</span>
                         <div className="text-sm font-bold text-slate-900 mb-1">{order.customerName}</div>
                         {order.latitude != null && order.longitude != null && (
                            <a 
                              href={`https://maps.google.com/?q=${order.latitude},${order.longitude}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              onClick={e => e.stopPropagation()}
                              className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-[11px] font-semibold bg-blue-50 w-max px-2 py-0.5 rounded"
                            >
                              <MapPin size={10} /> {t('viewOnMaps', 'View on Maps')}
                            </a>
                         )}
                       </div>
                       
                       <div className="grid grid-cols-2 gap-2 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                         <div>
                           <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t('tenantProvider')}</span>
                           <span className="text-xs font-semibold text-indigo-700">{getCompanyName(order.companyId)}</span>
                         </div>
                         <div>
                           <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t('assignedDriverHeader')}</span>
                           <div className="text-slate-600 text-[11px] font-medium flex items-center mt-0.5">
                             <Truck size={10} className="me-1 shrink-0 text-slate-400" />
                             <span className="truncate">{order.driverId ? getDriverDetails(order.driverId) : t('unassigned')}</span>
                           </div>
                         </div>
                       </div>
                       
                       <div className="flex justify-between items-end pt-4 border-t border-slate-100 mt-auto">
                         <div>
                           <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t('serviceDate')}</span>
                           <div className="text-xs text-slate-700 font-medium" dir="ltr">
                             {new Date(order.serviceStartsAt).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                           </div>
                         </div>
                         <div className="flex items-center space-x-2">
                           {!order.driverId && (order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed) && (
                             <button onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order); }} className="px-3 py-1.5 bg-indigo-600 text-white text-[11px] font-bold rounded-md hover:bg-indigo-700 shadow-sm transition-colors">{t('dispatch')}</button>
                           )}
                           <button 
                             onClick={() => handleOpenSlideOver(order)}
                             className="p-1.5 text-slate-600 bg-slate-100 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                             title={t('viewDetails')}
                           >
                             <MoreHorizontal size={16} />
                           </button>
                         </div>
                       </div>
                    </div>
                 ))
               )}
             </div>
          </div>
          
          {/* Enhanced Pagination Controls */}
          <div className="p-4 pb-12 md:pb-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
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



      {/* SlideOver for Order Details and Settlement */}
      <SlideOver
        widthClass="max-w-4xl"
        isOpen={!!selectedOrderDetails}
        onClose={handleCloseSlideOver}
        title={
          <div className="flex items-center space-x-3 w-full">
            <span>{t('order')} <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded text-slate-800">{selectedOrderDetails?.orderCode}</span></span>
            {selectedOrderDetails?.source === 1 && (
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded font-bold border border-indigo-100">{t('originDashboard')}</span>
            )}
            {selectedOrderDetails?.source === 2 && (
              <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded font-bold border border-emerald-100">{t('originWeb')}</span>
            )}
            {selectedOrderDetails && (
              <button 
                onClick={() => handleCopyOrderDetails(selectedOrderDetails)} 
                title={t('copyOrderDetails', 'Copy Order Details')}
                className="p-1.5 ms-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
              >
                {isCopied ? <Check size={18} className="text-green-600" /> : <Clipboard size={18} />}
              </button>
            )}
          </div>
        }
        footer={
          <div className="flex justify-end space-x-3 w-full">
            <button 
              onClick={handleCloseSlideOver} 
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {t('cancel')}
            </button>
            <button 
              onClick={submitSlideOverAction}
              className="px-6 py-2 text-sm font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
            >
              {t('confirmAndSave')}
            </button>
          </div>
        }
      >
        {selectedOrderDetails && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6 overflow-y-auto">
            
            {/* Column 1: Order Information (Read-Only Data) */}
            <div className="flex flex-col space-y-6">
            {/* Tenant Info */}
            <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 flex items-center justify-between">
              <div>
                <h4 className="text-[10px] uppercase font-bold text-indigo-400 mb-0.5 tracking-wider">{t('tenantProvider')}</h4>
                <p className="text-sm font-bold text-indigo-900">{getCompanyName(selectedOrderDetails.companyId)}</p>
              </div>
              <div className="text-end">
                <h4 className="text-[10px] uppercase font-bold text-indigo-400 mb-0.5 tracking-wider">{t('assignedDriverHeader')}</h4>
                <p className="text-sm font-bold text-indigo-900">{selectedOrderDetails.driverId ? getDriverDetails(selectedOrderDetails.driverId) : t('none')}</p>
              </div>
            </div>

            {/* Customer Info */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <h4 className="text-xs uppercase font-bold text-slate-500 mb-3 tracking-wider">{t('customerInfo')}</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">{t('name')}</span>
                  <span className="font-semibold text-gray-900">{selectedOrderDetails.customerName}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">{t('phone')}</span>
                  <a href={`tel:${selectedOrderDetails.customerPhone}`} className="font-medium text-indigo-600 hover:underline">{selectedOrderDetails.customerPhone}</a>
                </div>
                <div className="pt-2 mt-2 border-t border-slate-200">
                  <div className="text-sm text-gray-900 mb-1">{selectedOrderDetails.customerAddress}</div>
                  {(selectedOrderDetails.customerAddressUrl || (selectedOrderDetails.latitude != null && selectedOrderDetails.longitude != null)) && (
                    <a 
                      href={selectedOrderDetails.customerAddressUrl || `https://www.google.com/maps?q=${selectedOrderDetails.latitude},${selectedOrderDetails.longitude}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-xs text-purple-600 hover:underline inline-flex items-center font-medium"
                    >
                      <MapPin size={12} className="me-1" /> {t('viewOnMap')}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Timing & Notes */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">{t('startTime')}</label>
                <input 
                  type="datetime-local" 
                  value={editedStartTime}
                  onChange={(e) => setEditedStartTime(e.target.value)}
                  className="w-full text-xs font-semibold text-gray-900 bg-white border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500" 
                />
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">{t('endTime')}</label>
                <input 
                  type="datetime-local" 
                  value={editedEndTime}
                  onChange={(e) => setEditedEndTime(e.target.value)}
                  className="w-full text-xs font-semibold text-gray-900 bg-white border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500" 
                />
              </div>
            </div>
            
            {selectedOrderDetails.note && (
              <div>
                <h4 className="text-xs uppercase font-bold text-slate-500 mb-2 tracking-wider">{t('notes')}</h4>
                <p className="text-sm font-medium text-gray-900 whitespace-pre-wrap bg-slate-50 p-3 rounded-xl border border-slate-100">{selectedOrderDetails.note}</p>
              </div>
            )}

            {/* Requested Services */}
            <div>
              <h4 className="text-xs uppercase font-bold text-slate-500 mb-2 tracking-wider">{t('requestedServices')}</h4>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                {selectedOrderDetails.items && selectedOrderDetails.items.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {selectedOrderDetails.items.map(item => (
                      <div key={item.id} className="p-3 flex justify-between items-center text-sm hover:bg-slate-50 transition-colors">
                        <span className="font-medium text-gray-900">{item.serviceName} <span className="text-slate-400 ms-1">x{item.quantity}</span></span>
                        <span className="text-gray-700 font-semibold">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-sm text-center text-slate-500 italic bg-slate-50">{t('noServicesFound')}</div>
                )}
              </div>
            </div>

            {/* Delivery Pricing Override */}
            <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs uppercase font-bold text-orange-600 tracking-wider">{t('deliveryPricing')}</h4>
                {selectedOrderDetails.status !== OrderStatus.Completed && !isEditingDelivery && (
                  <button 
                    onClick={() => setIsEditingDelivery(true)}
                    className="text-xs font-semibold text-orange-600 hover:text-orange-700 bg-orange-100 px-2 py-1 rounded"
                  >
                    {t('editPricing')}
                  </button>
                )}
              </div>
              
              {isEditingDelivery ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">{t('deliveryFee')}</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={overrideFee}
                        onChange={(e) => setOverrideFee(e.target.value)}
                        className="w-full px-2 py-1 text-sm bg-white border border-orange-200 rounded focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">{t('strategy')}</label>
                      <select
                        value={overrideStrategy}
                        onChange={(e) => setOverrideStrategy(parseInt(e.target.value))}
                        className="w-full px-2 py-1 text-sm bg-white border border-orange-200 rounded focus:ring-2 focus:ring-orange-500 outline-none"
                      >
                        <option value={1}>{t('includedInService')}</option>
                        <option value={2}>{t('addedToService')}</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-2 border-t border-orange-100">
                    <button 
                      onClick={() => setIsEditingDelivery(false)}
                      className="px-3 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded hover:bg-gray-50"
                    >
                      {t('cancel')}
                    </button>
                    <button 
                      onClick={handleSaveDeliveryOverride}
                      className="px-3 py-1 text-xs font-medium text-white bg-orange-500 rounded hover:bg-orange-600"
                    >
                      {t('saveChanges')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">{t('feeAmount')}</span>
                    <span className="text-sm font-semibold text-gray-900">${(selectedOrderDetails.deliveryFee || 0).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">{t('strategy')}</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {selectedOrderDetails.deliveryFeeStrategy === 2 ? t('addedToService') : t('includedInService')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            </div>

            {/* Column 2: Operations & Actions (Interactive Forms) */}
            <div className="flex flex-col space-y-6 border-s border-gray-200 ps-6">
              {/* SuperAdmin Failsafe */}
            {isSuperAdmin && (
              <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs uppercase font-bold text-red-600 tracking-wider">SuperAdmin Failsafe</h4>
                    <p className="text-[10px] text-red-500 mt-1">Directly modify the Service Fee and Delivery Fee math.</p>
                  </div>
                  <button
                    onClick={handleOpenForceEdit}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-red-600 rounded shadow-sm hover:bg-red-700 transition-colors"
                  >
                    Force Edit Financials
                  </button>
                </div>
              </div>
            )}

            {/* Status & Settlement Module */}
            <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100">
              <h4 className="text-xs uppercase font-bold text-indigo-600 mb-3 tracking-wider flex items-center">
                {t('orderStatusSettlement')}
              </h4>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('changeStatus')}</label>
                <select
                  value={slideOverStatus}
                  onChange={(e) => {
                    const newStatus = e.target.value as OrderStatus;
                    setSlideOverStatus(newStatus);
                    if (newStatus === OrderStatus.Completed) {
                      let expectedTotal = selectedOrderDetails.totalAmount || 0;
                      if (selectedOrderDetails.deliveryFeeStrategy === 2) {
                        expectedTotal += (selectedOrderDetails.deliveryFee || 0);
                      }
                      setCollectedAmount(expectedTotal.toString());
                    }
                  }}
                  className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium text-gray-900 shadow-sm"
                >
                  <option value={OrderStatus.Pending}>{t('pending')}</option>
                  <option value={OrderStatus.Confirmed}>{t('confirmed')}</option>
                  <option value={OrderStatus.InProgress}>{t('inProgress')}</option>
                  <option value={OrderStatus.Completed}>{t('completed')}</option>
                  <option value={OrderStatus.Cancelled}>{t('cancelled')}</option>
                </select>
              </div>

              {/* Smooth Expansion for Completed Status */}
              <div 
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  slideOverStatus === OrderStatus.Completed ? 'max-h-[300px] opacity-100 mt-4' : 'max-h-0 opacity-0'
                }`}
              >
                <div className="bg-white rounded-lg p-4 shadow-sm border border-indigo-100">
                  <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                    <span className="text-sm font-semibold text-gray-600">{t('expectedTotal')}</span>
                    <span className="text-lg font-bold text-indigo-700">
                      ${selectedOrderDetails.totalAmount?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-1.5">{t('finalAmountCollected')}</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                        <DollarSign size={16} className="text-indigo-400" />
                      </div>
                      <input 
                        type="number" 
                        step="0.01" 
                        min="0"
                        required={slideOverStatus === OrderStatus.Completed}
                        value={collectedAmount}
                        onChange={(e) => setCollectedAmount(e.target.value)}
                        className="ps-10 pe-4 py-2 w-full border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-gray-900 bg-indigo-50/30"
                        placeholder="0.00"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">{t('enterExactCash')}</p>
                  </div>
                </div>

                {isSuperAdmin && (
                  <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 mt-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="text-xs uppercase font-bold text-orange-600 tracking-wider">Financial Adjustment</h4>
                        <p className="text-[10px] text-orange-500 mt-1">Apply debits/credits post-completion.</p>
                      </div>
                      <button onClick={handleOpenAdjust} className="px-3 py-1.5 text-xs font-bold text-white bg-orange-600 rounded hover:bg-orange-700">
                        Apply Adjustment
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Driver Assignment (SuperAdmin Only) */}
            {isSuperAdmin && (selectedOrderDetails.status === OrderStatus.Pending || selectedOrderDetails.status === OrderStatus.Confirmed) ? (
              <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100 mt-4">
                <h4 className="text-xs uppercase font-bold text-indigo-600 mb-4 tracking-wider flex items-center">
                  <Truck size={16} className="me-1.5" /> {t('assignDriver', 'Assign Driver')}
                </h4>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('selectAvailableDriver', 'Select Available Driver')}</label>
                  <select 
                    required 
                    value={selectedDriverId} 
                    onChange={e => setSelectedDriverId(parseInt(e.target.value))}
                    className="w-full px-4 py-3 bg-white border border-indigo-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  >
                    <option value={0} disabled>{t('selectDriverOption', 'Select a driver...')}</option>
                    {drivers.map(driver => {
                      const user = driverUsers.find(u => u.id === driver.userId);
                      return (
                        <option key={driver.id} value={driver.id}>
                          {user ? user.fullName : `Driver #${driver.id}`} - {driver.carType} ({driver.numberOfPassengers} pax)
                        </option>
                      );
                    })}
                  </select>
                </div>
                
                <div className="mb-4 pt-4 border-t border-indigo-100">
                  <h5 className="text-xs font-semibold text-indigo-700 mb-2">{t('deliveryPricing', 'Delivery Pricing')}</h5>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">{t('deliveryFee', 'Delivery Fee')}</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={dispatchDeliveryFee}
                        onChange={(e) => setDispatchDeliveryFee(e.target.value)}
                        className="w-full px-2 py-1 text-sm bg-white border border-indigo-200 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">{t('strategy', 'Strategy')}</label>
                      <select
                        value={dispatchDeliveryStrategy}
                        onChange={(e) => setDispatchDeliveryStrategy(parseInt(e.target.value))}
                        className="w-full px-2 py-1 text-sm bg-white border border-indigo-200 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value={1}>{t('includedInService', 'Included in Service Price')}</option>
                        <option value={2}>{t('addedToService', 'Added to Service Price')}</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              isSuperAdmin && selectedOrderDetails.driverId && (
                <div className="mt-4">
                  <h4 className="text-xs uppercase font-bold text-slate-500 mb-2 tracking-wider">{t('assignedDriver', 'Assigned Driver')}</h4>
                  <div className="flex items-center p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
                    <Truck size={16} className="text-indigo-600 me-3" />
                    <span className="text-sm font-semibold text-gray-900">{getDriverDetails(selectedOrderDetails.driverId)}</span>
                  </div>
                </div>
              )
            )}

            {/* Assigned Crew */}
            {selectedOrderDetails.crew && selectedOrderDetails.crew.length > 0 && (
              <div>
                <h4 className="text-xs uppercase font-bold text-slate-500 mb-2 tracking-wider">{t('assignedCrew')} ({selectedOrderDetails.crew.length})</h4>
                <div className="space-y-2">
                  {selectedOrderDetails.crew.map((member) => (
                    <div key={member.employeeId} className="flex justify-between items-center p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
                      <span className="text-sm font-semibold text-gray-900">{member.name}</span>
                      <div className="flex space-x-3 text-indigo-600">
                        <a href={`tel:${member.phoneNumber}`} className="hover:text-indigo-800 transition-colors" title={member.phoneNumber}>
                          <Phone size={16} />
                        </a>
                        {member.employeeAddressUrl ? (
                          <a href={member.employeeAddressUrl} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-800 transition-colors" title="Location">
                            <MapPin size={16} />
                          </a>
                        ) : (
                          <span className="text-indigo-300" title="No location"><MapPin size={16} /></span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </div>
          </div>
        )}
      </SlideOver>

      {/* Force Edit Modal */}
      {isForceEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 m-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Force Edit Financials</h3>
            <form onSubmit={handleSubmitForceEdit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Service Fee</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-red-500 focus:border-red-500"
                    value={forceServiceFee}
                    onChange={(e) => setForceServiceFee(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Fee</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-red-500 focus:border-red-500"
                    value={forceDeliveryFee}
                    onChange={(e) => setForceDeliveryFee(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsForceEditModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjustment Modal */}
      {isAdjustModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 m-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Apply Financial Adjustment</h3>
            <form onSubmit={handleSubmitAdjust}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adjustment Type</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={adjustType}
                    onChange={(e) => setAdjustType(parseInt(e.target.value))}
                  >
                    <option value={1}>Addition (Charge More)</option>
                    <option value={2}>Deduction (Customer Underpaid)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="e.g. Driver negotiated lower fee"
                    required
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setIsAdjustModalOpen(false)} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm text-white bg-orange-600 rounded-lg">Apply Adjustment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalOrders;
