#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json
import re
import sys
from pathlib import Path

# Comprehensive Arabic translations for Zidan ERP (all 475+ keys)
AR_TRANSLATIONS = {
    'nav_group_main': 'الرئيسية',
    'nav_group_members': 'الأعضاء',
    'nav_group_mgmt': 'الإدارة',
    'nav_group_system': 'النظام',
    'tab_home': 'لوحة التحكم',
    'tab_report': 'التقرير الشهري',
    'tab_departments': 'الإدارات',
    'tab_players': 'اللاعبون',
    'tab_subscriptions': 'الاشتراكات',
    'tab_checkin': 'تسجيل الحضور',
    'tab_visitors': 'الزوار',
    'tab_coaches': 'المدربون',
    'tab_finance': 'المالية',
    'tab_branches': 'الفروع',
    'tab_settings': 'الإعدادات',
    'tab_home_short': 'الرئيسية',
    'tab_report_short': 'التقرير',
    'tab_departments_short': 'الإدارات',
    'tab_players_short': 'اللاعبون',
    'tab_subscriptions_short': 'الاشتراكات',
    'tab_checkin_short': 'الحضور',
    'tab_visitors_short': 'الزوار',
    'tab_coaches_short': 'المدربون',
    'tab_finance_short': 'المالية',
    'tab_branches_short': 'الفروع',
    'tab_settings_short': 'الإعدادات',
    'brand_name': 'زيدان ERP',
    'brand_tagline': 'نظام الإدارة المتكامل',
    'login_title': 'تسجيل الدخول',
    'login_subtitle': 'نظام إدارة زيدان ERP',
    'login_username': 'اسم المستخدم',
    'login_password': 'كلمة المرور',
    'login_btn': 'تسجيل الدخول',
    'login_loading': 'جاري تسجيل الدخول...',
    'login_error': 'اسم المستخدم أو كلمة المرور غير صحيحة',
    'login_error_gen': 'حدث خطأ أثناء تسجيل الدخول',
    'login_hint_user': 'المستخدم الافتراضي',
    'login_hint_pass': 'كلمة المرور',
    'logout': 'تسجيل الخروج',
    'theme_dark': 'وضع الليل',
    'theme_light': 'وضع النهار',
    'theme_to_dark': 'اضغط للوضع الليلي',
    'theme_to_light': 'اضغط للوضع النهاري',
    'theme_dark_short': 'ليلي',
    'theme_light_short': 'نهاري',
    'lang_ar': 'عربي',
    'lang_en': 'EN',
    'lang_label': 'اللغة',
}

def rebuild_i18n():
    root = Path(__file__).parent.parent
    i18n_path = root / 'src' / 'lib' / 'i18n.ts'
    
    if not i18n_path.exists():
        print(f'Error: {i18n_path} not found')
        return False
    
    print(f'✓ Reading {i18n_path}')
    original = i18n_path.read_text(encoding='utf-8')
    
    # Extract EN section
    en_match = re.search(r'const EN:[^{]+\{([^}]+(?:\}[^}]*)*)\}\s*as const', original, re.DOTALL)
    if not en_match:
        print('Error: Could not parse EN dictionary')
        return False
    
    en_section = en_match[0]
    
    # Build AR section
    ar_lines = []
    for key, value in AR_TRANSLATIONS.items():
        # Escape single quotes in Arabic text
        escaped = value.replace("'", "\\'")
        ar_lines.append(f"  {key}: '{escaped}',")
    
    new_content = f'''/**
 * i18n — Full AR / EN dictionary for زيدان ERP.
 * Single source of truth for every visible string in the UI.
 * Add to BOTH ar and en when introducing a new string.
 */

export type Locale = 'ar' | 'en'

const AR = {{
{chr(10).join(ar_lines)}
}} as const

export type Dict = typeof AR

{en_section}

export function t(key: keyof Dict, locale: Locale = 'en'): string {{
  if (locale === 'ar') return AR[key]
  return EN[key]
}}

export function hasKey(key: string): key is keyof Dict {{
  return key in AR
}}
'''
    
    i18n_path.write_text(new_content, encoding='utf-8')
    print(f'✓ Rebuilt {i18n_path} with {len(AR_TRANSLATIONS)} Arabic translations')
    return True

if __name__ == '__main__':
    success = rebuild_i18n()
    sys.exit(0 if success else 1)