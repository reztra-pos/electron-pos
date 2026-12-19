// Tiny EN / AR dictionary for the kiosk. t(key) reads the current language.
import { I18nManager } from 'react-native';
let lang = 'en';
export const setLang = (l) => { lang = l === 'ar' ? 'ar' : 'en'; };
export const getLang = () => lang;
export const isRTL = () => lang === 'ar';

const STR = {
    choose_language: { en: 'Touch to start', ar: 'المس للبدء' },
    english: { en: 'English', ar: 'English' },
    arabic: { en: 'العربية', ar: 'العربية' },
    welcome: { en: 'Welcome', ar: 'مرحباً' },
    order_here: { en: 'Order here', ar: 'اطلب هنا' },
    all: { en: 'All', ar: 'الكل' },
    veg: { en: 'Veg', ar: 'نباتي' },
    beverage: { en: 'Beverages', ar: 'مشروبات' },
    promo: { en: 'Offers', ar: 'عروض' },
    combo: { en: 'Combo', ar: 'كومبو' },
    search: { en: 'Search menu', ar: 'ابحث في القائمة' },
    add: { en: 'Add', ar: 'أضف' },
    cart: { en: 'Cart', ar: 'السلة' },
    items: { en: 'items', ar: 'أصناف' },
    view_cart: { en: 'View cart', ar: 'عرض السلة' },
    your_order: { en: 'Your order', ar: 'طلبك' },
    summary: { en: 'Summary', ar: 'الملخص' },
    loading_menu: { en: 'Loading menu…', ar: 'جارٍ تحميل القائمة…' },
    returning_in: { en: 'Returning to start in', ar: 'العودة للبداية خلال' },
    empty_cart: { en: 'Your cart is empty', ar: 'سلتك فارغة' },
    total: { en: 'Total', ar: 'الإجمالي' },
    proceed: { en: 'Proceed', ar: 'متابعة' },
    order_type: { en: 'How would you like it?', ar: 'كيف تريد طلبك؟' },
    dine_in: { en: 'Dine In', ar: 'تناول هنا' },
    take_away: { en: 'Take Away', ar: 'سفري' },
    your_details: { en: 'Your details (optional)', ar: 'بياناتك (اختياري)' },
    walk_in: { en: 'Continue as walk-in', ar: 'متابعة كزائر' },
    name: { en: 'Name', ar: 'الاسم' },
    phone: { en: 'Phone', ar: 'رقم الجوال' },
    place_order: { en: 'Place order', ar: 'إرسال الطلب' },
    order_placed: { en: 'Order placed!', ar: 'تم إرسال طلبك!' },
    show_code: { en: 'Show this code at the counter to pay', ar: 'أظهر هذا الرمز عند الكاشير للدفع' },
    your_code: { en: 'Your order number', ar: 'رقم طلبك' },
    new_order: { en: 'Start a new order', ar: 'طلب جديد' },
    back: { en: 'Back', ar: 'رجوع' },
    cancel: { en: 'Cancel', ar: 'إلغاء' },
    qty: { en: 'Quantity', ar: 'الكمية' },
    customize: { en: 'Customize', ar: 'خصص طلبك' },
    choose: { en: 'Choose', ar: 'اختر' },
    add_to_cart: { en: 'Add to cart', ar: 'أضف للسلة' },
    remove: { en: 'Remove', ar: 'إزالة' },
    free: { en: 'FREE', ar: 'مجاناً' },
    sending: { en: 'Sending…', ar: 'جارٍ الإرسال…' },
    try_again: { en: 'Try again', ar: 'حاول مرة أخرى' },
    powered_by: { en: 'Powered by Reztra', ar: 'مشغّل بواسطة Reztra' },
};

export function t(key) {
    const e = STR[key];
    return e ? (e[lang] || e.en) : key;
}
export const dir = () => (isRTL() ? 'rtl' : 'ltr');
export const applyRTL = () => { try { I18nManager.allowRTL(isRTL()); } catch {} };