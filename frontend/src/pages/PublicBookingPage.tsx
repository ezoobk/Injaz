import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, MapPin, User, Phone, Calendar, Loader2, SearchX, Languages, ArrowRight, ArrowLeft, Clock, FileText } from 'lucide-react';
import { getPublicTenant, submitPublicOrder, type PublicTenantDto, type CreatePublicOrderDto } from '../api/public';
import LocationPicker from '../components/LocationPicker';

const PublicBookingPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { t, i18n } = useTranslation();
  
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<PublicTenantDto | null>(null);
  const [notFound, setNotFound] = useState(false);
  
  const [submitting, setSubmitting] = useState(false);
  const [successOrderCode, setSuccessOrderCode] = useState<string | null>(null);

  // Form State
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [requestedDate, setRequestedDate] = useState('');
  const [requestedTime, setRequestedTime] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [selectedServices, setSelectedServices] = useState<Array<{ id: number, quantity: number }>>([]);
  const [coordinates, setCoordinates] = useState<{lat: number, lng: number} | null>(null);
  const [isAddressLoading, setIsAddressLoading] = useState(false);

  // Force Arabic as default for the public booking page
  useEffect(() => {
    if (!i18n.language.startsWith('ar')) {
      i18n.changeLanguage('ar');
    }
  }, [i18n]);

  // Reverse Geocoding: Auto-fill Address from Map Pin
  useEffect(() => {
    if (!coordinates) return;

    const fetchAddressFromCoordinates = async (lat: number, lng: number) => {
      try {
        setIsAddressLoading(true);
        // Using OpenStreetMap Nominatim API. 
        // Note: Coordinates only update on 'dragend', so we don't need to debounce this.
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${i18n.language}`);
        const data = await response.json();
        
        if (data && data.display_name) {
          setAddress(data.display_name);
        }
      } catch (error) {
        console.error('Reverse geocoding failed:', error);
      } finally {
        setIsAddressLoading(false);
      }
    };

    fetchAddressFromCoordinates(coordinates.lat, coordinates.lng);
  }, [coordinates, i18n.language]);

  useEffect(() => {
    if (!slug) return;
    
    const fetchTenant = async () => {
      try {
        const data = await getPublicTenant(slug);
        setTenant(data);
      } catch (error: any) {
        if (error.response?.status === 404) {
          setNotFound(true);
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchTenant();
  }, [slug]);

  const toggleLanguage = () => {
    const newLang = i18n.language.startsWith('ar') ? 'en' : 'ar';
    i18n.changeLanguage(newLang);
  };

  const handleServiceToggle = (id: number) => {
    const existing = selectedServices.find(s => s.id === id);
    if (existing) {
      setSelectedServices(selectedServices.filter(s => s.id !== id));
    } else {
      setSelectedServices([...selectedServices, { id, quantity: 1 }]);
    }
  };

  const handleQuantityChange = (id: number, delta: number) => {
    setSelectedServices(selectedServices.map(s => {
      if (s.id === id) {
        return { ...s, quantity: Math.max(1, s.quantity + delta) };
      }
      return s;
    }));
  };

  const getMinDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRequestedDate(e.target.value);
  };

  const handleNextStep = () => {
    if (!customerName || !customerPhone || !address || !requestedDate || selectedServices.length === 0) {
      alert(t('fillRequiredFields', 'Please fill in all required fields to continue.'));
      return;
    }
    setCurrentStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || selectedServices.length === 0) {
      alert(t('pleaseSelectAtLeastOneService', 'Please select at least one service.'));
      return;
    }

    setSubmitting(true);
    try {
      const finalDateTime = requestedTime ? `${requestedDate}T${requestedTime}` : `${requestedDate}T09:00:00`;

      const payload: CreatePublicOrderDto = {
        customerName,
        customerPhone,
        address,
        latitude: coordinates?.lat,
        longitude: coordinates?.lng,
        requestedDate: new Date(finalDateTime).toISOString(),
        selectedServices: selectedServices.map(s => ({ serviceId: s.id, quantity: s.quantity })),
        note: orderNotes,
      };

      const result = await submitPublicOrder(slug, payload);
      setSuccessOrderCode(result.orderCode);
    } catch (error) {
      console.error(error);
      alert(t('errorCreatingBooking', 'Failed to create booking. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="animate-spin text-indigo-600 mb-4" size={48} />
        <p className="text-gray-500 font-medium animate-pulse">{t('loading', 'Loading...')}</p>
      </div>
    );
  }

  if (notFound || !tenant) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center max-w-md w-full">
          <div className="mx-auto bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mb-6">
            <SearchX className="text-red-500" size={36} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('companyNotFound', 'Company Not Found')}</h2>
          <p className="text-gray-500">{t('invalidSlugMessage', 'The booking link you followed appears to be invalid or deactivated.')}</p>
        </div>
      </div>
    );
  }

  if (successOrderCode) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-10 rounded-3xl shadow-lg border border-gray-100 text-center max-w-lg w-full transform transition-all">
          <div className="mx-auto bg-green-100 w-24 h-24 rounded-full flex items-center justify-center mb-8">
            <CheckCircle2 className="text-green-500" size={48} />
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900 mb-4">{t('bookingSuccess', 'Thank You!')}</h2>
          <p className="text-lg text-gray-600 mb-8">{t('bookingSuccessMessage', 'Your service request has been successfully received.')}</p>
          
          <div className="bg-gray-50 rounded-xl p-6 border border-gray-200 mb-8">
            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">{t('trackingReference', 'Your Tracking Reference')}</p>
            <p className="text-3xl font-black text-indigo-600 tracking-widest">{successOrderCode}</p>
          </div>
          
          <button 
            onClick={() => window.location.reload()}
            className="text-indigo-600 font-bold hover:text-indigo-800 transition-colors"
          >
            {t('bookAnotherService', 'Book another service')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div dir={i18n.language === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Language Toggle */}
      <div className="absolute top-4 end-4">
        <button 
          onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'en' : 'ar')}
          className="flex items-center space-x-2 space-x-reverse bg-white text-gray-700 px-4 py-2 rounded-full shadow-sm hover:shadow-md transition-shadow border border-gray-200 font-medium"
        >
          <Languages size={18} className="me-2" />
          <span>{i18n.language === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
        
        {/* Header */}
        <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-8 text-center text-white relative overflow-hidden">
          <div className="absolute top-0 end-0 -mt-8 -me-8 w-40 h-40 bg-white opacity-10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 start-0 -mb-8 -ms-8 w-40 h-40 bg-white opacity-10 rounded-full blur-3xl"></div>
          
          <h1 className="text-4xl font-extrabold tracking-tight relative z-10">{tenant.companyName}</h1>
          <p className="mt-3 text-indigo-100 font-medium relative z-10">{t('bookServiceOnline', 'Book your service online instantly')}</p>
        </div>

        {/* Form */}
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {currentStep === 1 ? (
              <>
            {/* Personal Details */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">{t('personalDetails', 'Personal Details')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('customerName', 'Full Name')}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                      <User size={18} />
                    </div>
                    <input 
                      type="text" 
                      required
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      className="block w-full ps-10 border-gray-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 shadow-sm py-2.5 bg-gray-50 hover:bg-white transition-colors"
                      placeholder={t('johnDoe', 'John Doe')}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('phoneNumber', 'Phone Number')}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                      <Phone size={18} />
                    </div>
                    <input 
                      type="tel" 
                      required
                      value={customerPhone}
                      onChange={e => setCustomerPhone(e.target.value)}
                      className="block w-full ps-10 border-gray-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 shadow-sm py-2.5 bg-gray-50 hover:bg-white transition-colors"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('address', 'Service Address')}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                      {isAddressLoading ? <Loader2 size={18} className="animate-spin text-indigo-500" /> : <MapPin size={18} />}
                    </div>
                    <input 
                      type="text" 
                      required
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      disabled={isAddressLoading}
                      className="block w-full ps-10 border-gray-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 shadow-sm py-2.5 bg-gray-50 hover:bg-white transition-colors disabled:opacity-70 disabled:bg-gray-100"
                      placeholder={isAddressLoading ? t('locatingAddress', 'Locating address...') : t('addressPlaceholder', '123 Main St, City, Country')}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 pt-2">
                  {/* Location Picker moved to Step 2 */}
                </div>
              </div>
            </div>

            {/* Service Selection */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2 flex justify-between items-end">
                <span>{t('selectServices', 'Select Services')}</span>
                <span className="text-xs font-normal text-red-500">* {t('required', 'Required')}</span>
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {tenant.services.map(svc => {
                  const selection = selectedServices.find(s => s.id === svc.serviceId);
                  const isSelected = !!selection;
                  return (
                    <div 
                      key={svc.serviceId}
                      className={`relative p-4 rounded-2xl border-2 transition-all duration-200 ${
                        isSelected 
                          ? 'border-indigo-600 bg-indigo-50 shadow-md transform scale-[1.02]' 
                          : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="cursor-pointer flex justify-between items-start" onClick={() => handleServiceToggle(svc.serviceId)}>
                        <div className="pe-3">
                          <h4 className={`font-bold text-base ${isSelected ? 'text-indigo-900' : 'text-gray-900'}`}>
                            {svc.name}
                          </h4>
                          <p className="text-sm text-gray-500 mt-1 line-clamp-2">{svc.description}</p>
                          <div className="mt-3 text-indigo-600 font-black text-lg">
                            ${svc.basePrice.toFixed(2)}
                          </div>
                        </div>
                        <div className="flex-shrink-0 mt-1">
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-gray-300'}`}>
                            {isSelected && <CheckCircle2 size={16} className="text-white" />}
                          </div>
                        </div>
                      </div>
                      
                      {isSelected && selection && (
                        <div className="mt-3 flex items-center justify-between border-t border-indigo-200 pt-3">
                          <span className="text-sm font-bold text-indigo-900">{t('quantity')}</span>
                          <div className="flex items-center space-x-3 bg-white rounded-lg border border-indigo-200 p-1">
                            <button 
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleQuantityChange(svc.serviceId, -1); }}
                              className="w-8 h-8 flex items-center justify-center rounded-md bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-bold"
                            >
                              -
                            </button>
                            <span className="w-4 text-center font-bold text-indigo-900">{selection.quantity}</span>
                            <button 
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleQuantityChange(svc.serviceId, 1); }}
                              className="w-8 h-8 flex items-center justify-center rounded-md bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                
                {tenant.services.length === 0 && (
                  <div className="sm:col-span-2 p-6 bg-gray-50 rounded-xl text-center text-gray-500 italic">
                    {t('noServicesAvailable', 'No services are currently available for booking.')}
                  </div>
                )}
              </div>
            </div>

            {/* Date & Time */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">{t('schedule', 'Schedule')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('requestedDate')}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                      <Calendar size={18} />
                    </div>
                    <input 
                      type="date" 
                      required
                      min={getMinDate()}
                      value={requestedDate}
                      onChange={handleDateChange}
                      className={`block w-full ps-10 border-gray-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 shadow-sm py-2.5 bg-gray-50 hover:bg-white transition-colors [&::-webkit-calendar-picker-indicator]:hidden`}
                    />
                  </div>
                </div>
                {selectedServices.some(s => tenant.services.find(ts => ts.serviceId === s.id)?.isCustomTime) && (
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">{t('requestedTime', 'Requested Time')}</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                        <Clock size={18} />
                      </div>
                      <input 
                        type="time" 
                        required
                        value={requestedTime}
                        onChange={e => setRequestedTime(e.target.value)}
                        className={`block w-full ps-10 border-gray-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 shadow-sm py-2.5 bg-gray-50 hover:bg-white transition-colors`}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Next Step */}
            <div className="pt-6 border-t border-gray-100">
              <button
                type="button"
                onClick={handleNextStep}
                className={`w-full flex items-center justify-center py-4 px-8 border border-transparent rounded-xl shadow-lg text-lg font-bold text-white transition-all bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/30`}
              >
                {t('nextStep')} <ArrowRight className="ms-2" size={20} />
              </button>
            </div>
            
            </>
            ) : (
              <>
                {/* Step 2: Exact Location & Order Notes */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">{t('exactLocation')}</h3>
                  <p className="text-sm text-gray-500 mb-4">{t('pinpointLocation')}</p>
                  <div className="h-[350px] mb-6 rounded-xl overflow-hidden border border-gray-200 relative z-0">
                    <LocationPicker 
                      onLocationSelect={(lat, lng) => setCoordinates({ lat, lng })}
                    />
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">{t('orderNotes')}</h3>
                  <div className="relative">
                    <div className="absolute top-3 start-3 text-gray-400">
                      <FileText size={18} />
                    </div>
                    <textarea 
                      rows={4}
                      value={orderNotes}
                      onChange={e => setOrderNotes(e.target.value)}
                      className="block w-full ps-10 border-gray-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 shadow-sm py-3 bg-gray-50 hover:bg-white transition-colors"
                      placeholder={t('orderNotesPlaceholder')}
                    />
                  </div>
                </div>

                {/* Submit */}
                <div className="pt-6 border-t border-gray-100 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="flex-1 flex items-center justify-center py-4 px-4 border border-gray-300 rounded-xl shadow-sm text-lg font-bold text-gray-700 transition-all bg-white hover:bg-gray-50"
                  >
                    <ArrowLeft className="me-2" size={20} /> {t('back')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`flex-[2] flex items-center justify-center py-4 px-8 border border-transparent rounded-xl shadow-lg text-lg font-bold text-white transition-all ${
                      submitting
                        ? 'bg-indigo-300 cursor-not-allowed shadow-none'
                        : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/30'
                    }`}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="animate-spin me-2" size={24} />
                        {t('processing', 'Processing...')}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="me-2" size={20} /> {t('bookNow', 'Book Now')}
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
            
          </form>
        </div>
      </div>
    </div>
  );
};

export default PublicBookingPage;
