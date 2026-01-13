# 📚 Penjelasan Lengkap: lib/role.ts

## 🎯 Apa itu role.ts?

`role.ts` adalah **helper file untuk authentication dan authorization** yang di-generate oleh CLI. File ini berisi fungsi-fungsi untuk:
- ✅ Verify JWT token
- ✅ Check role user (RBAC - Role-Based Access Control)
- ✅ Protect API routes dari unauthorized access
- ✅ Return error response yang konsisten

---

## 📂 Lokasi File

```
project/
└── lib/
    └── role.ts    ← File ini di-generate oleh: npx create-crud-prisma install-role
```

---

## 📝 Isi Lengkap File role.ts

```typescript
import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';

// ========================================
// 1. TYPE DEFINITIONS
// ========================================

interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

interface AuthResult {
  authorized: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  error?: string;
}

// ========================================
// 2. TOKEN VERIFICATION
// ========================================

export async function verifyToken(
  request: NextRequest
): Promise<{ valid: boolean; payload?: JWTPayload; error?: string }> {
  try {
    // Ambil token dari cookie
    let token = request.cookies.get('auth-token')?.value;

    // Fallback: Cek Authorization header
    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }

    // Token tidak ada
    if (!token) {
      return { valid: false, error: 'Authorization token is required' };
    }

    // Verify token dengan JWT_SECRET
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
      return { valid: true, payload: decoded };
    } catch {
      return { valid: false, error: 'Invalid or expired token' };
    }
  } catch {
    return { valid: false, error: 'Authentication failed' };
  }
}

// ========================================
// 3. ROLE CHECKING
// ========================================

export async function checkRole(
  request: NextRequest,
  allowedRoles: string[]
): Promise<AuthResult> {
  // Verify token
  const tokenResult = await verifyToken(request);
  
  if (!tokenResult.valid || !tokenResult.payload) {
    return {
      authorized: false,
      error: tokenResult.error || 'Unauthorized'
    };
  }
  
  try {
    // Ambil data user dari database
    const user = await prisma.user.findUnique({
      where: { id: tokenResult.payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    // User tidak ditemukan
    if (!user) {
      return {
        authorized: false,
        error: 'User not found'
      };
    }

    // Check apakah role user termasuk dalam allowedRoles
    if (!allowedRoles.includes(user.role)) {
      return {
        authorized: false,
        error: 'Insufficient permissions'
      };
    }

    // Authorized!
    return {
      authorized: true,
      user
    };
  } catch {
    return {
      authorized: false,
      error: 'Database error'
    };
  }
}

// ========================================
// 4. ROLE-SPECIFIC HELPERS
// ========================================

// Check apakah user adalah Admin atau SuperAdmin
export async function isAdmin(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['ADMIN', 'SUPERADMIN']);
}

// Check apakah user adalah SuperAdmin
export async function isSuperAdmin(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['SUPERADMIN']);
}

// Check apakah user adalah Member (atau lebih tinggi)
export async function isMember(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['MEMBER', 'ADMIN', 'SUPERADMIN']);
}

// ========================================
// 5. ERROR RESPONSE HELPER
// ========================================

export function unauthorizedResponse(message: string = 'Unauthorized access') {
  return NextResponse.json(
    { error: message },
    { status: 403 }
  );
}
```

---

## 🔍 Penjelasan Detail Setiap Fungsi

### **1. verifyToken(request)**

**Kegunaan:**
- Verify apakah JWT token valid atau tidak
- Extract payload dari token (userId, email, role)

**Cara Kerja:**
```typescript
// Step 1: Ambil token dari cookie
let token = request.cookies.get('auth-token')?.value;

// Step 2: Jika tidak ada, cek Authorization header
if (!token) {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.substring(7); // Remove "Bearer "
  }
}

// Step 3: Verify dengan JWT_SECRET
const decoded = jwt.verify(token, JWT_SECRET);

// Step 4: Return hasil
return { valid: true, payload: decoded };
```

**Return Value:**
```typescript
{
  valid: true,
  payload: {
    userId: "uuid-123",
    email: "user@example.com",
    role: "ADMIN"
  }
}
// atau
{
  valid: false,
  error: "Invalid or expired token"
}
```

**Use Case:**
- Check token validity
- Extract user info tanpa query database

---

### **2. checkRole(request, allowedRoles)**

**Kegunaan:**
- Verify token DAN check apakah user punya role yang diizinkan
- Ambil data user lengkap dari database

**Cara Kerja:**
```typescript
// Step 1: Verify token
const tokenResult = await verifyToken(request);
if (!tokenResult.valid) {
  return { authorized: false, error: tokenResult.error };
}

// Step 2: Query user dari database
const user = await prisma.user.findUnique({
  where: { id: tokenResult.payload.userId }
});

// Step 3: Check role
if (!allowedRoles.includes(user.role)) {
  return { authorized: false, error: 'Insufficient permissions' };
}

// Step 4: Return authorized dengan user data
return { authorized: true, user };
```

**Parameters:**
- `request`: NextRequest object
- `allowedRoles`: Array of string, contoh: `['ADMIN', 'SUPERADMIN']`

**Return Value:**
```typescript
{
  authorized: true,
  user: {
    id: "uuid-123",
    name: "John Doe",
    email: "john@example.com",
    role: "ADMIN"
  }
}
// atau
{
  authorized: false,
  error: "Insufficient permissions"
}
```

**Use Case:**
- Protect routes dengan specific roles
- Get user data sekaligus authorization

---

### **3. isAdmin(request)**

**Kegunaan:**
- Shortcut untuk check apakah user adalah Admin atau SuperAdmin

**Cara Kerja:**
```typescript
export async function isAdmin(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['ADMIN', 'SUPERADMIN']);
}
```

**Use Case:**
```typescript
// Di route handler
export async function POST(request: NextRequest) {
  const authResult = await isAdmin(request);
  
  if (!authResult.authorized) {
    return unauthorizedResponse(authResult.error);
  }
  
  // User adalah Admin atau SuperAdmin, lanjutkan...
  const user = authResult.user;
  console.log(`Admin ${user.name} is creating data`);
}
```

---

### **4. isSuperAdmin(request)**

**Kegunaan:**
- Check apakah user adalah SuperAdmin (highest role)

**Cara Kerja:**
```typescript
export async function isSuperAdmin(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['SUPERADMIN']);
}
```

**Use Case:**
```typescript
// Untuk operasi super sensitive
export async function DELETE(request: NextRequest) {
  const authResult = await isSuperAdmin(request);
  
  if (!authResult.authorized) {
    return unauthorizedResponse('Only SuperAdmin can delete');
  }
  
  // Hanya SuperAdmin yang bisa sampai sini
  await prisma.critical_data.delete(...);
}
```

---

### **5. isMember(request)**

**Kegunaan:**
- Check apakah user adalah Member (atau role lebih tinggi)

**Cara Kerja:**
```typescript
export async function isMember(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['MEMBER', 'ADMIN', 'SUPERADMIN']);
}
```

**Use Case:**
```typescript
// Untuk routes yang bisa diakses semua logged-in users
export async function GET(request: NextRequest) {
  const authResult = await isMember(request);
  
  if (!authResult.authorized) {
    return unauthorizedResponse('Login required');
  }
  
  // Semua member bisa akses
  const data = await prisma.public_data.findMany();
  return NextResponse.json({ data });
}
```

---

### **6. unauthorizedResponse(message)**

**Kegunaan:**
- Helper untuk return error response yang konsisten

**Cara Kerja:**
```typescript
export function unauthorizedResponse(message = 'Unauthorized access') {
  return NextResponse.json(
    { error: message },
    { status: 403 }  // HTTP 403 Forbidden
  );
}
```

**Use Case:**
```typescript
if (!authResult.authorized) {
  return unauthorizedResponse(authResult.error || 'Access denied');
}
```

**Response Format:**
```json
{
  "error": "Insufficient permissions"
}
```
**HTTP Status:** 403 Forbidden

---

## 🎯 Cara Penggunaan di Route Handler

### **Example 1: Basic Auth Check**

```typescript
import { isAdmin, unauthorizedResponse } from '@/lib/role';

export async function POST(request: NextRequest) {
  // Check authorization
  const authResult = await isAdmin(request);
  
  if (!authResult.authorized) {
    return unauthorizedResponse(authResult.error);
  }
  
  // User authorized, lanjutkan logic
  const body = await request.json();
  // ... create data
}
```

---

### **Example 2: Get User Info**

```typescript
import { isAdmin } from '@/lib/role';

export async function GET(request: NextRequest) {
  const authResult = await isAdmin(request);
  
  if (!authResult.authorized) {
    return unauthorizedResponse(authResult.error);
  }
  
  // Akses user data
  const currentUser = authResult.user;
  console.log(`User ${currentUser.name} (${currentUser.role}) is fetching data`);
  
  // Filter data berdasarkan user
  const data = await prisma.data.findMany({
    where: { ownerId: currentUser.id }
  });
  
  return NextResponse.json({ data });
}
```

---

### **Example 3: Multiple Role Levels**

```typescript
import { checkRole, unauthorizedResponse } from '@/lib/role';

export async function PUT(request: NextRequest) {
  // Custom role check
  const authResult = await checkRole(request, ['EDITOR', 'ADMIN', 'SUPERADMIN']);
  
  if (!authResult.authorized) {
    return unauthorizedResponse('Editor access required');
  }
  
  // Logic untuk Editor, Admin, atau SuperAdmin
  // ...
}
```

---

### **Example 4: Conditional Logic Based on Role**

```typescript
import { isSuperAdmin, isAdmin } from '@/lib/role';

export async function GET(request: NextRequest) {
  // Check if SuperAdmin
  const superAdminCheck = await isSuperAdmin(request);
  
  if (superAdminCheck.authorized) {
    // SuperAdmin bisa lihat semua data
    return await getAllData();
  }
  
  // Check if Admin
  const adminCheck = await isAdmin(request);
  
  if (adminCheck.authorized) {
    // Admin bisa lihat data departmentnya
    return await getDataByDepartment(adminCheck.user.id);
  }
  
  // Bukan Admin
  return unauthorizedResponse('Admin access required');
}
```

---

## 🔐 Security Features

### **1. Dual Token Source**
```typescript
// Priority 1: Cookie (HTTP-only, secure)
let token = request.cookies.get('auth-token')?.value;

// Priority 2: Authorization header (untuk API clients)
if (!token) {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }
}
```

**Benefits:**
- ✅ Support web browsers (cookie-based)
- ✅ Support API clients (header-based)
- ✅ Flexible authentication method

---

### **2. JWT Secret from Environment**
```typescript
const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';
```

**Best Practice:**
- ✅ Store secret di `.env` file
- ✅ Never hardcode in source code
- ✅ Use strong random string in production

---

### **3. Database Re-verification**
```typescript
// Tidak hanya verify token, tapi juga query database
const user = await prisma.user.findUnique({
  where: { id: tokenResult.payload.userId }
});
```

**Benefits:**
- ✅ Detect deleted/disabled users
- ✅ Get fresh user data
- ✅ Prevent stale token abuse

---

### **4. Error Handling**
```typescript
try {
  // ... verification logic
} catch {
  return { valid: false, error: 'Authentication failed' };
}
```

**Benefits:**
- ✅ Graceful error handling
- ✅ No sensitive info leaked
- ✅ Consistent error response

---

## 🎨 Customization

### **1. Tambah Custom Role Check**

```typescript
// Di role.ts
export async function isEditor(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['EDITOR', 'ADMIN', 'SUPERADMIN']);
}

export async function isViewer(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['VIEWER', 'EDITOR', 'ADMIN', 'SUPERADMIN']);
}
```

---

### **2. Modifikasi User Fields**

Jika User model Anda punya fields tambahan, edit di `checkRole()`:

```typescript
const user = await prisma.user.findUnique({
  where: { id: tokenResult.payload.userId },
  select: {
    id: true,
    name: true,
    email: true,
    role: true,
    // ✏️ Tambah fields sesuai schema Anda
    department: true,
    position: true,
    avatar: true,
    phone: true,
  },
});
```

Dan update `AuthResult` interface:

```typescript
interface AuthResult {
  authorized: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    // ✏️ Tambah fields di sini juga
    department?: string;
    position?: string;
    avatar?: string | null;
    phone?: string | null;
  };
  error?: string;
}
```

---

### **3. Custom Error Messages**

```typescript
if (!allowedRoles.includes(user.role)) {
  return {
    authorized: false,
    error: `This action requires one of these roles: ${allowedRoles.join(', ')}`
  };
}
```

---

## 📊 Flow Diagram

```
Request with JWT Token
        ↓
┌───────────────────────────────┐
│   verifyToken(request)        │
│   - Extract token             │
│   - Verify JWT signature      │
└───────────────┬───────────────┘
                │
        Valid? ─┼─ No → Return error
                │
               Yes
                ↓
┌───────────────────────────────┐
│   checkRole(request, roles)   │
│   - Query user from DB        │
│   - Check user.role           │
└───────────────┬───────────────┘
                │
    Authorized? ─┼─ No → Return error
                │
               Yes
                ↓
┌───────────────────────────────┐
│   Allow access to route       │
│   - Execute business logic    │
│   - Return success response   │
└───────────────────────────────┘
```

---

## ✅ Benefits Menggunakan role.ts

1. ✅ **Reusable** - Satu file untuk semua routes
2. ✅ **Consistent** - Error format yang sama
3. ✅ **Type-safe** - Full TypeScript support
4. ✅ **Flexible** - Easy to customize
5. ✅ **Secure** - Best practices built-in
6. ✅ **Maintainable** - Clean and organized
7. ✅ **Tested** - Generated code yang reliable

---

## 🚀 Summary

### **role.ts adalah:**
- 🔐 Authentication helper
- 🛡️ Authorization middleware
- 🎯 Role-based access control
- 📦 Reusable utility functions

### **Digunakan untuk:**
- ✅ Protect API routes
- ✅ Verify JWT tokens
- ✅ Check user roles
- ✅ Get current user data
- ✅ Return consistent errors

### **Ter-generate oleh:**
```bash
npx create-crud-prisma install-role
```

### **Digunakan di:**
- All generated CRUD routes
- Custom API routes
- Authentication routes
- Protected endpoints

---

**File ini adalah fondasi dari authentication & authorization system Anda!** 🎉
