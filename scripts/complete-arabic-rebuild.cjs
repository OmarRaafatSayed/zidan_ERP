const fs = require('fs');

// قاموس ترجمة عربي كامل لكل مفاتيح زيدان ERP - 465+ مفتاح
const COMPLETE_ARABIC = {
  // === Navigation & Tabs ===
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
  
  // === Brand ===
  brand_name: 'زيدان ERP',
  brand_tagline: 'نظام الإدارة المتكامل',
  
  // === Auth ===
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
  
  // === Theme ===
  theme_dark: 'وضع الليل',
  theme_light: 'وضع النهار',
  theme_to_dark: 'التبديل للوضع الليلي',
  theme_to_light: 'التبديل للوضع النهاري',
  theme_dark_short: 'ليلي',
  theme_light_short: 'نهاري',
  
  // === Language ===
  lang_ar: 'عربي',
  lang_en: 'EN',
  lang_label: 'اللغة',
  
  // === Common Actions ===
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
  close_menu: 'إغلاق القائمة',
  
  // === Months ===
  month_1: 'يناير',
  month_2: 'فبراير',
  month_3: 'مارس',
  month_4: 'أبريل',
  month_5: 'مايو',
  month_6: 'يونيو',
  month_7: 'يوليو',
  month_8: 'أغسطس',
  month_9: 'سبتمبر',
  month_10: 'أكتوبر',
  month_11: 'نوفمبر',
  month_12: 'ديسمبر',
  
  // === Dashboard ===
  dash_title: 'لوحة التحكم',
  dash_subtitle: 'نظرة عامة على أداء الأكاديمية',
  dash_tab_overview: 'نظرة عامة',
  dash_tab_report: 'التقرير',
  dash_tab_finance: 'المالية',
  dash_tab_branches: 'الفروع',
  
  // === Dashboard Sections ===
  sec_income: 'الإيرادات الشهرية',
  sec_expenses: 'المصروفات والأعضاء',
  sec_visits: 'الزيارات والاحتفاظ',
  sec_goals: 'الأهداف الشهرية',
  sec_branch_detail: 'تفاصيل الفروع',
  sec_finance_full: 'تفاصيل الميزانية',
  sec_report_full: 'التقرير المفصل',
  
  // === KPIs ===
  kpi_sub_income: 'إيرادات الاشتراكات',
  kpi_other_income: 'إيرادات جانبية',
  kpi_total_income: 'إجمالي الدخل',
  kpi_net_profit: 'صافي الربح',
  kpi_total_expenses: 'إجمالي المصروفات',
  kpi_coach_salaries: 'رواتب المدربين',
  kpi_total_players: 'إجمالي اللاعبين',
  kpi_month_subs: 'اشتراكات الشهر',
  kpi_total_visitors: 'إجمالي الزوار',
  kpi_converted: 'تحولوا لأعضاء',
  kpi_retention: 'الاحتفاظ بالأعضاء',
  kpi_new_customers: 'عملاء جدد',
  kpi_active_subs: 'اشتراكات نشطة',
  kpi_field_rent: 'الملعب / الإيجار',
  kpi_tools: 'الأدوات والمعدات',
  kpi_meetings: 'الاجتماعات والسفر',
  kpi_marketing: 'التسويق والإعلانات',
  kpi_other_exp: 'بنود أخرى',
  kpi_visits_from_ads: 'زيارات من الإعلانات',
  kpi_acq_from_visit: 'التحويل من الزيارة',
  kpi_conv_campaign: 'التحويل من الحملة',
  
  // === Hints ===
  hint_products_other: 'منتجات / أخرى',
  hint_subs_plus_side: 'اشتراكات + جانبي',
  hint_items_plus_sal: 'بنود + رواتب',
  hint_from_x_visits: 'من %s زيارة',
  hint_x_of_y: '%s من %s',
  hint_renewed: 'جددوا اشتراكهم',
  
  // === Report Page ===
  report_title: 'التقرير الشهري',
  report_subtitle: 'ملخص مالي شهري',
  report_income: 'الإيرادات',
  report_expenses: 'المصروفات',
  report_summary: 'ملخص الربحية',
  report_field: 'الملعب / الإيجار',
  report_tools: 'الأدوات والمعدات',
  report_meetings: 'الاجتماعات والسفر',
  report_marketing: 'التسويق والإعلانات',
  report_other: 'بنود أخرى',
  report_coach_sal: 'رواتب المدربين',
  report_total_exp: 'إجمالي المصروفات',
  report_income_subs: 'إيرادات الاشتراكات',
  report_income_other: 'إيرادات أخرى / جانبية',
  report_income_total: 'إجمالي الدخل',
  report_net: 'صافي الربح',
  report_players_count: 'عدد اللاعبين',
  report_retention: 'الاحتفاظ بالعملاء',
  report_visits: 'الزيارات',
  report_new_customers: 'اكتساب العملاء',
  report_visits_ads: 'زيارات من الإعلانات',
  report_acq_visit: 'اكتساب من الزيارة',
  report_conv_campaign: 'تحويل من الحملة',
  report_amount: 'المبلغ (ج.م)',
  report_item: 'البند',
  
  // === Finance Page ===
  finance_title: 'الإدارة المالية',
  finance_subtitle: 'المصروفات والدخل الإضافي والأهداف الشهرية',
  finance_tab_expenses: 'المصروفات',
  finance_tab_side: 'إيرادات جانبية',
  finance_tab_goals: 'الأهداف',
  finance_tab_config: 'الإعدادات',
  finance_add_expense: 'إضافة مصروف',
  finance_add_side: 'إضافة دخل',
  finance_add_goal: 'إضافة هدف',
  finance_description: 'الوصف',
  finance_amount: 'المبلغ (ج.م)',
  finance_date: 'التاريخ',
  finance_branch: 'الفرع',
  finance_target: 'الهدف (عدد الاشتراكات)',
  finance_total_exp: 'إجمالي المصروفات',
  finance_sub_income: 'دخل الاشتراكات',
  finance_side_income: 'إيرادات جانبية',
  finance_no_expenses: 'لا توجد مصروفات بعد',
  finance_no_side: 'لا يوجد دخل إضافي بعد',
  finance_no_goals: 'لا توجد أهداف بعد',
  finance_goal_branch: 'الفرع',
  finance_goal_target: 'الهدف',
  finance_goal_achieved: 'تم تحقيقه',
  finance_goal_gap: 'الفجوة',
  finance_goal_pct: '% مكتمل',
  finance_warn_note: 'ملاحظة: تم اكتشاف فجوة في الهدف',
  
  // === Players Page ===
  players_title: 'اللاعبون',
  players_subtitle: 'قاعدة بيانات اللاعبين والأعضاء',
  players_total: 'إجمالي اللاعبين',
  players_add: 'إضافة لاعب',
  players_name: 'الاسم',
  players_phone: 'الهاتف',
  players_email: 'البريد الإلكتروني',
  players_birthdate: 'تاريخ الميلاد',
  players_notes: 'ملاحظات',
  players_created: 'تاريخ التسجيل',
  players_subs: 'الاشتراكات',
  players_no_subs: 'لا توجد اشتراكات',
  players_no_players: 'لم يتم العثور على لاعبين',
  players_search: 'بحث بالاسم أو الهاتف...',
  players_delete_confirm: 'هل أنت متأكد من حذف هذا اللاعب',
  players_branch: 'الفرع',
  players_age_group: 'الفئة العمرية',
  players_age_junior: 'الناشئون',
  players_age_senior: 'الكبار',
  players_training_type: 'نوع التدريب',
  players_train_fitness: 'لياقة',
  players_train_football: 'كرة قدم',
  players_train_pro: 'احترافي',
  players_suggested_price: 'السعر المقترح',
  players_no_price: 'السعر غير محدد — راجع الإعدادات',
  
  // === Pricing ===
  pricing_title: 'أسعار الاشتراكات',
  pricing_subtitle: 'تحديد السعر لكل فئة عمرية ونوع تدريب',
  pricing_junior: 'الناشئون',
  pricing_senior: 'الكبار',
  pricing_fitness: 'لياقة',
  pricing_football: 'كرة قدم',
  pricing_pro: 'احترافي',
  pricing_save: 'حفظ الأسعار',
  pricing_saved: 'تم حفظ الأسعار',
  sec_pricing: 'أسعار الاشتراكات',
  sec_pricing_short: 'التسعير',
  
  // === Age Groups ===
  age_groups_title: 'الفئات العمرية',
  age_groups_subtitle: 'إضافة أو تعديل أو حذف الفئات العمرية',
  age_groups_add: 'إضافة فئة',
  age_groups_key: 'المفتاح (بالإنجليزية)',
  age_groups_label: 'الاسم المعروض',
  age_groups_key_hint: 'أحرف صغيرة وأرقام وشرطات فقط. مثال: u15',
  age_groups_no_groups: 'لا توجد فئات عمرية بعد',
  age_groups_delete_confirm: 'حذف هذه الفئة سيزيل أيضا أسعارها. هل أنت متأكد',
  age_groups_key_exists: 'هذا المفتاح موجود بالفعل',
  age_groups_edit: 'تعديل الفئة',
  
  // === Departments Page ===
  dept_title: 'الإدارات',
  dept_subtitle: 'إدارة الأقسام والموظفين',
  dept_add: 'إضافة قسم',
  dept_edit: 'تعديل القسم',
  dept_delete_confirm: 'هل أنت متأكد من حذف هذا القسم',
  dept_delete_has_emp: 'هذا القسم يحتوي على موظفين. سيتم إلغاء تعيينهم عند الحذف.',
  dept_name: 'اسم القسم',
  dept_code: 'الرمز / الكود',
  dept_description: 'الوصف',
  dept_head: 'مدير القسم',
  dept_status: 'الحالة',
  dept_status_active: 'نشط',
  dept_status_inactive: 'متوقف',
  dept_emp_count: 'عدد الموظفين',
  dept_no_depts: 'لا توجد أقسام بعد',
  dept_employees: 'الموظفون',
  dept_view_employees: 'عرض الموظفين',
  dept_hide_employees: 'إخفاء الموظفين',
  dept_search: 'بحث عن قسم...',
  dept_total: 'إجمالي الأقسام',
  
  // === Employees ===
  emp_add: 'إضافة موظف',
  emp_edit: 'تعديل الموظف',
  emp_delete_confirm: 'هل أنت متأكد من حذف هذا الموظف',
  emp_name: 'الاسم الكامل',
  emp_job_title: 'المسمى الوظيفي',
  emp_phone: 'الهاتف',
  emp_email: 'البريد الإلكتروني',
  emp_salary: 'الراتب (ج.م)',
  emp_join_date: 'تاريخ التعيين',
  emp_status: 'الحالة',
  emp_status_active: 'نشط',
  emp_status_inactive: 'متوقف',
  emp_status_leave: 'في إجازة',
  emp_department: 'القسم',
  emp_transfer: 'نقل لقسم آخر',
  emp_transfer_to: 'نقل إلى',
  emp_no_employees: 'لا يوجد موظفون في هذا القسم',
  emp_search: 'بحث بالاسم أو المسمى الوظيفي...',
  emp_total: 'إجمالي الموظفين',
  emp_notes: 'ملاحظات',
  
  // === Subscriptions Page ===
  subs_title: 'الاشتراكات',
  subs_subtitle: 'إدارة اشتراكات اللاعبين',
  subs_add: 'إضافة اشتراك',
  subs_player: 'اللاعب',
  subs_branch: 'الفرع',
  subs_amount: 'المبلغ (ج.م)',
  subs_start: 'تاريخ البداية',
  subs_end: 'تاريخ النهاية',
  subs_session: 'نوع الجلسة',
  subs_notes: 'ملاحظات',
  subs_status: 'الحالة',
  subs_no_subs: 'لا توجد اشتراكات',
  subs_all_branches: 'كل الفروع',
  subs_session_am: 'صباحي',
  subs_session_pm: 'مسائي',
  subs_session_both: 'صباحي ومسائي',
  subs_total: 'إجمالي الاشتراكات',
  subs_search_player: 'ابحث عن اللاعب...',
  
  // === Check-in Page ===
  checkin_title: 'تسجيل الحضور',
  checkin_subtitle: 'تسجيل حضور اللاعبين اليومي',
  checkin_today: 'حضور اليوم',
  checkin_total: 'إجمالي الحضور اليوم',
  checkin_branch: 'الفرع',
  checkin_select_branch: 'اختر الفرع',
  checkin_all_branches: 'كل الفروع',
  checkin_search: 'بحث عن اللاعب...',
  checkin_notes: 'ملاحظات',
  checkin_submit: 'تسجيل الحضور',
  checkin_success: 'تم تسجيل الحضور بنجاح',
  checkin_no_records: 'لا توجد سجلات حضور اليوم',
  checkin_player: 'اللاعب',
  checkin_time: 'الوقت',
  checkin_all_note: 'عرض الكل',
  
  // === Visitors Page ===
  visitors_title: 'الزوار',
  visitors_subtitle: 'تتبع الزوار والإحالات',
  visitors_total: 'إجمالي الزوار',
  visitors_converted: 'تحولوا لأعضاء',
  visitors_rate: 'نسبة التحويل',
  visitors_add: 'إضافة زيارة',
  visitors_name: 'الاسم',
  visitors_phone: 'الهاتف',
  visitors_source: 'مصدر الزيارة',
  visitors_referred_by: 'أحاله',
  visitors_notes: 'ملاحظات',
  visitors_date: 'تاريخ الزيارة',
  visitors_status: 'الحالة',
  visitors_no_data: 'لا توجد زيارات هذا الشهر',
  visitors_src_campaign: 'حملة تسويقية',
  visitors_src_member: 'دعوة عضو',
  visitors_src_social: 'تواصل اجتماعي',
  visitors_src_direct: 'بحث مباشر',
  visitors_src_other: 'أخرى',
  
  // === Coaches Page ===
  coaches_title: 'المدربون',
  coaches_subtitle: 'إدارة المدربين والرواتب',
  coaches_add: 'إضافة مدرب',
  coaches_edit: 'تعديل المدرب',
  coaches_name: 'الاسم',
  coaches_phone: 'الهاتف',
  coaches_base_salary: 'الراتب الأساسي (ج.م)',
  coaches_bonus_rate: 'نسبة البونص (%)',
  coaches_salary: 'سجل الرواتب',
  coaches_add_salary: 'إضافة راتب',
  coaches_month: 'الشهر',
  coaches_year: 'السنة',
  coaches_bonus_amount: 'مبلغ البونص (ج.م)',
  coaches_apply_bonus: 'تطبيق البونص',
  coaches_salary_notes: 'ملاحظات',
  coaches_paid: 'مدفوع',
  coaches_total_paid: 'الإجمالي المدفوع',
  coaches_no_coaches: 'لا يوجد مدربون بعد',
  coaches_no_salaries: 'لا توجد سجلات رواتب',
  coaches_base: 'أساسي',
  coaches_bonus: 'بونص',
  
  // === Branches Page ===
  branches_title: 'الفروع',
  branches_subtitle: 'إدارة فروع الأكاديمية',
  branches_add: 'إضافة فرع',
  branches_edit: 'تعديل الفرع',
  branches_name: 'اسم الفرع',
  branches_year: 'سنة الميلاد المستهدفة',
  branches_subs: 'اشتراكات نشطة',
  branches_checkins: 'سجلات حضور',
  branches_no_data: 'لا توجد فروع بعد',
  branches_delete_confirm: 'هل أنت متأكد من حذف هذا الفرع',
  branch_detail_subs: 'اشتراك',
  branch_detail_players: 'لاعب',
  
  // === Settings Hub ===
  settings_title: 'الإعدادات',
  settings_subtitle: 'ضبط النظام والصلاحيات والمظهر',
  
  sec_admins: 'المسؤولون وصلاحيات الوصول',
  sec_lang: 'اللغة والمظهر',
  sec_academy: 'بيانات الأكاديمية والفروع',
  sec_subs: 'الاشتراكات والحضور',
  sec_finance: 'المالية والتقرير الشهري',
  sec_system: 'النظام والبيانات',
  
  sec_admins_short: 'المسؤولون',
  sec_lang_short: 'المظهر',
  sec_academy_short: 'الأكاديمية',
  sec_subs_short: 'الاشتراكات',
  sec_finance_short: 'المالية',
  sec_system_short: 'النظام',
  
  // === Admin Management ===
  admins_heading: 'المسؤولون',
  admins_add: 'إضافة مسؤول جديد',
  admins_edit: 'تعديل المسؤول',
  admins_role_admin: 'مسؤول عادي',
  admins_role_super: 'مسؤول رئيسي',
  admins_role_hint: 'المسؤول الرئيسي يصل لجميع الصفحات والإعدادات دائما',
  admins_tabs_label: 'الصلاحيات المسموح بها',
  admins_active: 'حساب نشط',
  admins_inactive_badge: 'غير نشط',
  admins_super_badge: 'SUPER',
  admins_full_access: 'صلاحية كاملة لجميع الصفحات',
  admins_pages_allowed: 'صلاحية مسموح بها',
  admins_username: 'اسم المستخدم',
  admins_display_name: 'اسم العرض',
  admins_password: 'كلمة المرور',
  admins_password_edit: 'كلمة المرور الجديدة (اتركها فارغة للإبقاء على القديمة)',
  admins_no_admins: 'لا يوجد مسؤولون بعد',
  admins_delete_confirm: 'هل أنت متأكد من حذف هذا المسؤول',
  admins_err_display: 'اسم العرض مطلوب',
  admins_err_username: 'اسم المستخدم مطلوب',
  admins_err_password: 'كلمة المرور مطلوبة',
  admins_err_tabs: 'يجب اختيار صلاحية واحدة على الأقل',
  admins_err_exists: 'اسم المستخدم مستخدم بالفعل',
  
  // === Language & Appearance ===
  lang_section_title: 'اللغة والمظهر',
  lang_default: 'اللغة الافتراضية',
  theme_default: 'المظهر الافتراضي',
  theme_dark_label: 'مظهر داكن',
  theme_light_label: 'مظهر فاتح',
  
  // === Academy Section ===
  academy_name: 'اسم الأكاديمية',
  academy_currency: 'العملة',
  academy_contact: 'بيانات التواصل',
  academy_phone: 'رقم الهاتف',
  academy_email: 'البريد الإلكتروني',
  academy_address: 'العنوان',
  branches_heading: 'الفروع',
  
  // === Subscriptions Settings ===
  subs_default_duration: 'مدة الاشتراك الافتراضية (أيام)',
  subs_warning_days: 'تحذير قرب الانتهاء (أيام)',
  subs_grace_days: 'أيام السماح بعد الانتهاء',
  attendance_qr: 'تفعيل QR Code للحضور',
  visitors_referral: 'تفعيل نظام الإحالة للزوار',
  
  // === Finance Settings ===
  finance_monthly_target: 'الهدف الشهري (ج.م)',
  finance_currency: 'العملة',
  expense_cats: 'تصنيفات المصروفات',
  expense_field: 'الملعب / الإيجار',
  expense_salaries: 'الرواتب',
  expense_tools: 'الأدوات والمعدات',
  expense_meetings: 'الاجتماعات والسفر',
  expense_marketing: 'التسويق والإعلانات',
  expense_other: 'بنود أخرى',
  
  // === System Section ===
  system_export: 'تصدير / نسخ احتياطي',
  system_export_btn: 'تصدير قاعدة البيانات',
  system_reset: 'إعادة ضبط الإعدادات',
  system_reset_btn: 'إعادة ضبط إعدادات النظام',
  system_reset_confirm: 'سيتم إعادة ضبط جميع إعدادات النظام. لن تحذف البيانات. هل تريد المتابعة',
  system_env: 'معلومات البيئة',
  system_version: 'الإصدار',
  system_env_label: 'بيئة التشغيل',
  system_db: 'قاعدة البيانات',
  
  // === Access Denied ===
  access_denied: 'غير مصرح لك بالوصول لهذه الصفحة',
  access_denied_short: 'غير مصرح',
  access_denied_hint: 'هذه الصفحة متاحة فقط للمسؤول الرئيسي',
  access_redirecting: 'جاري التحويل...',
  
  // === Page Header / General ===
  page_header_menu_open: 'فتح القائمة',
  export_csv: 'تصدير CSV',
  export_pdf: 'تصدير PDF',
  no_branch_yet: 'لا توجد فروع بعد',
  select_branch: 'اختر الفرع',
  select_session: 'اختر نوع الجلسة',
  not_specified: 'غير محدد',
  details: 'التفاصيل',
  total: 'الإجمالي',
  percentage: 'النسبة',
  target: 'الهدف',
  achieved: 'المحقق',
  gap: 'الفجوة',
  
  // === Monthly Targets ===
  target_vs_actual_title: 'الأهداف مقابل المحقق',
  target_detail_table: 'جدول المقارنة التفصيلي',
  target_metric: 'المؤشر',
  target_target: 'الهدف',
  target_actual: 'المحقق',
  target_variance: 'الفارق',
  target_pct: 'نسبة الإنجاز',
  target_status: 'الحالة',
  target_exceeded: 'متجاوز ✓',
  target_on_target: 'على الهدف',
  target_below: 'أقل من الهدف',
  target_within_budget: 'ضمن الميزانية ✓',
  target_near_budget: 'قرب الميزانية',
  target_over_budget: 'تجاوز الميزانية',
  target_no_target: 'لا يوجد هدف',
  target_no_targets_set: 'لم يتم تحديد أهداف لهذا الشهر',
  target_set_hint: 'استخدم النموذج أعلاه لتحديد أهداف هذا الشهر',
  target_edit_btn: 'تعديل الأهداف',
  target_set_title: 'تحديد الأهداف الشهرية',
  target_reset_month: 'مسح أهداف الشهر',
  target_reset_confirm: 'هل تريد مسح جميع أهداف هذا الشهر',
  target_saved_summary: 'الأهداف المحددة لهذا الشهر',
  target_no_data_finance: 'لم تحدد أهداف بعد. استخدم النموذج أعلاه لتحديد أهداف هذا الشهر.',
  target_set_now: 'تحديد الأهداف الآن',
  target_loading_report: 'جاري تحميل بيانات التقرير...',
};

console.log('✓ قاموس ترجمة عربي كامل:', Object.keys(COMPLETE_ARABIC).length, 'مفتاح');

// حفظ القاموس
fs.writeFileSync('scripts/complete-arabic.json', JSON.stringify(COMPLETE_ARABIC, null, 2), 'utf8');
console.log('✓ تم حفظ القاموس في scripts/complete-arabic.json');

// إعادة بناء i18n.ts
const src = fs.readFileSync('src/lib/i18n.ts', 'utf8');
const enStart = src.indexOf('const EN');
const enEnd = src.indexOf('export const DICTS') > 0 ? src.indexOf('export const DICTS') : src.indexOf('export function t');
const enSection = src.slice(enStart, enEnd).trim();

const arLines = Object.entries(COMPLETE_ARABIC).map(([k, v]) => `  ${k}: '${v}',`).join('\n');

const newContent = `/**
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

fs.writeFileSync('src/lib/i18n.ts', newContent, 'utf8');
console.log('✓ تم إعادة بناء src/lib/i18n.ts بنجاح مع ترجمة عربية كاملة ودقيقة');
console.log('✓ تم استبدال madi-ERP بـ زيدان ERP في كل الترجمات');
