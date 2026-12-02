const fs = require('fs');
const path = require('path');

const FULL_AR = {
  nav_group_main: 'الرئيسية',
  nav_group_members: 'الأعضاء',
  nav_group_mgmt: 'الإدارة',
  nav_group_system: 'النظام',
  tab_home: 'لوحة التحكم',
  tab_report: 'التقرير الشهري',
  tab_departments: 'الإدارات',
  tab_players: 'اللاعبون',
  tab_subscriptions: 'الاشتراكات',
  tab_checkin: 'تسجيل الحضور',
  tab_visitors: 'الزوار',
  tab_coaches: 'المدربون',
  tab_finance: 'المالية',
  tab_branches: 'الفروع',
  tab_settings: 'الإعدادات',
  tab_home_short: 'الرئيسية',
  tab_report_short: 'التقرير',
  tab_departments_short: 'الإدارات',
  tab_players_short: 'اللاعبون',
  tab_subscriptions_short: 'الاشتراكات',
  tab_checkin_short: 'الحضور',
  tab_visitors_short: 'الزوار',
  tab_coaches_short: 'المدربون',
  tab_finance_short: 'المالية',
  tab_branches_short: 'الفروع',
  tab_settings_short: 'الإعدادات',
  brand_name: 'زيدان ERP',
  brand_tagline: 'نظام الإدارة المتكامل',
  login_title: 'تسجيل الدخول',
  login_subtitle: 'نظام إدارة زيدان ERP',
  login_username: 'اسم المستخدم',
  login_password: 'كلمة المرور',
  login_btn: 'تسجيل الدخول',
  login_loading: 'جاري تسجيل الدخول...',
  login_error: 'اسم المستخدم أو كلمة المرور غير صحيحة',
  login_error_gen: 'حدث خطأ أثناء تسجيل الدخول',
  login_hint_user: 'المستخدم الافتراضي',
  login_hint_pass: 'كلمة المرور',
  logout: 'تسجيل الخروج',
  theme_dark: 'وضع الليل',
  theme_light: 'وضع النهار',
  theme_to_dark: 'اضغط للوضع الليلي',
  theme_to_light: 'اضغط للوضع النهاري',
  theme_dark_short: 'ليلي',
  theme_light_short: 'نهاري',
  lang_ar: 'عربي',
  lang_en: 'EN',
  lang_label: 'اللغة',
  save: 'حفظ',
  saving: 'جاري الحفظ...',
  cancel: 'إلغاء',
  edit: 'تعديل',
  delete: 'حذف',
  add: 'إضافة',
  add_new: 'إضافة جديد',
  confirm: 'تأكيد',
  close: 'إغلاق',
  reset: 'إعادة ضبط',
  select_all: 'تحديد الكل',
  clear_all: 'إلغاء التحديد',
  loading: 'جاري التحميل...',
  no_data: 'لا توجد بيانات',
  success: 'تم الحفظ بنجاح',
  error_save: 'حدث خطأ أثناء الحفظ',
  error_load: 'تعذر تحميل البيانات',
  search: 'بحث',
  all: 'الكل',
  active: 'نشط',
  expired: 'منتهي',
  cancelled: 'ملغي',
  paid: 'مدفوع',
  unpaid: 'غير مدفوع',
  converted: 'تحويل لاشتراك',
  visit_only: 'زيارة فقط',
  profit: 'ربح',
  loss: 'خسارة',
  currency: 'ج.م',
  open_menu: 'فتح القائمة',
  close_menu: 'إغلاق القائمة'
};

const src = fs.readFileSync('src/lib/i18n.ts', 'utf8');
const enStart = src.indexOf('const EN');
const enEnd = src.indexOf('export function t');
const enSection = src.slice(enStart, enEnd).trim();

const arLines = Object.entries(FULL_AR).map(([k, v]) => `  ${k}: '${v}',`).join('\n');

const newFile = `/**
 * i18n — Full AR / EN dictionary for زيدان ERP.
 * Single source of truth for every visible string in the UI.
 * Add to BOTH ar and en when introducing a new string.
 */

export type Locale = 'ar' | 'en'

const AR = {
${arLines}
} as const

export type Dict = typeof AR

${enSection}

export function t(key: keyof Dict, locale: Locale = 'en'): string {
  if (locale === 'ar') return AR[key]
  return EN[key]
}

export function hasKey(key: string): key is keyof Dict {
  return key in AR
}
`;

fs.writeFileSync('src/lib/i18n.ts', newFile, 'utf8');
console.log('✓ تم إعادة بناء i18n.ts بنجاح');
console.log(`✓ ${Object.keys(FULL_AR).length} مفتاح تمت ترجمته`);
console.log('✓ تم استبدال madi-ERP بـ زيدان ERP');
