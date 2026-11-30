# Settings & Permissions System - Test Checklist

## ✅ Pre-Test Setup

- [x] Database migrated (`npx prisma migrate dev`)
- [x] Initial Super Admin seeded (`npm run db:seed`)
- [x] Dev server running (`npm run dev`)
- [x] Navigate to: http://localhost:3000

---

## 🧪 Test Suite

### Test 1: Initial Login & Authentication

1. Open http://localhost:3000
2. **Expected**: Login form appears (not logged in)
3. Enter credentials:
   - Username: `admin`
   - Password: `admin123`
4. Click **تسجيل الدخول**
5. **Expected**: 
   - Login successful
   - Redirected to home page (لوحة التحكم)
   - All tabs visible in sidebar and bottom nav

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 2: Super Admin Access to Settings

1. While logged in as Super Admin
2. Look for **الإعدادات (Settings)** tab in sidebar
3. **Expected**: Settings tab is visible
4. Click on Settings tab
5. **Expected**: 
   - Settings page loads
   - Shows admin list
   - Shows "إضافة مسؤول جديد" button

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 3: Create New Admin with Limited Permissions

1. On Settings page, click **إضافة مسؤول جديد**
2. Fill in form:
   - **Username**: `test_admin`
   - **Password**: `test123`
   - **Display Name**: `أحمد المدير`
   - **Role**: Select **مسؤول عادي (Admin)**
   - **Allowed Tabs**: Check ONLY:
     - ✅ لوحة التحكم (home)
     - ✅ تسجيل الحضور (checkin)
     - ✅ الزوار (visitors)
   - **Active**: ON
3. Click **حفظ (Save)**
4. **Expected**:
   - Form closes
   - New admin "أحمد المدير" appears in admin list
   - Shows "3 صفحة مسموح بها"

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 4: Logout & Login as Limited Admin

1. Clear localStorage or logout:
   ```javascript
   // Open browser console (F12)
   localStorage.clear()
   location.reload()
   ```
2. Login form appears again
3. Enter:
   - Username: `test_admin`
   - Password: `test123`
4. Click **تسجيل الدخول**
5. **Expected**:
   - Login successful
   - **Sidebar shows ONLY**:
     - الرئيسي group: لوحة التحكم
     - الأعضاء group: تسجيل الحضور, الزوار
   - **Sidebar does NOT show**:
     - التقرير الشهري
     - اللاعبون
     - الاشتراكات
     - المدربون
     - المالية
     - الفروع
     - الإعدادات
   - **BottomNav shows ONLY**: لوحة التحكم, تسجيل الحضور, الزوار (plus theme toggle)

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 5: Route Protection - Direct URL Access

1. While logged in as `test_admin` (limited permissions)
2. Manually type in browser address bar: `http://localhost:3000/finance`
3. Press Enter
4. **Expected**:
   - **Automatically redirected** to `/` or `/checkin` (first allowed tab)
   - Finance page does NOT load
5. Try another restricted route: `http://localhost:3000/settings`
6. **Expected**:
   - Redirected to first allowed tab
   - Settings page does NOT load

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 6: Edit Admin Permissions

1. Logout and re-login as Super Admin (`admin` / `admin123`)
2. Go to Settings page
3. Find "أحمد المدير" and click **تعديل**
4. **Add** permission for:
   - ✅ المالية (finance)
5. Click **حفظ**
6. **Expected**: Admin updated successfully
7. Logout, login as `test_admin` / `test123` again
8. **Expected**:
   - Now **المالية** tab appears in sidebar
   - Can navigate to `/finance` successfully

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 7: Inactive Admin Cannot Login

1. Login as Super Admin
2. Go to Settings
3. Edit "أحمد المدير"
4. Toggle **حساب نشط** to OFF
5. Click **حفظ**
6. Logout
7. Try to login as `test_admin` / `test123`
8. **Expected**:
   - Login fails
   - Error message: "Account is inactive" or similar

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 8: Delete Admin

1. Login as Super Admin
2. Go to Settings
3. Find "أحمد المدير"
4. Click trash icon (delete button)
5. Confirm deletion dialog
6. **Expected**:
   - Admin removed from list
   - Admin count decreases

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 9: Light/Dark Theme Consistency

1. Login as Super Admin
2. Toggle theme using theme button (sun/moon icon)
3. Navigate through multiple pages:
   - Home
   - Settings
   - Checkin
   - Finance
4. **Expected**:
   - All pages render correctly in both themes
   - Text remains readable (high contrast)
   - No washed-out or neon text on light surfaces
   - Settings page form and buttons look clean

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 10: RTL Layout Compliance

1. While on Settings page (or any page)
2. Inspect layout:
   - Text alignment
   - Icons placement
   - Button order
   - Form fields
3. **Expected**:
   - All text aligned to the right
   - Icons appear on the correct side (right side for RTL)
   - Forms and inputs flow naturally for Arabic readers
   - Sidebar on the right edge (desktop)

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 11: Super Admin Role - Full Access Always

1. Create a new Super Admin in Settings:
   - Username: `super_test`
   - Password: `super123`
   - Role: **مسؤول رئيسي (Super Admin)**
2. Logout, login as `super_test`
3. **Expected**:
   - ALL tabs visible (including Settings)
   - Can access any route directly
   - No restrictions whatsoever

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 12: Mobile Responsive Check

1. Open browser DevTools (F12)
2. Toggle device toolbar (responsive mode)
3. Set viewport to mobile (e.g., iPhone 12, 390×844)
4. Login and navigate through pages
5. **Expected**:
   - Login form looks good on mobile
   - Sidebar becomes drawer (swipe or hamburger menu)
   - Bottom navigation bar visible and functional
   - Settings page form is scrollable and usable
   - Checkboxes and buttons are tap-friendly (44px min)

**Status**: ⬜ Pass / ⬜ Fail

---

### Test 13: Tab Registry - Single Source of Truth

1. Open `src/lib/tabRegistry.ts`
2. Add a new test tab:
   ```typescript
   {
     key: 'test_module',
     label: 'وحدة تجريبية',
     Icon: Sparkles,
     href: '/test',
     group: 'النظام',
   }
   ```
3. Create page: `src/app/test/page.tsx` (simple "Test Page" content)
4. Restart dev server
5. Login as Super Admin, go to Settings
6. Create/edit an Admin
7. **Expected**:
   - "وحدة تجريبية" appears in permission checkboxes
   - If checked and saved, the Admin can see the test tab
   - If unchecked, the Admin cannot see the test tab

**Status**: ⬜ Pass / ⬜ Fail

---

## 📊 Test Summary

| Test | Status | Notes |
|------|--------|-------|
| 1. Initial Login | ⬜ | |
| 2. Super Admin Access | ⬜ | |
| 3. Create Limited Admin | ⬜ | |
| 4. Navigation Filtering | ⬜ | |
| 5. Route Protection | ⬜ | |
| 6. Edit Permissions | ⬜ | |
| 7. Inactive Admin | ⬜ | |
| 8. Delete Admin | ⬜ | |
| 9. Theme Consistency | ⬜ | |
| 10. RTL Layout | ⬜ | |
| 11. Super Admin Full Access | ⬜ | |
| 12. Mobile Responsive | ⬜ | |
| 13. Tab Registry | ⬜ | |

---

## 🐛 Known Issues / Bugs Found

(Document any issues discovered during testing here)

---

## 🎯 Pass Criteria

**All tests must pass** for the Settings & Permissions system to be considered production-ready (with the security TODOs addressed separately).

---

## 📝 Additional Notes

- For production deployment, complete all security TODOs in `SETTINGS_PERMISSIONS_GUIDE.md`
- Password hashing with bcrypt
- Secure session management (JWT/NextAuth)
- Rate limiting on login endpoint
- CSRF protection on forms
