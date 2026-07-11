const fs = require('fs');
const path = 'D:/Injaz-master/Injaz-master/frontend/src/locales/ar/translation.json';

try {
  let data = {};
  if (fs.existsSync(path)) {
    data = JSON.parse(fs.readFileSync(path, 'utf8'));
  }

  const newKeys = {
    "loading": "جاري التحميل...",
    "companyNotFound": "الشركة غير موجودة",
    "invalidSlugMessage": "يبدو أن رابط الحجز الذي اتبعته غير صالح أو غير مفعل.",
    "bookingSuccess": "شكراً لك!",
    "bookingSuccessMessage": "تم استلام طلب الخدمة الخاص بك بنجاح.",
    "trackingReference": "رقم التتبع الخاص بك",
    "bookAnotherService": "حجز خدمة أخرى",
    "bookServiceOnline": "احجز خدمتك عبر الإنترنت فوراً",
    "personalDetails": "البيانات الشخصية",
    "customerName": "الاسم الكامل",
    "johnDoe": "محمد أحمد",
    "phoneNumber": "رقم الهاتف",
    "address": "عنوان الخدمة",
    "addressPlaceholder": "123 شارع الرئيسي، المدينة",
    "selectServices": "اختر الخدمات",
    "required": "مطلوب",
    "noServicesAvailable": "لا توجد خدمات متاحة للحجز حالياً.",
    "schedule": "الموعد",
    "requestedDateTime": "تاريخ ووقت الطلب",
    "processing": "جاري المعالجة...",
    "bookNow": "احجز الآن",
    "errorCreatingBooking": "فشل إنشاء الحجز. يرجى المحاولة مرة أخرى.",
    "pleaseSelectAtLeastOneService": "يرجى اختيار خدمة واحدة على الأقل.",
    "linkCopied": "تم نسخ رابط الحجز بنجاح!"
  };

  Object.assign(data, newKeys);
  fs.writeFileSync(path, JSON.stringify(data, null, 2), 'utf8');
  console.log("Arabic translations updated successfully!");
} catch (error) {
  console.error("Failed to update translations:", error);
}
