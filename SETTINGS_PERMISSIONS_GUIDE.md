# Settings & Admin Permissions System Guide

## Overview

The **Settings (الإعدادات)** system provides comprehensive Admin management with **granular tab-visibility permissions**. A Super Admin can control exactly which system tabs each Admin can see and access.

---

## 🔑 Key Features

1. **Role-Based Access Control**
   - **Super Admin**: Full access to all tabs and the Settings page
   - **Admin**: Custom access to selected tabs only

2. **Granular Tab Permissions**
   - Assign specific system tabs to each Admin
   - Visual checkbox interface for easy permission management
   - Quick "Select All" / "Clear All" helpers

3. **Strict Enforcement**
   - **Navigation Filtering**: Tabs not assigned to an Admin do NOT appear in Sidebar or BottomNav
   - **Route Protection**: Direct URL access is blocked with automatic redirect to first allowed tab
   - **API Integration**: All admin data persisted to database with Prisma

4. **Clean UX**
   - RTL-compliant design matching the app's theme
   - Light/Dark mode support using design tokens
   - Responsive layout for mobile and desktop

---

## 📁 Files Created/Modified

### **New Files**

1. **`src/lib/tabRegistry.ts`**
   - Single source of truth for all system tabs
   - Canonical registry of tab keys, labels, icons, routes, and groups
   - Used by navigation, permissions UI, and access control

2. **`src/lib/AuthContext.tsx`**
   - React Context for managing current logged-in Admin
   - Provides `admin`, `login()`, `logout()`, `refreshAdmin()`
   - Persists session to localStorage (replace with secure tokens in production)

3. **`src/lib/permissions.ts`**
   - Permission helper functions
   - `isSuperAdmin()`, `canAccessTab()`, `canAccessRoute()`, `getVisibleTabs()`, `getGroupedVisibleTabs()`

4. **`src/app/api/admins/route.ts`**
   - `GET /api/admins` — List all admins
   - `POST /api/admins` — Create new admin

5. **`src/app/api/admins/[id]/route.ts`**
   - `GET /api/admins/:id` — Get single admin
   - `PATCH /api/admins/:id` — Update admin
   - `DELETE /api/admins/:id` — Delete admin

6. **`src/app/api/auth/login/route.ts`**
   - `POST /api/auth/login` — Login endpoint (plain text password for demo — hash in production)

7. **`src/app/settings/page.tsx`**
   - Main Settings UI
   - Admin list, create/edit form, tab permission selector
   - Only accessible to Super Admin

8. **`src/components/RouteGuard.tsx`**
   - Protects routes based on admin permissions
   - Shows login form if not authenticated
   - Redirects to first allowed tab if accessing unauthorized route

9. **`src/components/LoginForm.tsx`**
   - Clean login form component
   - Embeddable anywhere or as standalone page

### **Modified Files**

1. **`prisma/schema.prisma`**
   - Added `Admin` model with:
     - `username`, `password`, `displayName`, `role`, `allowedTabs` (JSON), `isActive`

2. **`prisma/seed.ts`**
   - Creates initial Super Admin on first seed:
     - Username: `admin`
     - Password: `admin123`

3. **`src/components/Sidebar.tsx`**
   - Now filters tabs based on `admin.allowedTabs`
   - Shows admin display name in footer

4. **`src/components/BottomNav.tsx`**
   - Now filters tabs based on `admin.allowedTabs`

5. **`src/app/layout.tsx`**
   - Wrapped with `<AuthProvider>` and `<RouteGuard>`

---

## 🗂️ Database Schema

### Admin Model

```prisma
model Admin {
  id          Int      @id @default(autoincrement())
  username    String   @unique
  password    String   // Plain text for demo — hash with bcrypt in production
  displayName String
  role        String   @default("admin") // "super_admin" or "admin"
  allowedTabs String   @default("[]")    // JSON array of tab keys, e.g. ["home", "players"]
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### Tab Keys (from `tabRegistry.ts`)

| Key             | Label (Arabic)      | Route              | Group      |
|-----------------|---------------------|--------------------|------------|
| `home`          | لوحة التحكم         | `/`                | الرئيسي    |
| `report`        | التقرير الشهري      | `/report`          | الرئيسي    |
| `players`       | اللاعبون            | `/players`         | الأعضاء    |
| `subscriptions` | الاشتراكات          | `/subscriptions`   | الأعضاء    |
| `checkin`       | تسجيل الحضور        | `/checkin`         | الأعضاء    |
| `visitors`      | الزوار              | `/visitors`        | الأعضاء    |
| `coaches`       | المدربون            | `/coaches`         | الإدارة    |
| `finance`       | المالية             | `/finance`         | الإدارة    |
| `branches`      | الفروع              | `/branches`        | الإدارة    |
| `settings`      | الإعدادات           | `/settings`        | النظام     |

---

## 🚀 Setup & Usage

### 1. Run Database Migration

```bash
npx prisma migrate dev --name add_admin_model
```

### 2. Seed Initial Super Admin

```bash
npm run db:seed
```

This creates:
- **Username**: `admin`
- **Password**: `admin123`
- **Role**: Super Admin (full access)

⚠️ **Change the password after first login!**

### 3. Start Development Server

```bash
npm run dev
```

### 4. Login

Navigate to any route. You'll be prompted to login.

Enter:
- **Username**: `admin`
- **Password**: `admin123`

### 5. Access Settings

Once logged in as Super Admin, click **الإعدادات (Settings)** in the sidebar.

### 6. Create New Admin

1. Click **إضافة مسؤول جديد (Add New Admin)**
2. Fill in:
   - **Username** (unique, lowercase, no spaces)
   - **Password**
   - **Display Name** (Arabic name shown in UI)
   - **Role**: 
     - **Super Admin**: Full access to everything
     - **Admin**: Select specific tabs
3. If Admin role, check the tabs you want to grant access to
4. Toggle **حساب نشط (Active Account)** on/off
5. Click **حفظ (Save)**

### 7. Edit/Delete Admin

- Click **تعديل (Edit)** to modify an admin's permissions or details
- Click the trash icon to delete an admin

---

## 🔒 Permission Enforcement

### Navigation Filtering

**Before**: All tabs visible to everyone

**Now**:
- Super Admin sees all tabs
- Regular Admin sees only tabs in their `allowedTabs` array
- If a tab is not assigned, it **does not appear** in Sidebar or BottomNav

### Route Protection

**Before**: Anyone could type any URL and access it

**Now**:
- `RouteGuard` checks if the logged-in Admin has permission for the current route
- If NO permission → redirect to first allowed tab
- If not logged in → show login form

### Example Scenario

**Admin "أحمد" is granted access to:**
- `home` (لوحة التحكم)
- `checkin` (تسجيل الحضور)
- `visitors` (الزوار)

**What "أحمد" sees:**
- Sidebar shows: لوحة التحكم, تسجيل الحضور, الزوار
- BottomNav shows: لوحة التحكم, تسجيل الحضور, الزوار

**What "أحمد" CANNOT access:**
- Settings page → redirect to home
- Finance page → redirect to home
- Typing `/finance` in URL → redirect to home

---

## 🎨 Design & Theme Compliance

✅ **RTL Layout**: All components `dir="rtl"`  
✅ **Light/Dark Mode**: Uses CSS custom properties from `globals.css`  
✅ **High Contrast**: Clean text on both light and dark surfaces  
✅ **Responsive**: Mobile-first design, works on all screen sizes  
✅ **Touch-Friendly**: 44px minimum tap targets  

---

## 📝 Adding a New Tab/Module

To add a new system tab (e.g., "Reports" or "Inventory"):

1. **Add to `tabRegistry.ts`**:

```typescript
{
  key: 'inventory',
  label: 'المخزون',
  Icon: Package,
  href: '/inventory',
  group: 'الإدارة',
}
```

2. **Create the page**: `src/app/inventory/page.tsx`

3. **Done!** The new tab will:
   - Appear in navigation (if Admin has access)
   - Show up in Settings permission selector
   - Be route-protected automatically

---

## 🔐 Security Notes (Production TODO)

### ⚠️ Current Implementation (Demo/Development)

1. **Plain Text Passwords**: Passwords stored as plain text in database
2. **localStorage Sessions**: Admin session stored in browser localStorage
3. **No Rate Limiting**: Login endpoint has no rate limiting
4. **No CSRF Protection**: No CSRF tokens on forms

### ✅ Production Recommendations

1. **Hash Passwords**: Use `bcrypt` or `argon2`

   ```typescript
   import bcrypt from 'bcrypt'
   const hashedPassword = await bcrypt.hash(password, 10)
   const isValid = await bcrypt.compare(password, admin.password)
   ```

2. **Secure Sessions**: Use NextAuth.js, JWT tokens, or HTTP-only cookies

3. **Rate Limiting**: Add rate limiting to `/api/auth/login`

4. **CSRF Protection**: Implement CSRF tokens for state-changing operations

5. **Environment Variables**: Store secrets in `.env` (never commit)

6. **Audit Logging**: Log all admin actions (create, update, delete, permission changes)

---

## 🧪 Testing the System

### Test Case 1: Super Admin Full Access

1. Login as `admin` / `admin123`
2. Verify all tabs visible in Sidebar and BottomNav
3. Navigate to `/settings` → should load
4. Navigate to `/finance` → should load
5. Try direct URL `/coaches` → should load

✅ **Expected**: Full access to all pages

### Test Case 2: Limited Admin Access

1. Login as Super Admin
2. Create new Admin "Ahmed" with only:
   - `home`
   - `checkin`
3. Logout (refresh or clear localStorage)
4. Login as "Ahmed"
5. Verify only "لوحة التحكم" and "تسجيل الحضور" visible in nav
6. Navigate to `/settings` → should redirect to `/` or `/checkin`
7. Try typing `/finance` in URL bar → should redirect

✅ **Expected**: Only allowed tabs visible, restricted routes inaccessible

### Test Case 3: Inactive Admin

1. Create Admin "Sara" with tabs assigned
2. Set "حساب نشط" to OFF
3. Logout
4. Try to login as "Sara" → should fail with "Account is inactive"

✅ **Expected**: Inactive admins cannot login

---

## 📚 API Reference

### Authentication

**POST /api/auth/login**

Request:
```json
{
  "username": "admin",
  "password": "admin123"
}
```

Response (200):
```json
{
  "admin": {
    "id": 1,
    "username": "admin",
    "displayName": "المسؤول الرئيسي",
    "role": "super_admin",
    "allowedTabs": [],
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Admin Management

**GET /api/admins**  
List all admins

**POST /api/admins**  
Create new admin

Request:
```json
{
  "username": "ahmed",
  "password": "password123",
  "displayName": "أحمد محمد",
  "role": "admin",
  "allowedTabs": ["home", "checkin", "visitors"],
  "isActive": true
}
```

**GET /api/admins/:id**  
Get single admin

**PATCH /api/admins/:id**  
Update admin

Request:
```json
{
  "displayName": "أحمد عبدالله",
  "allowedTabs": ["home", "checkin"],
  "isActive": false
}
```

**DELETE /api/admins/:id**  
Delete admin

---

## 🛠️ Troubleshooting

### "Settings tab not visible"

**Cause**: Not logged in as Super Admin

**Solution**: Login with `admin` / `admin123` or grant `settings` tab to your admin account

### "Tabs not filtering correctly"

**Cause**: Old localStorage session cached

**Solution**: Clear browser localStorage and re-login:

```javascript
// In browser console
localStorage.clear()
location.reload()
```

### "Permission denied after login"

**Cause**: Admin has zero allowed tabs

**Solution**: Login as Super Admin, edit the admin, assign at least one tab

### "Database error on /api/admins"

**Cause**: Migration not run

**Solution**: Run migration:

```bash
npx prisma migrate dev
```

---

## 📦 Summary

### What Was Built

✅ Full Admin management system (CRUD)  
✅ Granular tab-level permissions  
✅ Super Admin & regular Admin roles  
✅ Tab registry (single source of truth)  
✅ Permission-based navigation filtering  
✅ Route guards for direct URL access  
✅ Login/logout flow  
✅ Clean Settings UI with permission selector  
✅ RTL + Light/Dark mode compliant  
✅ Database persistence with Prisma  
✅ Type-safe TypeScript throughout  

### What Still Needs Work (Production)

⚠️ Password hashing (bcrypt/argon2)  
⚠️ Secure session management (JWT/NextAuth)  
⚠️ Rate limiting on login  
⚠️ CSRF protection  
⚠️ Audit logging  
⚠️ Password reset flow  
⚠️ Two-factor authentication (optional)  

---

## 👨‍💻 Developer Notes

- **Adding new tabs**: Just update `tabRegistry.ts` — everything else is automatic
- **Styling**: All design tokens in `globals.css` and `styles.ts`
- **Auth state**: Managed in `AuthContext.tsx` via React Context
- **Database**: SQLite via Prisma (switch to PostgreSQL/MySQL for production)
- **Icons**: Lucide React icons throughout

---

## 📞 Support

For questions or issues:
1. Check this guide first
2. Review code comments in `tabRegistry.ts`, `permissions.ts`, `AuthContext.tsx`
3. Inspect browser console for errors
4. Check Prisma Studio: `npm run db:studio`

---

**Built with ❤️ for زيدان ERP**
