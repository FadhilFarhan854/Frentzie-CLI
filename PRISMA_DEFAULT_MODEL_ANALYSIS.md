# 🔍 Analisis: Default User Model di Prisma Schema

## 📊 Situasi Saat Ini

### Command: `setup-prisma`

**Yang Dilakukan:**
```javascript
execSync('npx prisma init --datasource-provider mysql --output ../generated/prisma');
```

**Hasil:**
- ✅ Membuat `prisma/schema.prisma` 
- ✅ Konfigurasi datasource MySQL
- ✅ Set output directory ke `../generated/prisma`
- ❌ **Schema KOSONG** - User harus manual tambah models

**Generated Schema (Current):**
```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../generated/prisma"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

// ❌ KOSONG - Tidak ada model
```

---

## 💡 Solusi: Tambah Default User Model

### ✅ SANGAT FEASIBLE & RECOMMENDED!

**Keuntungan:**
1. ✅ User langsung bisa jalankan `generate-auth` tanpa edit schema
2. ✅ Konsisten dengan requirement CLI (name, email, password, role)
3. ✅ Best practices built-in (timestamps, soft delete, unique constraints)
4. ✅ Ready untuk production
5. ✅ User tetap bisa customize/extend model

---

## 📝 Implementasi yang Disarankan

### **Opsi 1: Default User Model (Recommended)**

Generate schema dengan User model yang sudah include:

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../generated/prisma"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

// Default User Model
model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  role      String   @default("MEMBER")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  @@map("users")
}
```

**Features:**
- ✅ 4 required fields: name, email, password, role
- ✅ UUID primary key
- ✅ Unique email constraint
- ✅ Default role = "MEMBER"
- ✅ Timestamps (createdAt, updatedAt)
- ✅ Soft delete (deletedAt)
- ✅ Table name mapping (`@@map("users")`)

---

### **Opsi 2: User Model + Enum (Better)**

Include role enum untuk type safety:

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../generated/prisma"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

// Role Enum
enum Role {
  MEMBER
  ADMIN
  SUPERADMIN
}

// Default User Model
model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(MEMBER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  @@map("users")
}
```

**Extra Benefits:**
- ✅ Type-safe roles
- ✅ Database-level enum validation
- ✅ Better IDE autocomplete
- ✅ Prevent typo dalam role values

---

### **Opsi 3: Extended User Model (Most Complete)**

Include common fields yang sering dibutuhkan:

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../generated/prisma"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

// Role Enum
enum Role {
  MEMBER
  ADMIN
  SUPERADMIN
}

// Default User Model with common fields
model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(MEMBER)
  
  // Optional common fields
  phone     String?
  avatar    String?
  bio       String?  @db.Text
  
  // Timestamps
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?
  
  // Indexes
  @@index([email])
  @@map("users")
}
```

**Extra Fields:**
- ✅ phone (optional)
- ✅ avatar (optional)
- ✅ bio (optional, TEXT type)
- ✅ Email index untuk performance

---

## 🎯 Rekomendasi Implementation

### **Pilihan Terbaik: Opsi 2 (User Model + Enum)**

**Alasan:**
1. ✅ Balance antara simple dan complete
2. ✅ Type-safe dengan enum
3. ✅ Tidak terlalu banyak fields (user bisa tambah sendiri)
4. ✅ Cover semua requirement CLI
5. ✅ Production-ready

---

## 🔧 Code Implementation

### **Update `setupPrisma()` function:**

```javascript
async function setupPrisma() {
  try {
    console.log(chalk.blue('🔧 Setting up Prisma 7 with MariaDB adapter...\n'));

    // ... existing code (prompts, DATABASE_URL, .env) ...

    // 3. Run prisma init
    try {
      execSync('npx prisma init --datasource-provider mysql --output ../generated/prisma', {
        stdio: 'inherit',
        cwd: process.cwd(),
      });
      console.log(chalk.green('✅ Prisma initialized\n'));
    } catch (error) {
      console.error(chalk.red('❌ Failed to initialize Prisma:'), error.message);
      return;
    }

    // ✨ NEW: Update schema with default User model
    const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
    const defaultSchema = `generator client {
  provider = "prisma-client-js"
  output   = "../generated/prisma"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

// Role Enum
enum Role {
  MEMBER
  ADMIN
  SUPERADMIN
}

// Default User Model
model User {
  id        String   @id @default(cuid())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(MEMBER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  @@map("users")
}
`;

    await fs.writeFile(schemaPath, defaultSchema);
    console.log(chalk.green('✅ Default User model added to schema\n'));

    // ... rest of the code (create .env, lib/prisma.ts) ...
    
    console.log(chalk.yellow('\n📝 Next steps:'));
    console.log(chalk.gray('   1. Review prisma/schema.prisma (User model included)'));
    console.log(chalk.gray('   2. Add more models if needed'));
    console.log(chalk.gray('   3. Run: npx prisma migrate dev --name init'));
    console.log(chalk.gray('   4. Run: npx prisma generate'));
    console.log(chalk.gray('   5. Run: npx create-crud-prisma install-role'));
    console.log(chalk.gray('   6. Run: npx create-crud-prisma generate-auth'));
    
  } catch (error) {
    console.error(chalk.red('❌ Error during Prisma setup:'), error);
    throw error;
  }
}
```

---

## 📊 User Experience Comparison

### **Before (Current):**
```bash
$ npx create-crud-prisma setup-prisma
✅ Prisma initialized
✅ .env file created
✅ lib/prisma.ts created

📝 Next steps:
   1. Update your prisma/schema.prisma with your models  ← ❌ User harus manual
   2. Run: npx prisma migrate dev --name init
```

User harus:
1. Buka `schema.prisma`
2. Tulis User model dari scratch
3. Pastikan fields match dengan requirement (name, email, password, role)
4. Tambah timestamps, soft delete, dll
5. Save dan lanjut migrate

**Estimated time:** 10-15 minutes (dengan potential errors)

---

### **After (With Default Model):**
```bash
$ npx create-crud-prisma setup-prisma
✅ Prisma initialized
✅ Default User model added to schema
✅ .env file created
✅ lib/prisma.ts created

📝 Next steps:
   1. Review prisma/schema.prisma (User model included)  ← ✅ Sudah ada!
   2. Add more models if needed
   3. Run: npx prisma migrate dev --name init
```

User bisa:
1. **Langsung migrate** (User model sudah ready)
2. **Optional**: Review/customize schema
3. **Continue** dengan generate-auth

**Estimated time:** 1-2 minutes (langsung jalan)

---

## ✨ Benefits

### **For Users:**
1. ✅ **Faster Setup** - Skip manual schema writing
2. ✅ **No Errors** - Pre-validated schema
3. ✅ **Best Practices** - Built-in soft delete, timestamps, indexes
4. ✅ **Type Safety** - Enum untuk roles
5. ✅ **Ready to Use** - Langsung bisa generate-auth

### **For CLI:**
1. ✅ **Better UX** - Smoother onboarding
2. ✅ **Less Support** - Fewer "how to write schema" questions
3. ✅ **Consistency** - Semua user punya base schema yang sama
4. ✅ **Documentation** - Schema as documentation

---

## ⚠️ Considerations

### **Potential Issues:**

1. **User Already Has Schema**
   - Solution: Check if schema has models, prompt before overwrite
   
2. **User Wants Different Fields**
   - Solution: Schema tetap customizable, ini hanya starting point
   
3. **User Wants Different Primary Key (int vs uuid)**
   - Solution: Document how to change, atau buat flag `--id-type int|uuid`

4. **User Wants Different Table Name**
   - Solution: `@@map("users")` bisa diubah user

---

## 🎯 Recommended Flags (Optional)

```bash
# Default: With User model
npx create-crud-prisma setup-prisma

# Skip User model (empty schema)
npx create-crud-prisma setup-prisma --skip-user-model

# Custom ID type
npx create-crud-prisma setup-prisma --id-type int
```

---

## 📝 Schema Variations

### **For Different Use Cases:**

**Minimal (Basic Auth Only):**
```prisma
model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(MEMBER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?
}
```

**Standard (Recommended):**
```prisma
model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(MEMBER)
  phone     String?
  avatar    String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?
  
  @@index([email])
}
```

**Extended (For Complex Apps):**
```prisma
model User {
  id              String   @id @default(uuid())
  name            String
  email           String   @unique
  password        String
  role            Role     @default(MEMBER)
  phone           String?
  avatar          String?
  bio             String?  @db.Text
  emailVerified   Boolean  @default(false)
  emailVerifiedAt DateTime?
  lastLoginAt     DateTime?
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime?
  
  @@index([email])
  @@index([role])
}
```

---

## ✅ Kesimpulan

### **HIGHLY RECOMMENDED to implement!**

**Summary:**
- ✅ Feasible - Easy to implement
- ✅ Beneficial - Huge UX improvement
- ✅ Flexible - User tetap bisa customize
- ✅ Production-Ready - Best practices included
- ✅ Time-Saving - 10-15 minutes → 1-2 minutes

**Recommended Approach:**
1. Use **Opsi 2** (User Model + Enum) as default
2. Add flag `--skip-user-model` untuk advanced users
3. Include in documentation how to customize
4. Show generated schema in console output

**Impact:**
- 🚀 **Setup time reduction:** 90%
- 😊 **User satisfaction:** Significant improvement
- 📉 **Support requests:** Reduced
- ✨ **First impression:** Much better

---

**Next Steps:**
1. Implement default User model in `setupPrisma()`
2. Add `--skip-user-model` flag
3. Update documentation
4. Test with fresh project
5. Get user feedback

---

**Verdict:** 
⭐⭐⭐⭐⭐ **MUST HAVE FEATURE!**

This will significantly improve the CLI's user experience and reduce friction during setup.
