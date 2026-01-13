# 🚀 Prisma Prenji v1

CLI tool untuk generate Next.js 16 + Prisma 7 CRUD & Authentication routes dengan MariaDB support.

## ✨ Features

- 🔐 **Authentication System** - Register, Login, Email Verification, Logout
- 🛡️ **Role-Based Access Control (RBAC)** - Admin, SuperAdmin, Member roles
- 📧 **Email Verification** - Nodemailer integration untuk verifikasi email
- 🔧 **CRUD Generator** - Auto-generate REST API routes dari Prisma models
- 🗄️ **Prisma 7 + MariaDB** - Full support untuk Prisma 7 dengan MariaDB adapter
- 🔄 **Soft Delete** - Automatic soft delete support jika model punya field `deletedAt`
- ✅ **Relation Validation** - Auto-validate foreign key relationships
- 📝 **TypeScript Support** - Generated code dalam TypeScript
- 🔑 **JWT Authentication** - Secure token-based authentication
- 📊 **Pagination** - Built-in pagination untuk list endpoints

## 📋 Prerequisites

- Node.js >= 18
- Next.js 16 project (App Router)
- npm, yarn, pnpm, atau bun
- MariaDB database

## 🚀 Quick Start

### Step 1: Install Dependencies

```bash
npx prisma-prenji-v1 install-deps
```

**Apa yang dilakukan:**
- Install bcryptjs untuk password hashing
- Install jsonwebtoken untuk JWT authentication
- Install @prisma/client untuk database access
- Install nodemailer untuk email verification
- Install @types packages untuk TypeScript projects

### Step 2: Setup Database

```bash
npx prisma-prenji-v1 setup-database
```

**Apa yang dilakukan:**
- Install Prisma 7 dan MariaDB adapter
- Generate prisma/schema.prisma
- Setup DATABASE_URL di .env
- Configure Prisma client output path
- Initialize Prisma client

**Interactive prompts:**
- Database host (default: localhost)
- Database port (default: 3306)
- Database name
- Database user (default: root)
- Database password

**Output files:**
- `prisma/schema.prisma` - Prisma schema dengan MariaDB provider (tanpa url, menggunakan adapter)
- `.env` - Environment variables dengan DATABASE_HOST, DATABASE_USER, dll

**Next:** Define your models di `prisma/schema.prisma`

### Step 3a: Install Helpers

```bash
# Install RBAC helper
npx prisma-prenji-v1 install-role-helper

# Install Email helper
npx prisma-prenji-v1 install-email-helper
```

**install-role-helper menghasilkan:**
- `lib/role.ts` - Role-based access control functions
  - `verifyToken()` - Verify JWT token
  - `checkRole()` - Check user role
  - `isAdmin()` - Check if user is Admin/SuperAdmin
  - `isSuperAdmin()` - Check if user is SuperAdmin
  - `isMember()` - Check if user is Member/Admin/SuperAdmin
  - `unauthorizedResponse()` - Return 403 response

**install-email-helper menghasilkan:**
- `lib/mailer.ts` - Email verification functions
  - `sendVerificationEmail()` - Send verification email dengan token
  - `verifyEmailToken()` - Verify email token
  - `sendPasswordResetEmail()` - Send password reset email (template)

**Required .env variables:**
```env
JWT_SECRET=your-secret-key-here
APP_URL=http://localhost:3000

# Mail configuration
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM="Your App Name <noreply@yourapp.com>"
```

### Step 3b: Generate Authentication Routes

```bash
npx prisma-prenji-v1 generate-auth
```

**Apa yang dilakukan:**
- Generate authentication API routes
- Validate User model di schema.prisma
- Check required fields (name, email, password, role, verifiedAt)
- Generate route files

**Required User model schema:**
```prisma
model User {
  id          String    @id @default(cuid())
  name        String
  email       String    @unique
  password    String
  role        String    @default("MEMBER")
  verifiedAt  DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime?
}
```

**Generated files:**
```
app/api/auth/
├── register/route.ts       - POST /api/auth/register
├── login/route.ts          - POST /api/auth/login
├── me/route.ts            - GET /api/auth/me
├── logout/route.ts        - POST /api/auth/logout
├── verify/route.ts        - POST /api/auth/verify
└── resend-verification/route.ts - POST /api/auth/resend-verification
```

**API Endpoints:**

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user + send verification email | ❌ |
| POST | `/api/auth/login` | Login & get JWT token | ❌ |
| GET | `/api/auth/me` | Get current user data | ✅ |
| POST | `/api/auth/logout` | Logout & clear cookies | ✅ |
| POST | `/api/auth/verify` | Verify email with token | ❌ |
| POST | `/api/auth/resend-verification` | Resend verification email | ❌ |

### Step 4: Generate CRUD Routes

**Generate for specific model:**
```bash
npx prisma-prenji-v1 generate-crud --model YourModel
```

**Generate for ALL models at once:**
```bash
npx prisma-prenji-v1 generate-crud
```

**Example:**
```bash
# Generate CRUD for specific model
npx prisma-prenji-v1 generate-crud --model Post
npx prisma-prenji-v1 generate-crud --model Category --skip-relation-validation

# Generate CRUD for ALL models in schema.prisma
npx prisma-prenji-v1 generate-crud
```

**Apa yang dilakukan:**
- Read Prisma schema
- Find specified model (or all models if not specified)
- Generate CRUD routes dengan role protection (Admin only)
- Auto-detect soft delete (deletedAt field)
- Validate foreign key relationships (unless skipped)
- Handle enum fields
- Hash password fields automatically

**Generated files:**
```
app/api/{model}/
├── route.ts       - GET (list with pagination), POST (create)
└── [id]/route.ts  - GET (by id), PUT (update), DELETE (soft/hard delete)
```

**API Endpoints untuk model Post:**

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/post?page=1&limit=10` | Get all posts (paginated) | ✅ Admin |
| POST | `/api/post` | Create new post | ✅ Admin |
| GET | `/api/post/[id]` | Get post by ID | ✅ Admin |
| PUT | `/api/post/[id]` | Update post | ✅ Admin |
| DELETE | `/api/post/[id]` | Delete post (soft/hard) | ✅ Admin |

**Features:**
- ✅ Pagination (query params: page, limit)
- ✅ Soft delete support (auto-detect `deletedAt` field)
- ✅ Foreign key validation
- ✅ Enum field handling
- ✅ Password hashing (bcrypt)
- ✅ Role-based access control
- ✅ Exclude password field from response

## 📖 Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     INSTALLATION FLOW                        │
└─────────────────────────────────────────────────────────────┘

1️⃣  install-deps
    │
    ├─► Install bcryptjs, jsonwebtoken, @prisma/client
    ├─► Install nodemailer
    └─► Install TypeScript types (if TS project)
    
2️⃣  setup-database
    │
    ├─► Install Prisma 7 + @prisma/adapter-mariadb
    ├─► Generate prisma/schema.prisma
    ├─► Configure DATABASE_URL in .env
    ├─► Setup Prisma client generator
    └─► npx prisma generate
    
    ⚠️  MANUAL STEP: Define your models in prisma/schema.prisma
    
3️⃣  install-role-helper
    │
    └─► Generate lib/role.ts (RBAC functions)
    
    install-email-helper
    │
    └─► Generate lib/mailer.ts (Email functions)
    
    ⚠️  MANUAL STEP: Configure .env with JWT_SECRET, MAIL_* vars
    
4️⃣  generate-auth
    │
    ├─► Validate User model in schema
    ├─► Check required fields
    └─► Generate app/api/auth/* routes
    
5️⃣  generate-crud --model YourModel
    │
    ├─► Read Prisma schema
    ├─► Validate model exists
    ├─► Check relationships
    └─► Generate app/api/{model}/* routes
    
    🔄  Repeat Step 5 for each model

┌─────────────────────────────────────────────────────────────┐
│                   RUNTIME FLOW (AUTH)                        │
└─────────────────────────────────────────────────────────────┘

Registration Flow:
POST /api/auth/register
  │
  ├─► Validate input (email format, password length)
  ├─► Check if email already exists
  ├─► Hash password (bcrypt)
  ├─► Create user in database
  ├─► Send verification email (with JWT token)
  └─► Return success message

Email Verification Flow:
POST /api/auth/verify
  │
  ├─► Receive token from email link
  ├─► Verify JWT token
  ├─► Check if user exists
  ├─► Update verifiedAt timestamp
  └─► Return success message

Login Flow:
POST /api/auth/login
  │
  ├─► Validate input
  ├─► Find user by email
  ├─► Check if email is verified
  ├─► Verify password (bcrypt.compare)
  ├─► Generate JWT token
  ├─► Set HTTP-only cookie
  └─► Return user data + token

Get Current User Flow:
GET /api/auth/me
  │
  ├─► Extract token from cookie or Authorization header
  ├─► Verify JWT token
  ├─► Fetch user from database
  └─► Return user data (exclude password)

Logout Flow:
POST /api/auth/logout
  │
  ├─► Clear auth-token cookie
  └─► Return success message

┌─────────────────────────────────────────────────────────────┐
│                  RUNTIME FLOW (CRUD)                         │
└─────────────────────────────────────────────────────────────┘

List Items (GET /api/{model}):
  │
  ├─► Verify admin role (isAdmin middleware)
  ├─► Parse pagination params (page, limit)
  ├─► Count total items (exclude soft deleted)
  ├─► Fetch items with pagination
  ├─► Calculate total pages
  └─► Return paginated data

Create Item (POST /api/{model}):
  │
  ├─► Verify admin role
  ├─► Validate required fields
  ├─► Validate foreign key relationships
  ├─► Hash password field (if exists)
  ├─► Create item in database
  └─► Return created item

Get Item by ID (GET /api/{model}/[id]):
  │
  ├─► Verify admin role
  ├─► Find item by ID (exclude soft deleted)
  ├─► Check if exists
  └─► Return item data

Update Item (PUT /api/{model}/[id]):
  │
  ├─► Verify admin role
  ├─► Find item by ID
  ├─► Validate foreign key relationships (if updating)
  ├─► Hash password (if updating password)
  ├─► Update item in database
  └─► Return updated item

Delete Item (DELETE /api/{model}/[id]):
  │
  ├─► Verify admin role
  ├─► Find item by ID
  ├─► Check if exists
  ├─► Soft delete (if deletedAt field exists)
  │   └─► Update deletedAt = now()
  └─► OR Hard delete (if no deletedAt field)
      └─► Delete from database
```

## 📝 Example: Complete Setup

```bash
# 1. Create Next.js project
npx create-next-app@latest my-app --webpack

# 2. Navigate to project
cd my-app

# 3. Install dependencies
npx prisma-prenji-v1 install-deps

# 4. Setup database
npx prisma-prenji-v1 setup-database

# 5. Edit prisma/schema.prisma

# 6. Run Prisma migration
npx prisma migrate dev --name init

# 7. Install helpers
npx prisma-prenji-v1 install-role-helper
npx prisma-prenji-v1 install-email-helper

# 8. Configure .env
# Add JWT_SECRET, APP_URL, MAIL_* variables

# 9. Generate auth routes
npx prisma-prenji-v1 generate-auth

# 10. Generate CRUD for all models
npx prisma-prenji-v1 generate-crud

# Or generate for specific model only
npx prisma-prenji-v1 generate-crud --model Post

# 11. Start dev server
npm run dev
```

## 🔧 Command Reference

### Primary Commands

| Command | Description | Step |
|---------|-------------|------|
| `install-deps` | Install all required dependencies | 1 |
| `setup-database` | Setup Prisma with MariaDB | 2 |
| `install-role-helper` | Install lib/role.ts (RBAC) | 3a |
| `install-email-helper` | Install lib/mailer.ts | 3a |
| `generate-auth` | Generate auth API routes | 3b |
| `generate-crud --model <Model>` | Generate CRUD API routes | 4 |
| `debug` | Show diagnostic information | - |

### Legacy Aliases (for backward compatibility)

| Legacy Command | New Command |
|----------------|-------------|
| `init` | `install-deps` |
| `setup-prisma` | `setup-database` |
| `generate --model <Model>` | `generate-crud --model <Model>` |
| `install-role` | `install-role-helper` |
| `install-auth-helper` | `install-role-helper` |
| `install-mailer` | `install-email-helper` |

### Options

**generate-crud options:**
- `-m, --model <model>` - Model name (optional: generates ALL models if not specified)
- `-o, --output <path>` - Output directory (default: app/api)
- `--skip-relation-validation` - Skip foreign key validation

**generate-auth options:**
- `-o, --output <path>` - Output directory (default: app/api/auth)

## 🛡️ Security Features

- ✅ Password hashing dengan bcryptjs (10 rounds)
- ✅ JWT token authentication dengan expiry (7 days)
- ✅ HTTP-only cookies untuk token storage
- ✅ Email verification sebelum login
- ✅ Role-based access control (RBAC)
- ✅ Rate limiting untuk resend verification (5 minutes)
- ✅ Secure token verification
- ✅ SQL injection protection (Prisma ORM)

## 🔑 Environment Variables

```env
# Database Configuration (Prisma 7 with MariaDB Adapter)
DATABASE_HOST="localhost"
DATABASE_PORT="3306"
DATABASE_USER="root"
DATABASE_PASSWORD="your-password"
DATABASE_NAME="mydb"

# JWT Authentication
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
APP_URL="http://localhost:3000"

# Email Configuration (Gmail example)
MAIL_HOST="smtp.gmail.com"
MAIL_PORT="587"
MAIL_USER="your-email@gmail.com"
MAIL_PASSWORD="your-app-specific-password"
MAIL_FROM="Your App <noreply@yourapp.com>"
```

**Note:** Prisma 7 dengan MariaDB adapter **tidak memerlukan DATABASE_URL**. Koneksi database menggunakan adapter dengan parameter individual (host, port, user, password, database).

## 📚 API Documentation

### Authentication Endpoints

#### POST /api/auth/register
Register new user and send verification email.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "MEMBER"
}
```

**Response (201):**
```json
{
  "message": "Registration successful. Please check your email to verify your account.",
  "user": {
    "id": "cm123abc",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "MEMBER",
    "createdAt": "2025-12-24T10:00:00.000Z"
  }
}
```

#### POST /api/auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "user": {
    "id": "cm123abc",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "MEMBER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### GET /api/auth/me
Get current authenticated user.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "user": {
    "id": "cm123abc",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "MEMBER",
    "verifiedAt": "2025-12-24T10:05:00.000Z",
    "createdAt": "2025-12-24T10:00:00.000Z",
    "updatedAt": "2025-12-24T10:05:00.000Z"
  }
}
```

### CRUD Endpoints

#### GET /api/{model}?page=1&limit=10
List items with pagination (Admin only).

**Response (200):**
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  }
}
```

#### POST /api/{model}
Create new item (Admin only).

#### GET /api/{model}/[id]
Get item by ID (Admin only).

#### PUT /api/{model}/[id]
Update item (Admin only).

#### DELETE /api/{model}/[id]
Delete item - soft delete if `deletedAt` exists, otherwise hard delete (Admin only).

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT

## 👨‍💻 Author

Created with ❤️ by the Prisma Prenji team

---

**Need help?** Run `npx prisma-prenji-v1 --help` or `npx prisma-prenji-v1 debug`
