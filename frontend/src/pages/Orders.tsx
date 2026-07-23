import React, { useEffect, useState } from 'react';
import { HubConnectionBuilder } from '@microsoft/signalr';
import { playNotificationSound } from '../utils/sound';
import { useAuth } from '../context/AuthContext';
import { getTenantOrders, createManualOrder, assignCrew, updateOrderStatus } from '../api/orders';
import { getCompanyServices } from '../api/services';
import { getCompanyEmployees } from '../api/employees';
import { getCities } from '../api/cities';
import type { CityDto } from '../api/cities';
import type { CompanyService } from '../types/service';
import type { CompanyEmployee } from '../types/employee';
import { OrderStatus } from '../types/order';
import type { OrderDto, CreateOrderDto, OrderItemDto } from '../types/order';
import { Plus, Clock, CheckCircle, Truck, X, Calendar, Info, MapPin, Phone, DollarSign, Users, Search, MoreHorizontal, List, LayoutGrid, Clipboard, Check } from 'lucide-react';
import SlideOver from '../components/SlideOver';
import { useTranslation } from 'react-i18next';
import { usePersistentViewMode } from '../hooks/usePersistentViewMode';

const Orders: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const companyId = user?.companyId;

  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);

  // View & Pagination State
  const [viewMode, setViewMode] = usePersistentViewMode<'kanban' | 'schedule'>('orders-view-mode', 'kanban');
  const [scheduleViewMode, setScheduleViewMode] = usePersistentViewMode<'list' | 'card'>('orders-schedule-view-mode', 'card');
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [totalPages, setTotalPages] = useState(1);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cities, setCities] = useState<CityDto[]>([]);
  const [services, setServices] = useState<CompanyService[]>([]);
  const [employees, setEmployees] = useState<CompanyEmployee[]>([]);
  
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assigningOrderId, setAssigningOrderId] = useState<number | null>(null);
  const [selectedCrewIds, setSelectedCrewIds] = useState<number[]>([]);
  const [assignDeliveryFee, setAssignDeliveryFee] = useState<string>('0');
  const [assignDeliveryFeeStrategy, setAssignDeliveryFeeStrategy] = useState<number>(1);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<OrderDto | null>(null);
  const [slideOverIntent, setSlideOverIntent] = useState<string | null>(null);

  const handleOpenSlideOver = (order: OrderDto, intent?: string) => {
    setSelectedOrderDetails(order);
    setSlideOverIntent(intent || null);
  };
  
  // SlideOver State
  const [slideOverStatus, setSlideOverStatus] = useState<OrderStatus>(OrderStatus.Pending);
  const [collectedAmount, setCollectedAmount] = useState<string>('');
  const [editedStartTime, setEditedStartTime] = useState<string>('');
  const [editedEndTime, setEditedEndTime] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);

  const generateOrderSummary = (order: OrderDto, userRole: string) => {
    const isAdmin = userRole === 'Admin' || userRole === 'CompanyAdmin';
    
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
    
    if (isAdmin) {
      summary += `\n*التوصيل مشمول:* ${order.deliveryIncluded ? 'نعم' : 'لا'}\n`;
    }
    
    if (order.employeeIds && order.employeeIds.length > 0) {
      summary += `\n*فريق العمل (Crew):*\n`;
      order.employeeIds.forEach(empId => {
        const emp = employees.find(e => e.id === empId);
        if (emp) {
          summary += `- ${emp.firstName} ${emp.lastName} - ${emp.phoneNumber}\n`;
          if (emp.employeeAddressUrl) {
            summary += `  الخريطة: ${emp.employeeAddressUrl}\n`;
          }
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

  useEffect(() => {
    if (selectedOrderDetails) {
      setSlideOverStatus(slideOverIntent as OrderStatus || selectedOrderDetails.status);
      let expectedTotal = selectedOrderDetails.totalAmount || 0;
      if (selectedOrderDetails.deliveryFeeStrategy === 2) {
        expectedTotal += (selectedOrderDetails.deliveryFee || 0);
      }
      setCollectedAmount(expectedTotal.toString());
      
      setSelectedCrewIds(selectedOrderDetails.employeeIds || []);
      setAssignDeliveryFee(selectedOrderDetails.deliveryFee?.toString() || '0');
      setAssignDeliveryFeeStrategy(selectedOrderDetails.deliveryFeeStrategy || 1);

      const formatToLocalDatetime = (isoString: string) => {
         if (!isoString) return '';
         const date = new Date(isoString);
         const pad = (n: number) => n.toString().padStart(2, '0');
         return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
      };
      
      setEditedStartTime(formatToLocalDatetime(selectedOrderDetails.serviceStartsAt));
      setEditedEndTime(formatToLocalDatetime(selectedOrderDetails.serviceEndsAt));
    }
  }, [selectedOrderDetails, slideOverIntent]);
  
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    customerAddressUrl: '',
    cityId: 0,
    serviceStartsAt: '',
    serviceEndsAt: '',
    note: '',
  });

  const [selectedServices, setSelectedServices] = useState<{serviceId: number, quantity: number, price: number}[]>([]);

  const fetchInitialData = async () => {
    if (!companyId) return;
    try {
      setLoading(true);
      const params = {
        pageNumber: page,
        pageSize: viewMode === 'kanban' ? 50 : 10,
        searchTerm: searchTerm || undefined,
        status: statusFilter || undefined
      };
      const ordersData = await getTenantOrders(companyId, params);
      setOrders(ordersData.items || []);
      setTotalPages(ordersData.totalPages || 1);

      const [citiesData, servicesData, employeesData] = await Promise.all([
        getCities(),
        getCompanyServices(companyId),
        getCompanyEmployees(companyId)
      ]);
      setCities(citiesData);
      setServices(servicesData);
      setEmployees(employeesData);
      if (citiesData.length > 0) setFormData(prev => ({ ...prev, cityId: citiesData[0].id }));
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, [companyId, page, viewMode, statusFilter, searchTerm]);

  useEffect(() => {
    if (!companyId) return;
    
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
          console.log('Connected to SignalR hub in Company Orders');
          
          // 1. Existing Listener: New Orders
          connection.on('ReceiveNewOrder', (newOrder: OrderDto) => {
            if (newOrder.companyId === companyId) {
              setOrders(prevOrders => {
                if (prevOrders.find(o => o.id === newOrder.id)) return prevOrders;
                playNotificationSound();
                return [newOrder, ...prevOrders];
              });
            }
          });

          // 2. NEW Listener: Surgical State Patching
          connection.on('OrderUpdated', (updatedOrder: OrderDto) => {
            if (updatedOrder.companyId === companyId) {
              setOrders(prevOrders =>
                prevOrders.map(order =>
                  order.id === updatedOrder.id ? updatedOrder : order
                )
              );
            }
          });

        } else {
          // Component unmounted while we were awaiting connection.start()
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
      // Explicitly unbind listeners to prevent duplication
      connection.off('ReceiveNewOrder');
      connection.off('OrderUpdated');
      // Unconditionally stop to prevent orphaned 'Connecting' sockets
      connection.stop();
    };
  }, [companyId]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchTerm(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData({
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      customerAddressUrl: '',
      cityId: cities.length > 0 ? cities[0].id : 0,
      serviceStartsAt: '',
      serviceEndsAt: '',
      note: '',
    });
    setSelectedServices([]);
  };

  const handleOpenAssignModal = (order: OrderDto) => {
    setAssigningOrderId(order.id);
    setSelectedCrewIds(order.employeeIds || []);
    setAssignDeliveryFee(order.deliveryFee?.toString() || '0');
    setAssignDeliveryFeeStrategy(order.deliveryFeeStrategy || 1);
    setIsAssignModalOpen(true);
  };

  const handleCloseAssignModal = () => {
    setIsAssignModalOpen(false);
    setAssigningOrderId(null);
  };

  const toggleCrewSelection = (empId: number) => {
    if (selectedCrewIds.includes(empId)) {
      setSelectedCrewIds(selectedCrewIds.filter(id => id !== empId));
    } else {
      setSelectedCrewIds([...selectedCrewIds, empId]);
    }
  };

  const submitAssignCrew = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    const orderId = selectedOrderDetails?.id;
    if (!orderId || !companyId) return;
    try {
      await assignCrew(
        orderId, 
        selectedCrewIds, 
        parseFloat(assignDeliveryFee) || 0, 
        assignDeliveryFeeStrategy
      );
      await fetchInitialData();
      
      // Update selected order details to reflect new crew visually without closing
      const updatedOrder = orders.find(o => o.id === orderId);
      if (updatedOrder) {
        setSelectedOrderDetails(updatedOrder);
      } else {
        // Fallback: wait for the next render loop or close it
        handleCloseSlideOver();
      }
    } catch (error: any) {
      console.error('Failed to assign crew', error);
      const backendMsg = error.response?.data?.message || error.response?.data?.Message;
      alert(backendMsg || t('crewAlreadyAssigned'));
    }
  };

  const handleCloseSlideOver = () => {
    setSelectedOrderDetails(null);
    setSlideOverIntent(null);
  };

  const submitSlideOverAction = async () => {
    if (!selectedOrderDetails || !companyId) return;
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
      
      if (selectedOrderDetails.status === OrderStatus.Pending || selectedOrderDetails.status === OrderStatus.Confirmed) {
        await assignCrew(
          selectedOrderDetails.id, 
          selectedCrewIds, 
          parseFloat(assignDeliveryFee) || 0, 
          assignDeliveryFeeStrategy
        );
      }
      await fetchInitialData();
      handleCloseSlideOver();
    } catch (error: any) {
      console.error('Failed to update order', error);
      alert(t('failedToUpdateOrder'));
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!companyId) return;
    const reason = window.prompt(t('cancelOrderPrompt'));
    if (reason === null) return; // Cancelled prompt
    
    try {
      await updateOrderStatus(orderId, OrderStatus.Cancelled, reason);
      await fetchInitialData();
    } catch (error: any) {
      console.error('Failed to cancel order', error);
      alert(t('failedToCancelOrder'));
    }
  };

  const handleServiceToggle = (svc: CompanyService) => {
    const existing = selectedServices.find(s => s.serviceId === svc.id);
    if (existing) {
      setSelectedServices(selectedServices.filter(s => s.serviceId !== svc.id));
    } else {
      setSelectedServices([...selectedServices, { serviceId: svc.id, quantity: 1, price: svc.price }]);
    }
  };

  const updateServiceQuantity = (serviceId: number, quantity: number) => {
    setSelectedServices(selectedServices.map(s => s.serviceId === serviceId ? { ...s, quantity } : s));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    if (selectedServices.length === 0) {
      alert(t('selectAtLeastOneService'));
      return;
    }

    try {
      const payload: CreateOrderDto = {
        ...formData,
        customerAddressUrl: formData.customerAddressUrl || undefined,
        note: formData.note || undefined,
        companyId,
        serviceStartsAt: new Date(formData.serviceStartsAt).toISOString(),
        serviceEndsAt: new Date(formData.serviceEndsAt).toISOString(),
        items: selectedServices.map(s => ({ 
          companyServiceId: s.serviceId, 
          quantity: s.quantity, 
          price: s.price 
        })) as unknown as OrderItemDto[]
      };
      
      await createManualOrder(payload);
      handleCloseModal();
      
      await fetchInitialData();
    } catch (error) {
      console.error('Failed to create order', error);
      alert(t('failedToCreateOrderAlert'));
    }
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
          <div key={order.id} onClick={() => handleOpenSlideOver(order)} className="snap-start w-full box-border bg-white p-4 rounded-lg shadow-sm border border-slate-100 hover:shadow-md transition-shadow cursor-pointer shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded font-bold text-slate-800 truncate">{order.orderCode}</span>
                <button onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order); }} className="text-slate-400 hover:text-purple-600 transition-colors shrink-0">
                  <Info size={14} />
                </button>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${getStatusColor(order.status)}`}>
                {t(title.toLowerCase().replace(' ', ''))}
              </span>
            </div>
            <h4 className="font-semibold text-gray-900 truncate" title={order.customerName}>{order.customerName}</h4>
            <div className="text-xs text-gray-500 flex items-center gap-1">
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
            {(order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed) && (
              <div className="flex space-x-2 mt-3">
                <button 
                  onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order); }}
                  className="flex-1 py-1.5 text-xs font-semibold text-purple-600 border border-purple-200 rounded-md hover:bg-purple-50 transition-colors"
                >
                  {order.employeeIds && order.employeeIds.length > 0 ? t('editCrew') : t('assignCrew')}
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleCancelOrder(order.id); }}
                  className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-md hover:bg-red-50 transition-colors"
                  title={t('cancelOrderBtn')}
                >
                  <X size={14} />
                </button>
              </div>
            )}
            {(order.status === OrderStatus.InProgress) && (
              <div className="flex space-x-2 mt-3">
                <button 
                  onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order, OrderStatus.Completed); }}
                  className="flex-1 py-1.5 text-xs font-bold text-green-700 bg-green-100 rounded-lg hover:bg-green-200 transition-colors flex items-center justify-center border border-green-200"
                >
                  <CheckCircle size={14} className="me-1.5" /> {t('completeJob')}
                </button>
              </div>
            )}
          </div>
        ))}
        {columnOrders.length === 0 && (
          <div className="text-center py-6 text-sm text-slate-400 border-2 border-dashed border-slate-200 rounded-lg">
            {t('noOrders')}
          </div>
        )}
        {columnOrders.length > 4 && (
          <button
            onClick={() => {
              setStatusFilter(statusVal.toString());
              setViewMode('schedule');
            }}
            className="w-full py-2 mt-2 text-xs font-semibold text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors border border-purple-100"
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
          <h1 className="text-2xl font-bold text-gray-900">{t('tenantOrders')}</h1>
          <p className="text-gray-600 mt-1">{t('manageTenantOrders')}</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => { setViewMode('kanban'); setStatusFilter(''); }}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${viewMode === 'kanban' ? 'bg-white text-purple-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('boardView')}
            </button>
            <button
              onClick={() => setViewMode('schedule')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${viewMode === 'schedule' ? 'bg-white text-purple-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('listView')}
            </button>
          </div>
          <button
            onClick={handleOpenModal}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center shadow hover:bg-purple-700 transition-colors font-medium text-sm"
          >
            <Plus size={18} className="me-1" /> {t('createOrder')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center text-purple-600">{t('loadingOrders')}</div>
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
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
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
                  className="ps-10 pe-4 py-2 w-full bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={e => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 min-w-[160px]"
              >
                <option value="">{t('allStatuses')}</option>
                <option value={OrderStatus.Pending}>{t('pending')}</option>
                <option value={OrderStatus.Confirmed}>{t('confirmed')}</option>
                <option value={OrderStatus.InProgress}>{t('inProgress')}</option>
                <option value={OrderStatus.Completed}>{t('completed')}</option>
                <option value={OrderStatus.Cancelled}>{t('cancelled')}</option>
              </select>
            </div>
            <div className="ms-4 flex bg-slate-200 p-1 rounded-lg border border-slate-300">
              <button onClick={() => setScheduleViewMode('list')} title="List View" className={`p-1.5 rounded-md transition-colors ${scheduleViewMode === 'list' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:text-slate-700'}`}>
                <List size={18} />
              </button>
              <button onClick={() => setScheduleViewMode('card')} title="Card View" className={`p-1.5 rounded-md transition-colors ${scheduleViewMode === 'card' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:text-slate-700'}`}>
                <LayoutGrid size={18} />
              </button>
            </div>
          </div>
          
          {/* Data Table */}
          <div className="flex-1 overflow-auto p-4">
            <table className={`w-full text-start border-collapse ${scheduleViewMode === 'list' ? 'hidden md:table' : 'hidden'}`}>
              <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('orderCode')}</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('customer')}</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('serviceDate')}</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('status')}</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">{t('crewDriver')}</th>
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
                      <td className="p-4"><span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded font-bold text-slate-800">{order.orderCode}</span></td>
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
                      <td className="p-4 text-sm text-slate-600">
                        <span dir="ltr">
                          {new Date(order.serviceStartsAt).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      </td>
                      <td className="p-4">
                         <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${getStatusColor(order.status)}`}>
                           {t((Object.keys(OrderStatus).find(key => OrderStatus[key as keyof typeof OrderStatus] === order.status) || '').toLowerCase())}
                         </span>
                      </td>
                      <td className="p-4 text-sm">
                        <div className="flex flex-col space-y-1">
                          {order.crew && order.crew.length > 0 ? (
                            <div className="flex items-center text-slate-700">
                              <Users size={12} className="me-1.5" />
                              <span className="font-medium">{t('countAssigned', { count: order.crew.length })}</span>
                            </div>
                          ) : (
                            <div className="flex items-center text-slate-400 italic">
                              <Users size={12} className="me-1.5" />
                              <span>{t('noCrew')}</span>
                            </div>
                          )}
                          <div className="text-xs flex items-center text-slate-500">
                            <Truck size={12} className={`me-1.5 ${order.driverId ? 'text-indigo-500' : ''}`} />
                            {order.driverId ? t('driverDispatched') : t('noDriver')}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-end">
                        <div className="flex items-center justify-end space-x-2">
                          {(order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed) && (
                            <button onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order); }} className="px-3 py-1.5 bg-purple-600 text-white text-xs font-bold rounded-md hover:bg-purple-700 shadow-sm transition-colors">
                              {order.employeeIds && order.employeeIds.length > 0 ? t('editCrew') : t('assignCrew')}
                            </button>
                          )}
                          <button 
                            onClick={() => handleOpenSlideOver(order)}
                            className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-md transition-colors"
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

            <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${scheduleViewMode === 'list' ? 'md:hidden' : ''}`}>
              {orders.length === 0 ? (
                 <div className="col-span-full py-12 text-center text-slate-500 font-medium">{t('noOrdersFound')}</div>
              ) : (
                 orders.map(order => (
                   <div key={`card-${order.id}`} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-purple-300 hover:shadow-md transition-all bg-white">
                     <div className="flex justify-between items-start mb-3">
                       <div>
                         <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('orderCode')}</span>
                         <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded font-bold text-slate-800" dir="ltr">{order.orderCode}</span>
                       </div>
                       <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${getStatusColor(order.status)}`}>
                         {t((Object.keys(OrderStatus).find(key => OrderStatus[key as keyof typeof OrderStatus] === order.status) || '').toLowerCase())}
                       </span>
                     </div>
                     
                     <div className="mb-4">
                       <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('customer')}</span>
                       <div className="text-sm font-medium text-slate-700">{order.customerName}</div>
                       {order.latitude != null && order.longitude != null && (
                         <a 
                           href={`https://maps.google.com/?q=${order.latitude},${order.longitude}`} 
                           target="_blank" 
                           rel="noopener noreferrer"
                           onClick={e => e.stopPropagation()}
                           className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-[11px] font-semibold mt-1"
                         >
                           <MapPin size={10} /> {t('viewOnMaps', 'View on Maps')}
                         </a>
                       )}
                     </div>

                     <div className="mb-4">
                        <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('crewDriver')}</span>
                        <div className="flex flex-col space-y-1">
                           {order.crew && order.crew.length > 0 ? (
                             <div className="flex items-center text-slate-700 text-sm">
                               <Users size={12} className="me-1.5" />
                               <span className="font-medium">{t('countAssigned', { count: order.crew.length })}</span>
                             </div>
                           ) : (
                             <div className="flex items-center text-slate-400 italic text-sm">
                               <Users size={12} className="me-1.5" />
                               <span>{t('noCrew')}</span>
                             </div>
                           )}
                           <div className="text-xs flex items-center text-slate-500">
                             <Truck size={12} className={`me-1.5 ${order.driverId ? 'text-indigo-500' : ''}`} />
                             {order.driverId ? t('driverDispatched') : t('noDriver')}
                           </div>
                         </div>
                     </div>

                     <div className="flex justify-between items-end mt-2 pt-4 border-t border-slate-100">
                       <div>
                         <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('serviceDate')}</span>
                         <span className="text-sm font-bold text-slate-600" dir="ltr">
                           {new Date(order.serviceStartsAt).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                         </span>
                       </div>
                       <div className="flex items-center justify-end space-x-2">
                         {(order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed) && (
                           <button onClick={(e) => { e.stopPropagation(); handleOpenSlideOver(order); }} className="px-3 py-1.5 bg-purple-600 text-white text-xs font-bold rounded-md hover:bg-purple-700 shadow-sm transition-colors">
                             {order.employeeIds && order.employeeIds.length > 0 ? t('editCrew') : t('assignCrew')}
                           </button>
                         )}
                         <button 
                           onClick={() => handleOpenSlideOver(order)}
                           className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-md transition-colors"
                           title={t('viewDetails')}
                         >
                           <MoreHorizontal size={18} />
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

      {/* Manual Order Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto flex flex-col">
            <div className="flex justify-between items-center px-6 py-4 bg-slate-50 border-b border-slate-100">
              <h3 className="text-lg font-bold text-gray-900">{t('createManualOrder')}</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-700 border-b pb-2">{t('customerDetails')}</h4>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('customerName')}</label>
                    <input type="text" required value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('phoneNumber')}</label>
                    <input type="text" required value={formData.customerPhone} onChange={e => setFormData({...formData, customerPhone: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('city')}</label>
                    <select required value={formData.cityId} onChange={e => setFormData({...formData, cityId: parseInt(e.target.value)})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500 bg-white">
                      <option value={0} disabled>{t('selectCity')}</option>
                      {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('address')}</label>
                    <input type="text" required value={formData.customerAddress} onChange={e => setFormData({...formData, customerAddress: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('addressLocationUrl')}</label>
                    <input type="url" value={formData.customerAddressUrl} onChange={e => setFormData({...formData, customerAddressUrl: e.target.value})} placeholder="https://maps.google.com/..." className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('notesOptional')}</label>
                    <textarea rows={2} value={formData.note} onChange={e => setFormData({...formData, note: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-700 border-b pb-2">{t('scheduleServices')}</h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('startsAt')}</label>
                      <input type="datetime-local" required value={formData.serviceStartsAt} onChange={e => setFormData({...formData, serviceStartsAt: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('endsAt')}</label>
                      <input type="datetime-local" required value={formData.serviceEndsAt} onChange={e => setFormData({...formData, serviceEndsAt: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t('availableServices')}</label>
                    <div className="max-h-48 overflow-y-auto space-y-2 pe-2">
                      {services.map(svc => {
                        const isSelected = selectedServices.some(s => s.serviceId === svc.id);
                        return (
                          <div key={svc.id} className={`border rounded-md w-full transition-colors ${isSelected ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}>
                            <label className="flex flex-row items-center justify-between p-3 cursor-pointer w-full gap-4">
                              <div className="flex flex-col flex-1">
                                <span className="block text-sm font-medium text-gray-900">{svc.serviceName}</span>
                                <span className="block text-xs text-gray-500">${svc.price}</span>
                              </div>
                              <div className="flex items-center gap-4 shrink-0">
                                {isSelected && (
                                  <div className="flex items-center shrink-0" onClick={e => e.preventDefault()}>
                                    <label className="text-xs text-gray-500 me-2">{t('qty')}</label>
                                    <input 
                                      type="number" min="1" 
                                      value={selectedServices.find(s => s.serviceId === svc.id)?.quantity || 1}
                                      onChange={e => updateServiceQuantity(svc.id, parseInt(e.target.value))}
                                      className="w-16 px-2 py-1 text-sm border border-gray-300 rounded"
                                    />
                                  </div>
                                )}
                                <input type="checkbox" checked={isSelected} onChange={() => handleServiceToggle(svc)} className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded shrink-0" />
                              </div>
                            </label>
                          </div>
                        );
                      })}
                      {services.length === 0 && <p className="text-sm text-red-500">{t('noServicesCreated')}</p>}
                    </div>
                  </div>

                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none">
                  {t('cancel')}
                </button>
                <button type="submit" disabled={services.length === 0 || selectedServices.length === 0} className="px-6 py-2 text-sm font-medium text-white bg-purple-600 border border-transparent rounded-md hover:bg-purple-700 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">
                  {t('createOrder')}
                </button>
              </div>
            </form>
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

            </div>

            {/* Column 2: Operations & Actions (Interactive Forms) */}
            <div className="flex flex-col space-y-6 border-s border-gray-200 ps-6">
              {/* Status & Settlement Module */}
            <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100">
              <h4 className="text-xs uppercase font-bold text-indigo-600 mb-3 tracking-wider flex items-center">
                {t('orderStatusSettlement')}
              </h4>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('status')}</label>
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
                  disabled={selectedOrderDetails.status === OrderStatus.Completed || selectedOrderDetails.status === OrderStatus.Cancelled}
                >
                  <option value={selectedOrderDetails.status}>
                    {selectedOrderDetails.status === OrderStatus.Pending && t('pending')}
                    {selectedOrderDetails.status === OrderStatus.Confirmed && t('confirmed')}
                    {selectedOrderDetails.status === OrderStatus.InProgress && t('inProgress')}
                    {selectedOrderDetails.status === OrderStatus.Completed && t('completed')}
                    {selectedOrderDetails.status === OrderStatus.Cancelled && t('cancelled')}
                  </option>
                  {selectedOrderDetails.status !== OrderStatus.Cancelled && selectedOrderDetails.status !== OrderStatus.Completed && (
                    <option value={OrderStatus.Cancelled}>{t('cancelOrder')}</option>
                  )}
                </select>
                <p className="text-xs text-slate-500 mt-1">{t('companyAdminCancelNotice')}</p>
              </div>

              {/* Settlement Info (Only visible if already completed) */}
              <div 
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  selectedOrderDetails.status === OrderStatus.Completed ? 'max-h-[300px] opacity-100 mt-4' : 'max-h-0 opacity-0'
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
                    <div className="text-lg font-bold text-green-700 flex items-center">
                      <DollarSign size={20} className="me-1 text-green-600" />
                      {selectedOrderDetails.collectedAmount?.toFixed(2) || selectedOrderDetails.totalAmount?.toFixed(2) || '0.00'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Crew Assignment */}
            {(selectedOrderDetails.status === OrderStatus.Pending || selectedOrderDetails.status === OrderStatus.Confirmed) ? (
              <div className="bg-purple-50/50 p-5 rounded-xl border border-purple-100">
                <h4 className="text-xs uppercase font-bold text-purple-600 mb-4 tracking-wider flex items-center">
                  <Users size={16} className="me-1.5" /> {t('assignCleaningCrew', 'Assign Cleaning Crew')}
                </h4>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('selectEmployees', 'Select Employees')}</label>
                  <div className="max-h-60 overflow-y-auto space-y-2 border border-purple-200 bg-white rounded-md p-2">
                    {employees.filter(e => e.isActive && e.permitActive).map(emp => (
                      <label key={emp.id} className="flex items-center space-x-3 p-2 hover:bg-slate-50 rounded cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={selectedCrewIds.includes(emp.id)}
                          onChange={() => toggleCrewSelection(emp.id)}
                          className="h-4 w-4 text-purple-600 rounded border-gray-300 focus:ring-purple-500" 
                        />
                        <span className="text-sm font-medium text-gray-900">{emp.firstName} {emp.lastName} <span className="text-xs text-gray-500 ms-1">({emp.employeeCode})</span></span>
                      </label>
                    ))}
                    {employees.filter(e => e.isActive && e.permitActive).length === 0 && (
                      <p className="text-sm text-red-500 text-center py-4">{t('noActiveEmployeesPermit')}</p>
                    )}
                  </div>
                </div>
                
                <div className="mb-4 pt-4 border-t border-purple-100">
                  <h5 className="text-xs font-semibold text-purple-700 mb-2">{t('deliveryPricing', 'Delivery Pricing')}</h5>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">{t('deliveryFee', 'Delivery Fee')}</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={assignDeliveryFee}
                        onChange={(e) => setAssignDeliveryFee(e.target.value)}
                        className="w-full px-2 py-1 text-sm bg-white border border-purple-200 rounded focus:ring-2 focus:ring-purple-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">{t('strategy', 'Strategy')}</label>
                      <select
                        value={assignDeliveryFeeStrategy}
                        onChange={(e) => setAssignDeliveryFeeStrategy(parseInt(e.target.value))}
                        className="w-full px-2 py-1 text-sm bg-white border border-purple-200 rounded focus:ring-2 focus:ring-purple-500 outline-none"
                      >
                        <option value={1}>{t('includedInService', 'Included in Service Price')}</option>
                        <option value={2}>{t('addedToService', 'Added to Service Price')}</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              selectedOrderDetails.crew && selectedOrderDetails.crew.length > 0 && (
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
              )
            )}
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
};

export default Orders;
